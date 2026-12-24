# Trade with Ankit — pending information checklist

Everything below is shown on the site as a clearly marked placeholder: a "TBC" chip, a labelled placeholder image, or a "coming soon" button. None of it is presented as real offer information. Each item names the file to update.

Tick each item as it is supplied.

## Assets (to be provided by the client)

| ☐ | Item | Size / format | Where it goes |
|---|---|---|---|
| ☑ | Trade with Ankit official logo | Supplied (transparent PNG). Original in `brand-source/`; web copies via `npm run brand` | Used in the header and footer. Optional: an SVG version would be sharper at every size. Also used in the share images; the bull emblem is used for the favicon and app icons. |
| ☑ | Ankit's photograph | Supplied ("ankit new.png", Dec 2026), converted to `public/founder/ankit.webp` (cropped 4:5, head to abdomen, 784×980) + `ankit-480.webp`. Used on the About page only, never in the homepage hero. | Please confirm it is approved for public use. |
| ☑ | ELEFIN campaign poster | Supplied (1254×1254) | `brand-source/poster-elefin.png` → `public/posters/elefin-poster.webp` |
| ☑ | SHARK Exchange campaign poster | Supplied (1254×1254) | `brand-source/poster-shark-exchange.png` → `public/posters/shark-exchange-poster.webp` |
| ☑ | CoinSwitch campaign poster | Supplied (1254×1254) | `brand-source/poster-coinswitch.png` → `public/posters/coinswitch-poster.webp` |
| ☑ | LEMONN campaign poster | Supplied (1254×1254) | `brand-source/poster-lemonn.png` → `public/posters/lemonn-poster.webp` |
| ☑ | INDmoney campaign poster | Supplied (1254×1254) | `brand-source/poster-ind.png` → `public/posters/ind-poster.webp` |
| ☑ | CoinSwitch logo | Supplied (dark-background wordmark, 200×53 px). Original in `brand-source/` | Used on the offer card, campaign page and menus. Optional: a larger or SVG copy of the same dark version would look crisper on high-density screens. |
| ☐ | Upstox campaign poster | 1254×1254 | `POSTERS.upstox` in `src/config/assets.ts` (steps are in the comment there). Until then its page has no poster section. |
| ☐ | Complete LEMONN logo | The current file is cropped, so only the fruit mark is used | `public/brands/lemonn.png` |
| ☐ | Replacement logos for ELEFIN, SHARK Exchange and INDmoney (optional) | Same file names | The current files come from the MBL website |
| ☐ | Future contests (with dates), and any past giveaways | — | `src/data/campaigns.ts`. Add a contest only when it is real. Until then /offers shows "No Live Contests Right Now" and the homepage section stays hidden. Photos and videos: `src/data/highlights.ts` (gallery hidden while empty). |

To replace a poster, overwrite the file in `brand-source/` and run `npm run brand`.

## Brand and offer information

| ☐ | Item | Where |
|---|---|---|
| ☐ | CoinSwitch account-opening URL | `PARTNER_LINKS.coinswitch` in `src/config/links.ts`. Until then the button shows a "coming soon" notice. |
| ☐ | CoinSwitch: confirm the benefits and steps (taken from the poster), offer dates and the affiliate arrangement | `src/config/partners.ts` (CoinSwitch entry) |
| ☐ | Upstox: confirm the MRR indicator is available on its chart, and who reviews its claims. MBL verifies Upstox automatically; this site uses manual review | `src/config/partners.ts`, `definitions.ts` |
| ☑ | CoinSwitch user ID field | Now **required**: verification matches registered mobile + user ID to the same sheet row. |
| ☐ | Final offer values, eligibility and dates for ELEFIN, SHARK Exchange, LEMONN and INDmoney | These follow MBL's pages. Update them when MBL's are updated. |
| ☐ | Platforms' regulatory status and registrations | Placeholders in each brand's disclosures (to be provided by the platforms) |
| ☐ | Confirmation that the MBL referral links, codes and flows may be used on this site | `links.ts`: ELEFIN `go/mbl`, SHARK `code=MBL`, LEMONN, INDmoney, VIP Club, Pro Course, Telegram claims bot (`@MBLGoldBot`) |

## CoinSwitch verification (master brief, Part E)

The code is complete and tested with demo data. It switches on when these are supplied — **do not commit them; set them in Vercel**.

| ☐ | Item | Where |
|---|---|---|
| ☐ | Google Sheet file ID (the one permanent sheet) | `COINSWITCH_SHEET_ID` |
| ☐ | Tab name | `COINSWITCH_SHEET_TAB` (default `Campaign`) |
| ☐ | Exact header names of the identifier columns and the completion column, and the values that mean "completed" | `match`, `completedColumn`, `completedValues` in `src/config/verification.ts` (currently the demo placeholders *CoinSwitch ID*, *Mobile*, *Completed*) |
| ☐ | Which form fields map to which columns (if different from mobile + user ID) | `match[].field` in `verification.ts` |
| ☐ | Google service account (Sheets API enabled) and its key; share the sheet with its email as **Viewer** | `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` |
| ☐ | Telegram bot token; bot added to the VIP group as admin with only "Invite users via link" | `TELEGRAM_BOT_TOKEN` |
| ☐ | VIP group chat ID (`-100…`) | `TELEGRAM_VIP_CHAT_ID` |
| ☐ | Redis store (Upstash or Vercel KV integration) | `VERIFY_STORE=redis` + REST URL/token |
| ☐ | Confirm invite expiry (48 h now) and re-check cooldown (60 s) | `inviteExpiryHours`, `recheckCooldownSeconds` in `verification.ts` |

## Market data and regulatory approvals ⚠

| ☐ | Item | Where |
|---|---|---|
| ☐ | Approval + display licence for WTI, NASDAQ 100, S&P 500, DXY (built but **off**) | See MARKET-DATA.md, then `GLOBAL_MARKETS_PROVIDER`, `TWELVEDATA_API_KEY` |
| ☐ | Legal review: live gold prices beside ELEFIN / SHARK Exchange account links (RBI/FEMA) | MARKET-DATA.md → "Indian regulatory notes" |
| ☐ | Legal review: LEMONN / INDmoney referrals and SEBI's 2024 rules on unregistered persons | Same |
| ☐ | Hindi version of the crypto (VDA) risk disclaimer recommended by ASCI | `src/config/legal.ts` |

## Founder content

| ☐ | Item | Where |
|---|---|---|
| ☑ | About page copy (About Me, sessions, Join Me Live, My Journey, Community) | Supplied; used verbatim from `FOUNDER.about` / `journey` in `src/config/founder.ts` |

## Contact and social

| ☐ | Item | Where |
|---|---|---|
| ☑ | WhatsApp support number | Confirmed: 7620843618. INDmoney claims also use it. |
| ☐ | Confirm the homepage player: it shows Ankit's own channel's latest video, while every YouTube button opens Market Breakout Live | `YOUTUBE_CHANNEL_ID` in `links.ts` |
| ☐ | Open these three links once on a phone; the development network blocks them: VIP Trading Club, Pro Intraday Course, ELEFIN account | `links.ts` |
| ☐ | Additional social links (X, Facebook, LinkedIn…) | `LINKS` in `links.ts`. A link appears once its URL is set. |
| ☐ | Official support email | `SUPPORT_EMAIL` in `src/config/site.ts`. Nothing is shown until it is set. |

## Legal and launch

| ☐ | Item | Where |
|---|---|---|
| ☐ | Legal entity, registered address, grievance officer, data-retention periods, privacy response time | `src/pages/privacy-policy.astro` |
| ☐ | Affiliate arrangements: who receives compensation for each link | `src/pages/disclosures.astro`, `src/config/legal.ts` |
| ☐ | Who reviews claim submissions (for example the MBL team) | `privacy-policy.astro` |
| ☐ | Legal review and approval dates on the policy pages | `updated="…"` in each legal page |
| ☐ | Production domain | `PUBLIC_SITE_URL` |
| ☐ | Form secret and submission storage: webhook to the existing MBL backend | `FORM_SECRET`, `SUBMISSIONS_DRIVER=webhook`, `SUBMISSIONS_WEBHOOK_URL`, `SUBMISSIONS_WEBHOOK_SECRET` |
| ☑ | Gold/Silver prices | Keyless (gold-api.com). No key needed. |
| ☐ | Redis credentials in production: they also power the shared rate limits | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| ☐ | Vercel dashboard: Firewall bot protection, a rate rule for `/api/*`, a spend limit, log alerts | Vercel project settings |
| ☐ | Confirm: records kept 180 days, at most 3 invites per person, 6 claims an hour per phone or email | `src/config/verification.ts`, `src/pages/api/submit.ts` |
| ☐ | Access check: the Google Sheet is shared only with the service account (Viewer) and the team; Redis backups are on | Google and Upstash accounts |
| ☐ | Optional: YouTube Data API key for real "Live now" detection | `YOUTUBE_API_KEY`. Without it, the site shows the published schedule and the latest video, and never claims a stream is live. |
| ☐ | Optional: Cloudflare Turnstile and GA4 | See `.env.example` |
| ☐ | Before launch: replace every remaining `[[…]]`, then set `showDraftMarkers: false` | `src/config/site.ts` |
