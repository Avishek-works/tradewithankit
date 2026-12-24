# Trade with Ankit — website

The website for **Trade with Ankit**: gold & crypto live trading in Hindi with Ankit Jain, co-founder of Market Breakout Live. Its focus is gold and crypto offers (CoinSwitch, ELEFIN, SHARK Exchange), with Indian-market offers (Upstox, LEMONN, INDmoney) second. That brand order is client-specified and comes from the order in `partners.ts`.

The **brand pages follow the current MBL brand pages** for offers, steps, conditions, claims and FAQs (client instruction), under Trade with Ankit's own branding. MBL is named only where it is part of the real arrangement: the @MBLGoldBot claims bot, the `mbl` partner code and the affiliate disclosures. CoinSwitch is not on MBL: its content restates the client's poster and it keeps its own automated verification. Outstanding client items are listed in [PENDING-CHECKLIST.md](PENDING-CHECKLIST.md).

It is built with Astro: static pages plus a few serverless API routes, deployed on Vercel. The code was adapted from the Market Breakout Live (MBL) code base. The MBL site and its deployment were not changed.

## Run it

```bash
npm install
cp .env.example .env        # fill in what you have; the site runs without any keys
npm run dev                 # http://localhost:4321
npm run build               # production build (.vercel/output)
```

Node 22.23.4 or newer is required (see `engines` in `package.json`).

**Locked-down Windows machines.** If `astro` fails with "Cannot find native binding" because Windows Application Control blocks Astro's unsigned native compiler, install Astro's official WebAssembly compiler locally, without saving it to `package.json` (it declares `cpu: wasm32`, which would break `npm install` on Vercel):

```bash
npm install --no-save --force @astrojs/compiler-binding-wasm32-wasi@<same version as @astrojs/compiler-binding>
```

A plain `npm install` removes `--no-save` packages, so repeat this after installing dependencies.

## Where to edit content

Everything visitors read comes from `src/config/`, so content changes rarely need component edits.

| File | What it holds |
|---|---|
| `founder.ts` | Name, positioning, markets, session focus, published schedule (text + machine-readable window for the hero's session board), disclaimer, **client-approved About copy (verbatim)** and the journey timeline |
| `assets.ts` | Every client-supplied image (posters, logo, photo): required size, final file name, placeholder status |
| `site.ts` | Site name, navigation, support hours, support email (`SUPPORT_EMAIL`, `null` until the client confirms one; Contact and the footer show it once set), "Avail offers" target |
| `links.ts` | All outbound links: YouTube, Telegram channel and community, Instagram, WhatsApp, partner account URLs. A `null` link renders as a "coming soon" button that shows a notice and never a dead link. The official URLs are also listed in `scripts/link-audit.mjs`; change both together. |
| `partners.ts` | Each brand page: category, steps, benefits, eligibility, FAQ, disclosures, poster, claim form |
| `brands.ts` | Brand logo files (`public/brands/`) |
| `market.ts` | Ticker instruments (Gold, Silver, BTC, ETH live; WTI, NDX, SPX, DXY licence-gated) |
| `verification.ts` | CoinSwitch verification: sheet columns, completed values, 24-hour wait, invite expiry, demo rows |
| `legal.ts` | Shared risk and disclosure text |
| `src/data/campaigns.ts` | Contest & Giveaways items. Empty now, so `/offers` shows "No Live Contests Right Now". Add only real contests; the format is described in the file. The homepage section appears only while a contest is live |
| `src/lib/forms/definitions.ts` | Claim and contact form fields and validation |

**Draft markers.** Text inside `[[double brackets]]` is information the client still has to supply. While `SITE.showDraftMarkers` is `true` it shows as a visible "TBC" chip. Before launch, replace every `[[…]]` with real text, then set the flag to `false`. Text in `*asterisks*` gets the gold accent in headings.

After changing names, brands or colours, regenerate the social-share images and icons with `npm run og`.

**Posters.** The five official campaign posters (Upstox's is still to come) (1:1) are in `public/posters/`, made from the originals in `brand-source/` by `npm run brand`. To replace one, overwrite `brand-source/poster-<brand>.png`, run `npm run brand` and update its `alt` text in `assets.ts`. `npm run placeholders` still generates labelled placeholder files for a new site.

## Integrations

- **Claim and contact forms** post to `/api/submit`. Protection: a signed time token, honeypot, rate limits (per IP address and per phone or email), same-origin check, 16 KB body limit, duplicate protection and optional Cloudflare Turnstile. The success screen appears only after the server confirms storage. Every record is tagged `site: "tradewithankit"`, so a shared backend can tell sites apart.
  - `SUBMISSIONS_DRIVER=file` writes to `.data/submissions/*.jsonl`. Use it for local development only, because Vercel's file system is not persistent.
  - `SUBMISSIONS_DRIVER=webhook` POSTs to `SUBMISSIONS_WEBHOOK_URL`. **Use this in production.** It can point at the same endpoint MBL uses, so no second backend is needed.
- **CoinSwitch verification** (server-only, `src/lib/verification/`). After the claim is stored, the server reads the permanent Google Sheet with a service account (read-only), matches **both** the registered mobile and the CoinSwitch user ID to the same row, and answers:
  - Completed = TRUE → creates a personal Telegram invite (`createChatInviteLink`, one member, expires after `inviteExpiryHours`) and shows "Join VIP Telegram Group". A still-valid link is reused; it is never shown to anyone else.
  - Completed = FALSE → "Campaign steps not completed".
  - Not found → the client's message: "Your details have been submitted. Verification data may take some time to update. Please check again after 24 hours." with **Check again**. The 24 hours run from the **first** not-found attempt and are never restarted; after that the answer becomes "not found".
  - Sheet or Google unavailable → "temporarily unavailable". This is not a result: it never starts or changes the 24-hour window.
  - Protection: same-origin JSON only, per-IP rate limits, a 60-second re-check cooldown per record, a per-record lock (no duplicate invites), HMAC-signed tickets (the browser holds only the ticket, never identifiers or results), an audit log of every outcome, and no sheet contents in any response. At most 3 invites per person, and records are deleted after 180 days. Records live in Redis (`VERIFY_STORE=redis`); without a store or sheet credentials the form falls back to the normal "request received" flow.
  - Test locally without credentials: `VERIFY_SHEET_SOURCE=demo VERIFY_TELEGRAM=demo npm run dev` (rows in `verification.ts`: 9876543210 / CS10001 = TRUE, 9876543211 / CS10002 = FALSE, anything else = not found). Both demo switches are refused when `VERCEL_ENV=production`.
- **INDmoney claims** go through WhatsApp (`WHATSAPP` in `links.ts`); the page has no claim form. Upstox uses a claim form with manual review.
- **ELEFIN claims** go through the Telegram bot in `links.ts` (`telegramClaims`), and the site does not collect them.
- **Market ticker**: see [MARKET-DATA.md](MARKET-DATA.md).
- **Live Now / YouTube**: the channel and its public ID are set in `links.ts`. The latest video comes from YouTube's public RSS feed, with no key needed. The section always shows the *published* schedule (Mon–Fri, 8:00–10:30 PM IST). It says "Live now" only when `YOUTUBE_API_KEY` is set and the YouTube API confirms a broadcast.
- **Analytics**: GA4 loads only when `PUBLIC_GA4_ID` is set and the visitor consents.

## Security

- **Rate limits** (`src/lib/server/rate-limit.ts`): all `/api/*` 300 a minute per IP; forms 5 a minute and 20 an hour per IP, plus 6 an hour and 15 a day per phone or email; CoinSwitch checks 6 a minute and 30 an hour. A blocked request gets HTTP 429 with `Retry-After`. The per-form limits are shared between server instances **only when the Redis credentials are set**; otherwise each instance counts alone.
- **DDoS**: the code cannot stop a large attack by itself. In the Vercel dashboard, turn on the Firewall's bot protection, add a rate rule for `/api/*`, and set a spend limit.
- **Headers**: `npm run build` ends with `scripts/security-headers.mjs`, which adds the Content Security Policy and other headers to the Vercel output. Vercel must therefore build with `npm run build`. A new third-party script, frame or image host has to be allowed in that file.
- **Outside services** (`resilient-fetch.ts`): every call has a timeout and stops for 30 seconds after repeated failures. Telegram invites are never retried automatically, so no duplicate links are created.
- **Logs**: one JSON line per event, without form contents, tokens or raw IP addresses. Lines with `alert` mark repeated failures; connect them to a Vercel log alert.
- **`FORM_SECRET`** must be a long random string in production. Without it, automated CoinSwitch verification stays off.

## Production checklist (environment variables)

Set these in the Vercel environment variables:
- `PUBLIC_SITE_URL`
- `FORM_SECRET` (a long random string)
- `SUBMISSIONS_DRIVER=webhook`, `SUBMISSIONS_WEBHOOK_URL` and `SUBMISSIONS_WEBHOOK_SECRET`
- CoinSwitch verification: `COINSWITCH_SHEET_ID`, `COINSWITCH_SHEET_TAB`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_VIP_CHAT_ID`, `VERIFY_STORE=redis` with `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV's `KV_REST_API_URL` + `KV_REST_API_TOKEN`). Never set `VERIFY_SHEET_SOURCE` or `VERIFY_TELEGRAM` in production.
- Market data: nothing needed for Gold, Silver, BTC and ETH. `GLOBAL_MARKETS_PROVIDER` + `TWELVEDATA_API_KEY` only after licence approval (see MARKET-DATA.md).
- Optional: `PUBLIC_TURNSTILE_SITE_KEY` with `TURNSTILE_SECRET_KEY`, `PUBLIC_GA4_ID`, and `YOUTUBE_API_KEY`

## Tests

`e2e`, `links` and `qa` drive the local Chrome through `playwright-core`, against a running dev server. For `e2e`, start it with `VERIFY_SHEET_SOURCE=demo VERIFY_TELEGRAM=demo RATE_LIMIT_MULTIPLIER=100 SUBMIT_LIMIT_PER_HOUR=500 npm run dev`. `RATE_LIMIT_MULTIPLIER` raises the limits for tests and is ignored in production.

```bash
npm run e2e                 # flows: forms, storage, errors, CoinSwitch verification (every outcome), navigation, ticker, brand pages, About copy
npm run e2e:parallel        # the same checks in four processes (~45 s). Start the server with SUBMIT_LIMIT_PER_MINUTE=1000 SUBMIT_LIMIT_PER_HOUR=5000 and a fixed FORM_SECRET
npm run test:verify         # CoinSwitch verification against stand-ins for Google, Telegram and Redis (no server or credentials needed)
npm run test:security       # controlled abuse tests; starts its own local server, so stop your dev server first
npm run test:headers        # after npm run build: security headers, CSP, and no secrets in browser files
npm run links               # every button and link against the official URLs (does not open the outside sites)
npm run qa                  # all pages × 7 viewports (360–1440): console errors, overflow, links, alt text, headings
```

Without raised limits, repeated runs hit the hourly form limit (HTTP 429): restart the dev server between runs.

## Making the next founder site (e.g. Trade with Srujan)

The layout, components and integrations are shared. A new site is a copy of this repo with different config:
1. `src/config/founder.ts`: name, initials, handle, role, journey, community copy.
2. `src/config/links.ts`: that founder's YouTube (and channel ID), Telegram, WhatsApp, socials and partner referral URLs.
3. `src/config/partners.ts` and `site.ts`: remove or add brands (for example, drop CoinSwitch) and keep `NAV` in step.
4. `src/config/site.ts`: change `storageKey` and `refPrefix` (e.g. `tws` / `TWS`) so browser storage and claim references don't collide.
5. Put the brand files in `brand-source/` and run `npm run brand` (logo + app icons), update `src/config/assets.ts` (photo, logo, posters), then run `npm run placeholders` and `npm run og`.
6. Update `src/data/campaigns.ts` and the legal pages' entity details.

## Still needed from the client

See [PENDING-CHECKLIST.md](PENDING-CHECKLIST.md): assets, brand and offer details, contact items, legal and launch settings, with the file to update for each.
