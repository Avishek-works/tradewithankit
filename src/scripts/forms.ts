/**
 * Progressive form handling for every <form data-form="…">.
 * Success is shown ONLY after the server confirms the submission was stored.
 */
import { FORMS, cleanValue, validateForm, type FormId } from '../lib/forms/definitions';
import { track } from './analytics';
import { openSuccess } from './ui';

const MIN_TOKEN_AGE = 2700;

const uuid = () =>
  (crypto as Crypto & { randomUUID?: () => string }).randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

document.querySelectorAll<HTMLFormElement>('form[data-form]').forEach((form) => {
  const formId = form.dataset.form as FormId;
  const def = FORMS[formId];
  if (!def) return;

  const submitBtn = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const btnLabel = submitBtn.querySelector<HTMLElement>('[data-label]')!;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const hp = form.querySelector<HTMLInputElement>('input[name="website"]');
  let idempotencyKey = uuid();
  let busy = false;
  const touched = new Set<string>();

  /* ── anti-spam token ── */
  let token: { value: string; at: number } | null = null;
  let tokenPromise: Promise<void> | null = null;
  const getToken = () =>
    (tokenPromise ??= fetch('/api/form-token', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('token'))))
      .then((d: { token: string }) => {
        token = { value: d.token, at: Date.now() };
      })
      .catch(() => {
        tokenPromise = null;
      }));
  form.addEventListener('focusin', () => getToken(), { once: true });
  if ('requestIdleCallback' in window) (window as any).requestIdleCallback(() => getToken(), { timeout: 4000 });

  /* ── "same as above" helpers ── */
  form.querySelectorAll<HTMLInputElement>('[data-copy-from]').forEach((cb) => {
    const target = form.elements.namedItem(cb.dataset.copyTarget!) as HTMLInputElement;
    const source = form.elements.namedItem(cb.dataset.copyFrom!) as HTMLInputElement;
    const sync = () => {
      if (cb.checked) {
        target.value = source.value;
        validateField(target.name);
      }
    };
    cb.addEventListener('change', () => {
      target.readOnly = cb.checked;
      sync();
    });
    // Deferred so the source value is copied after the digit-only clean-up below has run.
    source.addEventListener('input', () => setTimeout(sync, 0));
  });

  /* ── helpers ── */
  const values = () => {
    const out: Record<string, string | boolean> = {};
    for (const f of def.fields) {
      const el = form.elements.namedItem(f.name) as HTMLInputElement | null;
      if (!el) continue;
      out[f.name] = f.type === 'checkbox' ? el.checked : el.value;
    }
    return out;
  };

  const setError = (name: string, msg: string | null) => {
    const el = form.elements.namedItem(name) as HTMLInputElement | null;
    const errEl = form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
    if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (errEl) errEl.textContent = msg ?? '';
  };

  function validateField(name: string) {
    if (!touched.has(name)) return;
    const r = validateForm(formId, values());
    setError(name, r.errors[name] ?? null);
  }

  const setStatus = (msg: string, tone: 'error' | 'info' = 'error') => {
    status.textContent = msg;
    status.dataset.tone = tone;
    status.hidden = !msg;
  };

  const setBusy = (b: boolean) => {
    busy = b;
    submitBtn.disabled = b;
    form.setAttribute('aria-busy', String(b));
    submitBtn.classList.toggle('is-loading', b);
    btnLabel.textContent = b ? 'Submitting…' : def.submitLabel;
  };

  /* ── mobile numbers: digits only, max 10 — anything else is refused with an inline message ── */
  const mobileFields = new Set(def.fields.filter((f) => f.rule === 'indianMobile').map((f) => f.name));
  const rejected = new Set<string>();
  form.addEventListener('beforeinput', (e) => {
    const el = e.target as HTMLInputElement;
    // Single typed characters only; pastes, autofill and dictation are cleaned in the input handler below.
    if (!mobileFields.has(el.name) || !e.data || e.data.length !== 1) return;
    if (/\D/.test(e.data)) {
      e.preventDefault();
      touched.add(el.name);
      rejected.add(el.name);
      setError(el.name, 'Only numbers (0–9) are allowed in a mobile number.');
    }
  });

  // Pasting "+91 98765 43210" into a maxlength=10 field would be cut short by the browser before it
  // can be cleaned, so a paste into a mobile field is cleaned here first, then inserted.
  form.addEventListener('paste', (e) => {
    const el = e.target as HTMLInputElement;
    const text = e.clipboardData?.getData('text');
    if (!mobileFields.has(el.name) || !text) return;
    e.preventDefault();
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    el.value = `${el.value.slice(0, start)}${text}${el.value.slice(end)}`;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

  /* ── live character counters (textareas) ── */
  const counters = new Map<string, HTMLElement>();
  form.querySelectorAll<HTMLElement>('[data-count-for]').forEach((c) => counters.set(c.dataset.countFor!, c));
  const updateCount = (name: string) => {
    const c = counters.get(name);
    const el = form.elements.namedItem(name) as HTMLTextAreaElement | null;
    if (!c || !el) return;
    const max = Number(el.maxLength) || 0;
    const n = cleanValue(el.value, true).length;
    c.textContent = `${n} / ${max}`;
    c.dataset.state = n > max ? 'over' : max && n > max * 0.9 ? 'near' : '';
  };
  counters.forEach((_c, name) => updateCount(name));

  form.addEventListener('focusout', (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.name || el.name === 'website') return;
    // Trim (and collapse inner spaces) as the visitor leaves a text field, so what they see is what is sent.
    if ((el.tagName === 'INPUT' && el.type !== 'checkbox') || el.tagName === 'TEXTAREA') {
      const clean = cleanValue(el.value, el.tagName === 'TEXTAREA');
      if (clean !== el.value) el.value = clean;
    }
    if (el.value || el.type === 'checkbox') touched.add(el.name);
    validateField(el.name);
  });
  form.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.name) return;
    if (mobileFields.has(el.name)) {
      // Pasted or autofilled text: keep digits only (+91 / leading 0 dropped), capped at 10.
      const raw = el.value;
      let d = raw.replace(/\D/g, '');
      if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
      else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
      d = d.slice(0, 10);
      if (d !== raw) {
        el.value = d;
        touched.add(el.name);
        rejected.add(el.name);
        setError(el.name, 'Only numbers are allowed — we removed spaces, symbols and the country code.');
        return;
      }
      if (rejected.delete(el.name) || touched.has(el.name)) validateField(el.name);
      return;
    }
    if (counters.has(el.name)) updateCount(el.name);
    if (touched.has(el.name)) validateField(el.name);
  });
  form.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.type === 'checkbox' && el.name) {
      touched.add(el.name);
      validateField(el.name);
    }
  });

  /* ── submit ── */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    setStatus('');

    const v = values();
    const check = validateForm(formId, v);
    def.fields.forEach((f) => {
      touched.add(f.name);
      setError(f.name, check.errors[f.name] ?? null);
    });
    if (!check.ok) {
      const first = def.fields.find((f) => check.errors[f.name]);
      (form.elements.namedItem(first!.name) as HTMLElement | null)?.focus();
      setStatus(`Please check ${Object.keys(check.errors).length === 1 ? 'the highlighted field' : 'the highlighted fields'}.`);
      track('form_submit', { form_id: formId, status: 'invalid' });
      return;
    }

    setBusy(true);
    try {
      await getToken();
      if (!token) throw new Error('token');
      const age = Date.now() - token.at;
      if (age < MIN_TOKEN_AGE) await wait(MIN_TOKEN_AGE - age);

      const turnstile = form.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value;
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          formId,
          values: v,
          token: token.value,
          website: hp?.value ?? '',
          idempotencyKey,
          turnstileToken: turnstile,
          page: location.pathname,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        track('form_submit', { form_id: formId, status: 'success', partner: def.partner ?? '' });
        form.reset();
        form.querySelectorAll<HTMLInputElement>('[readonly]').forEach((el) => (el.readOnly = false));
        touched.clear();
        def.fields.forEach((f) => setError(f.name, null));
        counters.forEach((_c, name) => updateCount(name));
        idempotencyKey = uuid();
        token = null;
        tokenPromise = null;
        // CoinSwitch: when automated verification ran, its panel shows the result instead of the
        // generic success modal. "manual" (automation not configured) keeps the original behaviour.
        if (data.verification && data.verification.state !== 'manual') {
          form.dispatchEvent(new CustomEvent('verify:result', { bubbles: true, detail: { reference: data.reference, verification: data.verification } }));
          return;
        }
        openSuccess(def.success.title, def.success.message, data.reference);
        return;
      }

      if (res.status === 422 && data.errors) {
        Object.entries(data.errors as Record<string, string>).forEach(([k, m]) => setError(k, m));
        setStatus('Please check the highlighted fields.');
      } else {
        if (data.retry) {
          token = null;
          tokenPromise = null;
          getToken();
        }
        setStatus(data.message || 'Something went wrong on our side. Please try again in a moment.');
      }
      track('form_submit', { form_id: formId, status: 'error', reason: data.error ?? res.status });
    } catch {
      setStatus('We couldn’t reach our server. Check your connection and try again — or message us on WhatsApp.');
      track('form_submit', { form_id: formId, status: 'error', reason: 'network' });
    } finally {
      setBusy(false);
    }
  });
});
