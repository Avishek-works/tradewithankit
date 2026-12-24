/**
 * CoinSwitch verification panel (client). Renders the state returned by the server and runs
 * "Check again" against /api/verify/coinswitch with the signed ticket. The ticket is also kept in
 * localStorage only as a convenience for returning visitors — the server holds the real record.
 */
import { track } from './analytics';

type State = 'verified' | 'invite_error' | 'invite_limit' | 'incomplete' | 'pending' | 'not_found' | 'unavailable' | 'cooldown' | 'manual';
interface Verification {
  state: State;
  ticket?: string;
  invite?: { url: string; expiresAt: string; demo?: boolean };
  checkAfter?: string;
  retryInSeconds?: number;
}

const KEY = 'twa-csw-verify';
const panelEl = document.querySelector<HTMLElement>('[data-verify-panel]');
const formEl = document.querySelector<HTMLFormElement>('form[data-form="coinswitch-claim"]');

if (panelEl && formEl) init(panelEl, formEl);

function init(panel: HTMLElement, form: HTMLFormElement) {
  const $ = <T extends HTMLElement>(s: string) => panel.querySelector<T>(s)!;
  const badge = $('[data-vp-badge]');
  const kicker = $('[data-vp-kicker]');
  const title = $('[data-vp-title]');
  const body = $('[data-vp-body]');
  const list = $<HTMLUListElement>('[data-vp-list]');
  const actions = $('[data-vp-actions]');
  const note = $('[data-vp-note]');
  const refEl = $('[data-vp-ref]');
  const account = panel.dataset.account || '';
  const wa = panel.dataset.wa || '';

  let ticket: string | null = null;
  let reference: string | null = null;
  let last: Verification | null = null;
  let timer: number | undefined;

  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 7v6"/><path d="M12 17h.01"/></svg>',
  };

  const fmt = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ' IST'
      : '';

  const save = () => {
    try {
      if (ticket) localStorage.setItem(KEY, JSON.stringify({ ticket, reference, at: Date.now() }));
      else localStorage.removeItem(KEY);
    } catch {}
  };

  const btn = (label: string, cls: string, onClick?: () => void, href?: string) => {
    const el = document.createElement(href ? 'a' : 'button');
    el.className = `btn ${cls}`;
    el.textContent = label;
    if (href) {
      (el as HTMLAnchorElement).href = href;
      (el as HTMLAnchorElement).target = '_blank';
      (el as HTMLAnchorElement).rel = 'noopener noreferrer';
    } else {
      (el as HTMLButtonElement).type = 'button';
      el.addEventListener('click', onClick!);
    }
    actions.appendChild(el);
    return el;
  };

  const checkAgainBtn = (label = 'Check again', cls = 'btn--ghost') => {
    const b = btn(label, cls, () => recheck()) as HTMLButtonElement;
    b.dataset.recheck = '';
    return b;
  };

  const show = (open: boolean) => {
    panel.hidden = !open;
    form.hidden = open;
  };

  function render(v: Verification | 'loading', focus = true) {
    window.clearInterval(timer);
    actions.replaceChildren();
    list.replaceChildren();
    list.hidden = true;
    note.hidden = true;
    badge.className = 'vp__badge';
    refEl.textContent = reference ? `Reference ${reference}` : '';
    show(true);

    if (v === 'loading') {
      panel.dataset.state = 'loading';
      badge.classList.add('is-spin');
      badge.innerHTML = '';
      kicker.textContent = 'Verifying';
      title.textContent = 'Checking your campaign status…';
      body.textContent = 'This usually takes a few seconds.';
      return;
    }

    // A cooldown keeps the previous result on screen and only adds a short notice.
    if (v.state === 'cooldown' && last) {
      render(last, false);
      note.hidden = false;
      note.textContent = `Please wait ${v.retryInSeconds ?? 60} seconds before checking again.`;
      return;
    }
    if (v.state === 'cooldown') {
      panel.dataset.state = 'pending';
      badge.innerHTML = ICON.clock;
      kicker.textContent = 'Saved';
      title.textContent = 'Your verification is in progress';
      body.textContent = v.checkAfter
        ? `Verification data may take some time to update. Please check again after ${fmt(v.checkAfter)}.`
        : 'Please check again in a moment.';
      countdown(checkAgainBtn('Check again', 'btn--primary'), v.retryInSeconds ?? 60, 'Check again');
      return;
    }
    last = v;
    panel.dataset.state = v.state;

    const items = (arr: string[], kind: 'done' | 'todo') => {
      list.dataset.kind = kind;
      arr.forEach((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        list.appendChild(li);
      });
      list.hidden = false;
    };

    switch (v.state) {
      case 'verified': {
        badge.innerHTML = ICON.check;
        kicker.textContent = 'Verification successful';
        title.textContent = 'VIP access unlocked';
        body.textContent = 'Your CoinSwitch campaign steps are confirmed. Tap below to join the VIP Telegram group.';
        items(['Verification successful', 'Campaign steps completed', 'VIP access unlocked'], 'done');
        const url = v.invite?.url ?? '';
        if (/^https:\/\/t\.me\//.test(url)) {
          const a = btn('Join VIP Telegram Group', 'btn--gold', undefined, url);
          a.addEventListener('click', () => track('vip_invite_click', { partner: 'coinswitch' }));
        }
        note.hidden = false;
        note.textContent = `This invite is for you only — it admits one person${v.invite?.expiresAt ? ` and expires on ${fmt(v.invite.expiresAt)}` : ''}. Please don’t share it.${v.invite?.demo ? ' (Test mode: this is a demo link, not a real invite.)' : ''}`;
        break;
      }
      case 'invite_error': {
        badge.innerHTML = ICON.check;
        kicker.textContent = 'Campaign steps verified';
        title.textContent = 'We couldn’t create your invite link just now';
        body.textContent = 'Your verification is saved. Please try again in a moment — you won’t need to fill in the form again.';
        const b = checkAgainBtn('Try again', 'btn--primary');
        const wait = v.retryInSeconds ?? 30;
        if (wait > 0) countdown(b, wait, 'Try again');
        break;
      }
      case 'invite_limit': {
        badge.innerHTML = ICON.check;
        kicker.textContent = 'Campaign steps verified';
        title.textContent = 'Please ask us for a new invite';
        body.textContent = 'You’ve already received the maximum number of invite links. Message us on WhatsApp and we’ll help you join.';
        if (wa) btn('Message us on WhatsApp', 'btn--primary', undefined, wa);
        break;
      }
      case 'incomplete': {
        badge.innerHTML = ICON.alert;
        kicker.textContent = 'Not completed yet';
        title.textContent = 'Campaign steps not completed';
        body.textContent = 'We found your details, but the required CoinSwitch campaign steps are not marked as completed yet. Please complete them, then check again — the data is updated daily.';
        items(['Open your CoinSwitch account using the link on this page', 'Complete every campaign step listed in the offer details'], 'todo');
        if (account) btn('Open CoinSwitch account', 'btn--primary', undefined, account);
        checkAgainBtn();
        break;
      }
      case 'pending': {
        badge.innerHTML = ICON.clock;
        kicker.textContent = 'Submitted';
        title.textContent = 'Your details have been submitted';
        body.textContent = 'Verification data may take some time to update. Please check again after 24 hours.';
        if (v.checkAfter) {
          note.hidden = false;
          note.textContent = `Check again after ${fmt(v.checkAfter)}. You can come back to this page — your verification is saved.`;
        }
        checkAgainBtn('Check again', 'btn--primary');
        break;
      }
      case 'not_found': {
        badge.innerHTML = ICON.alert;
        kicker.textContent = 'Not found';
        title.textContent = 'We couldn’t find your campaign record';
        body.textContent = 'Please make sure you completed the required CoinSwitch campaign steps with the same registered mobile number and user ID you entered, then check again.';
        checkAgainBtn('Check again', 'btn--primary');
        if (wa) btn('Need help? WhatsApp', 'btn--ghost', undefined, wa);
        break;
      }
      case 'unavailable':
      default: {
        badge.innerHTML = ICON.alert;
        kicker.textContent = 'Temporary issue';
        title.textContent = 'Verification is temporarily unavailable';
        body.textContent = 'Your request is saved — this is not a verification result. Please try again in a few minutes.';
        checkAgainBtn('Try again', 'btn--primary');
        break;
      }
    }
    if (focus) {
      title.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  function countdown(b: HTMLButtonElement, seconds: number, label: string) {
    let left = Math.ceil(seconds);
    b.disabled = true;
    b.textContent = `${label} (${left}s)`;
    timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        b.disabled = false;
        b.textContent = label;
      } else b.textContent = `${label} (${left}s)`;
    }, 1000);
  }

  async function recheck(interactive = true) {
    if (!ticket) return;
    const prev = last;
    render('loading');
    try {
      const res = await fetch('/api/verify/coinswitch', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ticket }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 404) {
        reset();
        return;
      }
      if (res.status === 429 && prev) {
        render({ state: 'cooldown', retryInSeconds: 60 });
        return;
      }
      const v: Verification = data.verification ?? { state: 'unavailable' };
      if (v.state === 'manual') {
        reset();
        return;
      }
      track('coinswitch_verify', { state: v.state, trigger: interactive ? 'recheck' : 'restore' });
      render(v, interactive);
    } catch {
      render({ state: 'unavailable' }, interactive);
    }
  }

  function reset() {
    ticket = null;
    reference = null;
    last = null;
    save();
    show(false);
  }

  $('[data-vp-reset]').addEventListener('click', () => {
    reset();
    form.querySelector<HTMLInputElement>('input:not([type=hidden])')?.focus();
  });

  form.addEventListener('verify:result', (e) => {
    const { reference: ref, verification } = (e as CustomEvent<{ reference: string; verification: Verification }>).detail;
    reference = ref;
    ticket = verification.ticket ?? null;
    save();
    track('coinswitch_verify', { state: verification.state, trigger: 'submit' });
    render(verification);
  });

  // Returning visitor with a saved verification: offer to check its status (server decides).
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { ticket: string; reference: string | null } | null;
    if (saved?.ticket) {
      ticket = saved.ticket;
      reference = saved.reference;
      recheck(false);
    }
  } catch {}
}
