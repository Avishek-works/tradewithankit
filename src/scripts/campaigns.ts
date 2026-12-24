/**
 * Re-evaluates campaign status in the browser so LIVE / UPCOMING / ENDED stay correct between builds.
 *  • data-mode="featured" (homepage): show the first live campaign, the other live ones as posters below it;
 *    with none live, the whole section is hidden.
 *  • data-mode="list" (contest page): move each card into the matching group.
 * Preview the no-live-contests state with ?offers=empty.
 */
import { STATUS_UI, dateLine, effectiveStatus, type CampaignStatus } from '../lib/campaigns';
import { track } from './analytics';

const forceEmpty = new URLSearchParams(location.search).get('offers') === 'empty';
const now = Date.now();

function evaluate(card: HTMLElement): CampaignStatus {
  if (forceEmpty) return 'completed';
  return effectiveStatus(
    { status: card.dataset.status as CampaignStatus, startDate: card.dataset.start || null, endDate: card.dataset.end || null },
    now,
  );
}

function paint(card: HTMLElement, status: CampaignStatus) {
  card.dataset.liveState = status;
  const ui = STATUS_UI[status];
  const tag = card.querySelector<HTMLElement>('[data-status-tag]');
  if (tag) {
    tag.className = ui.cls;
    tag.querySelector('.dot')?.remove();
    if (status === 'live') tag.insertAdjacentHTML('afterbegin', '<span class="dot" aria-hidden="true"></span>');
    tag.querySelector('[data-status-text]')!.textContent = ui.label;
  }
  const dates = card.querySelector<HTMLElement>('[data-dates]');
  if (dates) {
    const text = forceEmpty ? 'This contest has ended' : dateLine(status, card.dataset.start || null, card.dataset.end || null);
    dates.textContent = text;
    dates.hidden = !text;
  }
  const cta = card.querySelector<HTMLElement>('[data-cta]');
  if (cta) cta.hidden = status === 'completed';
}

document.querySelectorAll<HTMLElement>('[data-campaigns]').forEach((root) => {
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-campaign]'));
  const statuses = new Map(cards.map((c) => [c, evaluate(c)] as const));
  cards.forEach((c) => paint(c, statuses.get(c)!));

  if (root.dataset.mode === 'featured') {
    const live = cards.filter((c) => statuses.get(c) === 'live');
    const show = live[0];
    cards.forEach((c) => (c.hidden = c !== show));
    const rail = root.querySelector<HTMLElement>('[data-rail]');
    if (rail) {
      const items = Array.from(rail.querySelectorAll<HTMLElement>('[data-rail-for]'));
      items.forEach((li) => {
        const card = cards.find((c) => c.dataset.campaignId === li.dataset.railFor);
        li.hidden = !card || card === show || !live.includes(card);
      });
      rail.hidden = items.every((li) => li.hidden);
    }
    const section = root.closest<HTMLElement>('[data-offers-section]');
    if (section) section.hidden = !show;
  } else {
    const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-group]'));
    // 1) move every card into its group, 2) then count — so a card leaving a group is never counted there.
    groups.forEach((g) => {
      const list = g.querySelector<HTMLElement>('[data-group-list]')!;
      cards.filter((card) => statuses.get(card) === g.dataset.group).forEach((card) => {
        card.hidden = false;
        list.append(card);
      });
    });
    groups.forEach((g) => {
      const count = g.querySelectorAll('[data-campaign]').length;
      g.dataset.count = String(count);
      g.hidden = count === 0;
    });
    const empty = root.querySelector<HTMLElement>('[data-contests-empty]');
    if (empty) empty.hidden = cards.some((c) => statuses.get(c) === 'live');
  }

  if ('IntersectionObserver' in window) {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const el = en.target as HTMLElement;
          const id = el.dataset.campaignId!;
          if (en.isIntersecting && !seen.has(id)) {
            seen.add(id);
            track('campaign_view', { campaign_id: id, partner: el.dataset.partner ?? '', status: el.dataset.liveState ?? '' });
            io.unobserve(el);
          }
        }),
      { threshold: 0.5 },
    );
    cards.filter((c) => !c.hidden && !c.closest('[hidden]')).forEach((c) => io.observe(c));
  }
});
