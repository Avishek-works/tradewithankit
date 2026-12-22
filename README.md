# Trade with Ankit — website

The website for **Trade with Ankit**: gold & crypto live trading in Hindi with Ankit Jain, co-founder of Market Breakout Live. Its focus is gold and crypto offers (ELEFIN, SHARK EXCHANGE, COINSWITCH), with Indian-market offers (LEMONN, IND Money) as a secondary section.

The **brand pages use the exact content and flows of the MBL brand pages** (client instruction). COINSWITCH follows the IND Money page. Do not rewrite their offer conditions, benefits, claim steps, FAQs or disclosures. Outstanding client items are listed in [PENDING-CHECKLIST.md](PENDING-CHECKLIST.md).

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
| `founder.ts` | Name, role, positioning, markets, session focus, published schedule, disclaimer, About-page intro, journey timeline |
| `assets.ts` | Every client-supplied image (posters, logo, photo): required size, final file name, placeholder status |
| `site.ts` | Site name, navigation, support hours, "Avail offers" target |
| `links.ts` | All outbound links: YouTube, Telegram channel and community, Instagram, WhatsApp, partner account URLs. A `null` link renders as a "coming soon" button that shows a notice and never a dead link. **No email address is shown anywhere** (client instruction). |
| `partners.ts` | Each brand page: category, steps, benefits, eligibility, FAQ, disclosures, poster, claim form |
| `brands.ts` | Brand logo files (`public/brands/`) |
| `market.ts` | Ticker assets (Gold, BTC, ETH) |
| `legal.ts` | Shared risk and disclosure text |
| `src/data/campaigns.ts` | Offers & Giveaways items (current and past) |
| `src/lib/forms/definitions.ts` | Claim and contact form fields and validation |

**Draft markers.** Text inside `[[double brackets]]` is information the client still has to supply. While `SITE.showDraftMarkers` is `true` it shows as a visible "TBC" chip. Before launch, replace every `[[…]]` with real text, then set the flag to `false`. Text in `*asterisks*` gets the gold accent in headings.

After changing names, brands or colours, regenerate the social-share images and icons with `npm run og`.

**Placeholders.** Campaign posters are served from labelled placeholder files in `public/posters/*-poster-placeholder.svg`. Each file has the right pixel size and says "PLACEHOLDER". To swap one, drop the final file at the path listed in `assets.ts`, set `src` and `placeholder: false`. Regenerate the placeholder files with `npm run placeholders`.

## Integrations

- **Claim and contact forms** post to `/api/submit`. Protection: a signed time token, honeypot, rate limit (5 a minute and 20 an hour per IP address, per server instance), same-origin check, idempotency key and optional Cloudflare Turnstile. The success screen appears only after the server confirms storage. Every record is tagged `site: "tradewithankit"`, so a shared backend can tell sites apart.
  - `SUBMISSIONS_DRIVER=file` writes to `.data/submissions/*.jsonl`. Use it for local development only, because Vercel's file system is not persistent.
  - `SUBMISSIONS_DRIVER=webhook` POSTs to `SUBMISSIONS_WEBHOOK_URL`. **Use this in production.** It can point at the same endpoint MBL uses, so no second backend is needed.
- **ELEFIN claims** go through the Telegram bot in `links.ts` (`telegramClaims`), and the site does not collect them.
- **Market ticker**: see [MARKET-DATA.md](MARKET-DATA.md).
- **Live Now / YouTube**: the channel and its public ID are set in `links.ts`. The latest video comes from YouTube's public RSS feed, with no key needed. The section always shows the *published* schedule (Mon–Fri, 7–10 PM IST). It says "Live now" only when `YOUTUBE_API_KEY` is set and the YouTube API confirms a broadcast.
- **Analytics**: GA4 loads only when `PUBLIC_GA4_ID` is set and the visitor consents.

## Production checklist (environment variables)

Set these in the Vercel environment variables:
- `PUBLIC_SITE_URL`
- `FORM_SECRET` (a long random string)
- `SUBMISSIONS_DRIVER=webhook`, `SUBMISSIONS_WEBHOOK_URL` and `SUBMISSIONS_WEBHOOK_SECRET`
- `TWELVEDATA_API_KEY` (gold prices)
- Optional: `PUBLIC_TURNSTILE_SITE_KEY` with `TURNSTILE_SECRET_KEY`, `PUBLIC_GA4_ID`, and `YOUTUBE_API_KEY`

## Tests

Both suites drive the local Chrome through `playwright-core`, against a running dev server (`npm run dev` first).

```bash
npm run e2e                 # flows: forms, storage, errors, navigation, brand-page steps and links, no-email check
npm run qa                  # all pages × 7 viewports (360–1440): console errors, overflow, links, alt text, headings
```

The form rate limit is in memory. Running `e2e` several times within a minute will hit it (HTTP 429). Wait a minute or restart the dev server.

## Making the next founder site (e.g. Trade with Srujan)

The layout, components and integrations are shared. A new site is a copy of this repo with different config:
1. `src/config/founder.ts`: name, initials, handle, role, journey, community copy.
2. `src/config/links.ts`: that founder's YouTube (and channel ID), Telegram, WhatsApp, socials and partner referral URLs.
3. `src/config/partners.ts` and `site.ts`: remove or add brands (for example, drop COINSWITCH) and keep `NAV` in step.
4. `src/config/site.ts`: change `storageKey` and `refPrefix` (e.g. `tws` / `TWS`) so browser storage and claim references don't collide.
5. Update `src/config/assets.ts` (photo, logo, posters) and `public/favicon.svg`, then run `npm run placeholders` and `npm run og`.
6. Update `src/data/campaigns.ts` and the legal pages' entity details.

## Still needed from the client

See [PENDING-CHECKLIST.md](PENDING-CHECKLIST.md): assets, brand and offer details, contact items, legal and launch settings, with the file to update for each.
