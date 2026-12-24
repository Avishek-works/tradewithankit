/**
 * Form definitions + validation — shared by the browser (instant feedback)
 * and the server (authoritative). Edit fields here; markup and validation
 * update together.
 *
 * Security rule: never add fields for passwords, OTPs, PINs, private keys,
 * seed / recovery phrases or full card / bank numbers.
 */

import { SITE } from '../../config/site';

export type FormId = 'contact' | 'upstox-claim' | 'ind-claim' | 'shark-claim' | 'coinswitch-claim';
export type Rule = 'name' | 'indianMobile' | 'email' | 'accountId' | 'txRef' | 'text' | 'message';

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'tel' | 'email' | 'select' | 'textarea' | 'checkbox';
  required?: boolean;
  rule?: Rule;
  autocomplete?: string;
  inputmode?: 'text' | 'tel' | 'email' | 'numeric';
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  maxLength?: number;
  /** Minimum length after trimming (validated on both sides). */
  minLength?: number;
  span?: 'full' | 'half';
  /** Client-only helper: renders a "same as …" checkbox that copies another field. */
  copyFrom?: { field: string; label: string };
}

export interface FormDef {
  id: FormId;
  partner?: string;
  submitLabel: string;
  fields: FieldDef[];
  success: { title: string; message: string };
}

const CONSENT_CLAIM = (partner: string) =>
  `These details are mine. ${SITE.name} may share them with ${partner} only to verify this request (Privacy Policy).`;

export const FORMS: Record<FormId, FormDef> = {
  contact: {
    id: 'contact',
    submitLabel: 'Send message',
    fields: [
      { name: 'name', label: 'Full name', type: 'text', required: true, rule: 'name', autocomplete: 'name', maxLength: 80, span: 'half' },
      { name: 'email', label: 'Email', type: 'email', required: true, rule: 'email', autocomplete: 'email', inputmode: 'email', maxLength: 254, span: 'half' },
      { name: 'mobile', label: 'Mobile number', type: 'tel', rule: 'indianMobile', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '10-digit mobile number', hint: 'Optional — for a faster reply on WhatsApp. 10 digits, no +91.', maxLength: 10, span: 'half' },
      {
        name: 'topic',
        label: 'What is it about?',
        type: 'select',
        required: true,
        span: 'half',
        options: [
          { value: 'offers', label: 'Exclusive offers & benefits' },
          { value: 'account', label: 'Account opening help' },
          { value: 'community', label: 'Telegram / VIP community' },
          { value: 'live', label: 'Live sessions' },
          { value: 'collab', label: 'Collaboration or media' },
          { value: 'other', label: 'Something else' },
        ],
      },
      { name: 'message', label: 'Message', type: 'textarea', required: true, rule: 'message', minLength: 10, maxLength: 2000, span: 'full' },
      { name: 'consent', label: `I agree to ${SITE.name} contacting me about this enquiry and have read the Privacy Policy.`, type: 'checkbox', required: true, span: 'full' },
    ],
    success: {
      title: 'Message received!',
      message: 'Thank you for reaching out. Our team will get back to you as soon as possible.',
    },
  },

  // Same form and manual review as INDmoney.
  'upstox-claim': {
    id: 'upstox-claim',
    partner: 'upstox',
    submitLabel: 'Submit request',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true, rule: 'name', autocomplete: 'name', maxLength: 80, hint: 'As per your Upstox account.', span: 'full' },
      { name: 'mobile', label: 'Mobile number', type: 'tel', required: true, rule: 'indianMobile', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '10-digit mobile number', maxLength: 10, span: 'half' },
      {
        name: 'registeredMobile',
        label: 'Registered mobile (Upstox)',
        type: 'tel',
        required: true,
        rule: 'indianMobile',
        inputmode: 'numeric',
        placeholder: '10-digit mobile number',
        maxLength: 10,
        span: 'half',
        copyFrom: { field: 'mobile', label: 'Same as above' },
      },
      { name: 'accountId', label: 'Upstox client / account ID', type: 'text', rule: 'accountId', maxLength: 40, hint: 'Optional — in your Upstox app profile.', span: 'full' },
      { name: 'consent', label: CONSENT_CLAIM('Upstox'), type: 'checkbox', required: true, span: 'full' },
    ],
    success: {
      title: 'Request received!',
      message: 'Congratulations! Your request has been received. Our team will review it and get back to you within 48 hours.',
    },
  },

  'ind-claim': {
    id: 'ind-claim',
    partner: 'ind',
    submitLabel: 'Submit request',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true, rule: 'name', autocomplete: 'name', maxLength: 80, hint: 'As per your INDmoney account.', span: 'full' },
      { name: 'mobile', label: 'Mobile number', type: 'tel', required: true, rule: 'indianMobile', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '10-digit mobile number', maxLength: 10, span: 'half' },
      {
        name: 'registeredMobile',
        label: 'Registered mobile (INDmoney)',
        type: 'tel',
        required: true,
        rule: 'indianMobile',
        inputmode: 'numeric',
        placeholder: '10-digit mobile number',
        maxLength: 10,
        span: 'half',
        copyFrom: { field: 'mobile', label: 'Same as above' },
      },
      { name: 'accountId', label: 'INDmoney client / account ID', type: 'text', rule: 'accountId', maxLength: 40, hint: 'Optional — in your INDmoney app profile.', span: 'full' },
      { name: 'consent', label: CONSENT_CLAIM('INDmoney'), type: 'checkbox', required: true, span: 'full' },
    ],
    success: {
      title: 'Request received!',
      message: 'Congratulations! Your request has been received. Our team will review it and get back to you within 48 hours.',
    },
  },

  // Follows the INDmoney claim form (brief: CoinSwitch uses the INDmoney approach). Only what is
  // needed to match the account: name, contact mobile, CoinSwitch-registered mobile, optional user ID.
  'coinswitch-claim': {
    id: 'coinswitch-claim',
    partner: 'coinswitch',
    submitLabel: 'Submit request',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true, rule: 'name', autocomplete: 'name', maxLength: 80, hint: 'As per your CoinSwitch account (KYC).', span: 'full' },
      { name: 'mobile', label: 'Mobile number', type: 'tel', required: true, rule: 'indianMobile', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '10-digit mobile number', maxLength: 10, span: 'half' },
      {
        name: 'registeredMobile',
        label: 'Registered mobile (CoinSwitch)',
        type: 'tel',
        required: true,
        rule: 'indianMobile',
        inputmode: 'numeric',
        placeholder: '10-digit mobile number',
        maxLength: 10,
        span: 'half',
        copyFrom: { field: 'mobile', label: 'Same as above' },
      },
      { name: 'accountId', label: 'CoinSwitch user ID', type: 'text', required: true, rule: 'accountId', maxLength: 40, hint: 'Shown in your CoinSwitch app profile. It’s an identifier, not a password — we use it with your registered mobile to verify your campaign steps.', span: 'full' },
      { name: 'consent', label: CONSENT_CLAIM('CoinSwitch'), type: 'checkbox', required: true, span: 'full' },
    ],
    success: {
      title: 'Request received!',
      message: 'Congratulations! Your request has been received. Our team will review it and get back to you within 48 hours.',
    },
  },

  'shark-claim': {
    id: 'shark-claim',
    partner: 'shark-exchange',
    submitLabel: 'Submit claim',
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true, rule: 'name', autocomplete: 'name', maxLength: 80, span: 'full' },
      { name: 'mobile', label: 'Mobile number', type: 'tel', required: true, rule: 'indianMobile', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '10-digit mobile number', maxLength: 10, span: 'half' },
      { name: 'email', label: 'Email', type: 'email', required: true, rule: 'email', autocomplete: 'email', inputmode: 'email', maxLength: 254, span: 'half' },
      { name: 'accountId', label: 'SHARK Exchange account ID / UID', type: 'text', required: true, rule: 'accountId', maxLength: 40, hint: 'Shown in your exchange profile. This is an identifier — not a password.', span: 'full' },
      { name: 'txRef', label: 'Transaction / order reference', type: 'text', rule: 'txRef', maxLength: 100, hint: 'Optional — speeds up verification.', span: 'full' },
      { name: 'firstTrade', label: 'I have completed my first qualifying trade on SHARK Exchange.', type: 'checkbox', required: true, span: 'full' },
      { name: 'consent', label: CONSENT_CLAIM('SHARK Exchange'), type: 'checkbox', required: true, span: 'full' },
    ],
    success: {
      title: 'Request received!',
      message: 'Congratulations! Your request has been received. Our team will review it and get back to you within 48 hours.',
    },
  },
};

/* ───────────────────────── validation ───────────────────────── */

/** Server-side normalisation of a stored/sheet mobile value (may carry +91 / 0 / spaces). Form input itself must be exactly 10 digits. */
export function normaliseIndianMobile(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}

/** Looks like a 12/15/18/21/24-word wallet recovery phrase. */
function looksLikeSeedPhrase(v: string): boolean {
  const words = v.trim().toLowerCase().split(/\s+/);
  return [12, 15, 18, 21, 24].includes(words.length) && words.every((w) => /^[a-z]{3,8}$/.test(w));
}

const SECRET_WARNING = 'Please don’t share recovery phrases, passwords or OTPs. We only need your account identifiers.';

/** Collapses runs of whitespace (incl. tabs/newlines) to one space and trims. Messages keep their line breaks. */
export function cleanValue(v: string, multiline = false): string {
  const s = v.replace(/\u0000/g, '');
  return multiline ? s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : s.replace(/\s+/g, ' ').trim();
}

/** Mobile numbers: exactly 10 digits, digits only (no +91, spaces, letters or symbols). */
export const MOBILE_RE = /^[6-9]\d{9}$/;

function checkRule(rule: Rule | undefined, value: string): string | null {
  switch (rule) {
    case 'name':
      if (value.length < 2) return 'Name must be at least 2 characters.';
      return /^[\p{L}][\p{L}\p{M}' .-]{1,79}$/u.test(value) ? null : 'Use letters only (spaces, dots, hyphens and apostrophes are fine).';
    case 'indianMobile':
      if (/\D/.test(value)) return 'Use numbers only — no letters, spaces, +91 or symbols.';
      if (value.length !== 10) return `Mobile number must be exactly 10 digits (you entered ${value.length}).`;
      return MOBILE_RE.test(value) ? null : 'Enter a valid Indian mobile number (starts with 6, 7, 8 or 9).';
    case 'email':
      return value.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/.test(value) && !value.includes('..')
        ? null
        : 'Enter a valid email address, e.g. name@example.com.';
    case 'accountId':
      if (looksLikeSeedPhrase(value)) return SECRET_WARNING;
      if (/\s/.test(value)) return 'User ID can’t contain spaces.';
      if (value.length < 3) return 'User ID must be at least 3 characters.';
      return /^[A-Za-z0-9][A-Za-z0-9._\-/]{2,39}$/.test(value) ? null : 'Use 3–40 letters or numbers (dots, dashes, underscores and slashes allowed).';
    case 'txRef':
      if (looksLikeSeedPhrase(value)) return SECRET_WARNING;
      return /^[A-Za-z0-9._:\-/#]{4,100}$/.test(value) ? null : 'Use 4–100 letters, numbers and - _ . : / #.';
    case 'message':
      if (looksLikeSeedPhrase(value)) return SECRET_WARNING;
      return null;
    default:
      return null;
  }
}

export interface ValidationResult {
  ok: boolean;
  errors: Record<string, string>;
  values: Record<string, string | boolean>;
}

export function validateForm(id: FormId, raw: Record<string, unknown>): ValidationResult {
  const def = FORMS[id];
  const errors: Record<string, string> = {};
  const values: Record<string, string | boolean> = {};

  for (const f of def.fields) {
    const input = raw[f.name];
    if (f.type === 'checkbox') {
      const checked = input === true || input === 'on' || input === 'true';
      if (f.required && !checked) errors[f.name] = 'Please confirm to continue.';
      values[f.name] = checked;
      continue;
    }
    if (input !== undefined && input !== null && typeof input !== 'string') {
      errors[f.name] = 'Invalid value.';
      values[f.name] = '';
      continue;
    }
    const v = cleanValue(typeof input === 'string' ? input : '', f.type === 'textarea');
    if (!v) {
      if (f.required) errors[f.name] = `${f.type === 'select' ? 'Please choose' : 'Please enter'} ${f.label.toLowerCase()}.`;
      values[f.name] = '';
      continue;
    }
    // Mobile numbers get their specific message (digits only / exactly 10) from checkRule.
    if (f.maxLength && v.length > f.maxLength && f.rule !== 'indianMobile') {
      errors[f.name] = `Keep this to ${f.maxLength} characters or fewer (now ${v.length}).`;
      continue;
    }
    if (f.minLength && v.length < f.minLength) {
      errors[f.name] = `Please write at least ${f.minLength} characters.`;
      continue;
    }
    if (f.type === 'select' && f.options && !f.options.some((o) => o.value === v)) {
      errors[f.name] = 'Please choose an option from the list.';
      continue;
    }
    const err = checkRule(f.rule, v);
    if (err) errors[f.name] = err;
    values[f.name] = v;
  }
  return { ok: Object.keys(errors).length === 0, errors, values };
}

export function isFormId(v: unknown): v is FormId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(FORMS, v);
}
