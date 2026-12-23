/**
 * Homepage offer hub: switches between the Gold & Crypto and Indian-market categories and drives
 * the mobile swipe carousel. Native scroll-snap handles the touch gestures; this script works out
 * which card is in focus from the scroll position (no taps needed) and marks it `.is-focus` —
 * the CSS keeps that card sharp and softly blurs the others (mobile only, never on desktop).
 * Deep links: /#indian-markets opens the Indian category; /#gold-crypto the Gold & Crypto one.
 */
import { track } from './analytics';

type Cat = 'gc' | 'in';
const hub = document.querySelector<HTMLElement>('[data-hub]');
if (hub) init(hub);

function init(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('[data-hub-status]');
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-panel]'));
  const panelOf = (c: Cat) => panels.find((p) => p.dataset.panel === c)!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const current = () => root.dataset.active as Cat;

  function set(cat: Cat, opts: { scroll?: boolean; focus?: boolean; source?: string } = {}) {
    const changed = current() !== cat;
    root.dataset.active = cat;
    root.querySelectorAll<HTMLElement>('.hub__seg [data-hub-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hubSet === cat)));
    const panel = panelOf(cat);
    if (changed) {
      panel.classList.remove('is-entering');
      void panel.offsetWidth;
      panel.classList.add('is-entering');
      panel.addEventListener('animationend', () => panel.classList.remove('is-entering'), { once: true });
      const track_ = panel.querySelector<HTMLElement>('[data-track-list]');
      if (track_) track_.scrollLeft = 0;
      paint(panel);
      if (status) status.textContent = cat === 'in' ? 'Showing Indian market offers' : 'Showing Gold & Crypto offers';
      if (opts.source) track('offer_category_switch', { to: cat === 'in' ? 'indian_markets' : 'gold_crypto', source: opts.source });
    }
    if (opts.scroll) {
      const top = root.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.5) root.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    }
    if (opts.focus) panel.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  }

  /* category buttons: segmented control, end-of-carousel slide, desktop toggle */
  root.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-hub-set]');
    if (!btn) return;
    const cat = btn.dataset.hubSet as Cat;
    const fromSeg = Boolean(btn.closest('.hub__seg'));
    // Toggle / end slide: bring the section head into view so the new cards are seen from the start.
    set(cat, { scroll: !fromSeg, focus: !fromSeg, source: fromSeg ? 'segmented' : btn.closest('[data-switch-slide]') ? 'carousel_end' : 'toggle' });
  });

  /* links elsewhere on the page (nav, hero, bottom bar) that point at a category */
  const catForHash = (hash: string): Cat | null => (hash === '#indian-markets' ? 'in' : hash === '#gold-crypto' || hash === '#gold-crypto-offers' ? 'gc' : null);
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('a[href*="#"], [data-scroll-to]');
      if (!a || root.contains(a)) return;
      const to = a.dataset.scrollTo;
      let hash = to ? `#${to}` : '';
      if (!hash && a instanceof HTMLAnchorElement) {
        const url = new URL(a.href, location.href);
        if (url.pathname !== location.pathname) return;
        hash = url.hash;
      }
      const cat = catForHash(hash);
      if (!cat) return;
      e.preventDefault();
      set(cat, { source: 'link' });
      root.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', hash);
    },
    true,
  );
  addEventListener('hashchange', () => {
    const cat = catForHash(location.hash);
    if (cat) set(cat, { scroll: true });
  });
  const initial = catForHash(location.hash);
  if (initial) {
    set(initial);
    requestAnimationFrame(() => root.scrollIntoView({ block: 'start' }));
  }

  /* ── mobile carousel: card in focus + position dots ── */
  const mobile = matchMedia('(max-width: 899px)');
  const slidesOf = (list: HTMLElement) => Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-slide]'));

  /** Index of the card in focus: the slide whose snap position is closest to the scroll position. */
  function focusIndex(list: HTMLElement, slides: HTMLElement[]) {
    const max = list.scrollWidth - list.clientWidth;
    if (max > 4 && list.scrollLeft >= max - 4) return slides.length - 1; // end of track: last card
    const base = slides[0].offsetLeft;
    let best = 0;
    slides.forEach((s, k) => {
      if (Math.abs(s.offsetLeft - base - list.scrollLeft) < Math.abs(slides[best].offsetLeft - base - list.scrollLeft)) best = k;
    });
    return best;
  }

  function paint(panel: HTMLElement) {
    const list = panel.querySelector<HTMLElement>('[data-track-list]');
    const dots = panel.querySelector<HTMLElement>('[data-dots]');
    if (!list) return;
    const slides = slidesOf(list);
    if (!slides.length) return;
    if (!mobile.matches) {
      // Desktop: equal grid, nothing blurred; hover provides the focus effects.
      delete list.dataset.ready;
      slides.forEach((s) => s.classList.remove('is-focus'));
      return;
    }
    const i = focusIndex(list, slides);
    slides.forEach((s, k) => s.classList.toggle('is-focus', k === i));
    list.dataset.ready = '';
    if (dots) {
      if (dots.childElementCount !== slides.length) dots.replaceChildren(...slides.map(() => document.createElement('span')));
      Array.from(dots.children).forEach((d, n) => d.classList.toggle('is-on', n === i));
    }
  }

  const bringIntoFocus = (list: HTMLElement, slide: HTMLElement) => {
    const left = slide.offsetLeft - slidesOf(list)[0].offsetLeft;
    list.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
  };

  panels.forEach((panel) => {
    const list = panel.querySelector<HTMLElement>('[data-track-list]');
    if (!list) return;
    let raf = 0;
    list.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => paint(panel));
      },
      { passive: true },
    );
    // Keyboard: tabbing into a card brings it into focus, so focused content is never blurred.
    list.addEventListener('focusin', (e) => {
      const slide = (e.target as HTMLElement).closest<HTMLElement>('[data-slide]');
      if (mobile.matches && slide && !slide.classList.contains('is-focus')) bringIntoFocus(list, slide);
    });
    // Tapping the blurred part of a card (not its button) brings that card into focus.
    list.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const slide = t.closest<HTMLElement>('[data-slide]');
      if (!mobile.matches || !slide || slide.classList.contains('is-focus') || t.closest('a, button')) return;
      bringIntoFocus(list, slide);
    });
    paint(panel);
  });
  const repaint = () => panels.forEach(paint);
  addEventListener('resize', repaint, { passive: true });
  mobile.addEventListener('change', repaint);
}
