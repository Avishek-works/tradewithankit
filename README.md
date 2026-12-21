# Trade with Ankit — website

The partner-offers site for **Trade with Ankit** (Ankit Jain, co-founder of Market Breakout Live). Its focus is gold and crypto offers (ELEFIN, SHARK EXCHANGE, COINSWITCH), with Indian-market offers (LEMONN, IND Money) as a secondary section.

It is built with Astro: static pages plus a few serverless API routes, deployed on Vercel. The code was adapted from the Market Breakout Live (MBL) code base. The MBL site and its deployment were not changed.

## Run it

```bash
npm install
cp .env.example .env        # fill in what you have; the site runs without any keys
npm run dev                 # http://localhost:4321
npm run build               # production build (.vercel/output)
```

Node 22.23.4 or newer is required (see `engines` in `package.json`).

## Where to edit content

Everything visitors read comes from `src/config/`, so content changes rarely need component edits.

| File | What it holds |
|---|---|
| `founder.ts` | Name, role, photo, About-page intro, journey timeline, community copy |
| `site.ts` | Site name, navigation, support hours, "Avail offers" target |
| `links.ts` | All outbound links: YouTube, Telegram, WhatsApp, email, socials, partner account URLs. A `null` link renders as a "coming soon" button that shows a notice and never a dead link. |
| `partners.ts` | Each brand page: category, steps, benefits, eligibility, FAQ, disclosures, poster, claim form |
| `brands.ts` | Brand logo files (`public/brands/`) |
| `market.ts` | Ticker assets (Gold, BTC, ETH) |
| `legal.ts` | Shared risk and disclosure text |
| `src/data/campaigns.ts` | Offers & Giveaways items (current and past) |
| `src/lib/forms/definitions.ts` | Claim and contact form fields and validation |

**Draft markers.** Text inside `[[double brackets]]` is information the client still has to supply. While `SITE.showDraftMarkers` is `true` it shows as a visible "TBC" chip. Before launch, replace every `[[…]]` with real text, then set the flag to `false`. Text in `*asterisks*` gets the gold accent in headings.

After changing names, brands or colours, regenerate the social-share images and icons with `npm run og`.

## Integrations

- **Claim and contact forms** post to `/api/submit`. Protection: a signed time token, honeypot, rate limit (5 a minute and 20 an hour per IP address, per server instance), same-origin check, idempotency key and optional Cloudflare Turnstile. The success screen appears only after the server confirms storage. Every record is tagged `site: "tradewithankit"`, so a shared backend can tell sites apart.
  - `SUBMISSIONS_DRIVER=file` writes to `.data/submissions/*.jsonl`. Use it for local development only, because Vercel's file system is not persistent.
  - `SUBMISSIONS_DRIVER=webhook` POSTs to `SUBMISSIONS_WEBHOOK_URL`. **Use this in production.** It can point at the same endpoint MBL uses, so no second backend is needed.
- **ELEFIN claims** go through the Telegram bot in `links.ts` (`telegramClaims`), and the site does not collect them.
- **Market ticker**: see [MARKET-DATA.md](MARKET-DATA.md).
- **Live Now / YouTube**: set `YOUTUBE` in `links.ts`, plus `YOUTUBE_CHANNEL_ID` and optionally `YOUTUBE_API_KEY`. Until then the section shows an honest "Offline / channel coming soon" state.
- **Analytics**: GA4 loads only when `PUBLIC_GA4_ID` is set and the visitor consents.

## Production checklist (environment variables)

Set these in the Vercel environment variables:
- `PUBLIC_SITE_URL`
- `FORM_SECRET` (a long random string)
- `SUBMISSIONS_DRIVER=webhook`, `SUBMISSIONS_WEBHOOK_URL` and `SUBMISSIONS_WEBHOOK_SECRET`
- `TWELVEDATA_API_KEY` (gold prices)
- Optional: `PUBLIC_TURNSTILE_SITE_KEY` with `TURNSTILE_SECRET_KEY`, `PUBLIC_GA4_ID`, and the YouTube variables

## Tests

Both suites drive the local Chrome through `playwright-core`, against a running dev server (`npm run dev` first).

```bash
npm run e2e                 # flows: forms, storage, errors, navigation, brand-page steps and links
npm run qa                  # all pages × 7 viewports (360–1440): console errors, overflow, links, alt text, headings
```

The form rate limit is in memory. Running `e2e` several times within a minute will hit it (HTTP 429). Wait a minute or restart the dev server.

## Making the next founder site (e.g. Trade with Srujan)

The layout, components and integrations are shared. A new site is a copy of this repo with different config:
1. `src/config/founder.ts`: name, initials, handle, role, journey, community copy.
2. `src/config/links.ts`: that founder's YouTube, Telegram, WhatsApp, email, socials and partner referral URLs.
3. `src/config/partners.ts` and `site.ts`: remove or add brands (for example, drop COINSWITCH) and keep `NAV` in step.
4. `src/config/site.ts`: change `storageKey` and `refPrefix` (e.g. `tws` / `TWS`) so browser storage and claim references don't collide.
5. Replace the photo, logo (`src/components/Logo.astro`, `public/favicon.svg`) and posters, then run `npm run og`.
6. Update `src/data/campaigns.ts` and the legal pages' entity details.

## Still needed from the client

These are placeholders in the site, not invented content.

**Founder**
- Ankit's photo, intro and journey facts (years and milestones)
- An official Trade with Ankit logo

**Channels and contact**
- The Trade with Ankit YouTube channel URL and its channel ID
- A support email, if one should be shown
- Instagram, X and other social links
- Confirmation that these links, inherited from MBL, are correct for this site: the Telegram, WhatsApp, VIP Club, Pro Course and Telegram claims bot links, plus the partner URLs carrying `MBL` referral codes

**Brands**
- COINSWITCH's account link and logo
- A complete LEMONN logo
- Campaign posters for every brand
- Actual offer values, eligibility rules and dates

**Legal and compliance**
- Each platform's regulatory status
- Affiliate arrangements
- Who processes claims
- The legal entity and grievance officer for the privacy policy, and data retention periods
