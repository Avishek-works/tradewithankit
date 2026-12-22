# Trade with Ankit — pending information checklist

Everything below is shown on the site as a clearly marked placeholder: a "TBC" chip, a labelled placeholder image, or a "coming soon" button. None of it is presented as real offer information. Each item names the file to update.

Tick each item as it is supplied.

## Assets (to be provided by the client)

| ☐ | Item | Size / format | Where it goes |
|---|---|---|---|
| ☐ | Trade with Ankit official logo | Horizontal, for dark backgrounds; SVG preferred, or PNG ≥ 640×160 on transparent | `public/brand/tradewithankit-logo.svg`, then set `SITE_LOGO` in `src/config/assets.ts`. Run `npm run og` to refresh the share images and icons. |
| ☐ | Ankit's photograph | 4:5, ≥ 800×1000 | `public/founder/ankit.webp`, then set `FOUNDER_PHOTO` in `assets.ts` |
| ☐ | ELEFIN campaign poster | 1080×1350 (4:5) | `public/posters/elefin-poster.webp` → `POSTERS.elefin` in `assets.ts` |
| ☐ | SHARK EXCHANGE campaign poster | 1080×1350 (4:5) | `public/posters/shark-exchange-poster.webp` |
| ☐ | COINSWITCH campaign poster | 1920×1080 (16:9) | `public/posters/coinswitch-poster.webp` |
| ☐ | LEMONN campaign poster | 1080×1350 (4:5) | `public/posters/lemonn-poster.webp` |
| ☐ | IND Money campaign poster | 1920×1080 (16:9) | `public/posters/ind-poster.webp` |
| ☐ | COINSWITCH logo | SVG, or PNG on transparent background | `public/brands/coinswitch.svg`, then add it to `BRAND_LOGOS` in `src/config/brands.ts` |
| ☐ | Complete LEMONN logo | The current file is cropped, so only the fruit mark is used | `public/brands/lemonn.png` |
| ☐ | Replacement logos for ELEFIN, SHARK EXCHANGE and IND Money (optional) | Same file names | The current files come from the MBL website |
| ☐ | Offers & Giveaways artwork and campaigns | 1080×1350 | `src/data/campaigns.ts`. The two current entries are tagged "Sample · details TBC". |

To replace a poster, drop the file in place, then in `assets.ts` set `src` to the new path and `placeholder: false`.

## Brand and offer information

| ☐ | Item | Where |
|---|---|---|
| ☐ | COINSWITCH account-opening URL | `PARTNER_LINKS.coinswitch` in `src/config/links.ts`. Until then the button shows a "coming soon" notice. |
| ☐ | COINSWITCH offer, benefits, eligibility, dates and affiliate arrangement | `src/config/partners.ts` (COINSWITCH entry) |
| ☐ | Whether the COINSWITCH claim form's user ID field is required | `src/lib/forms/definitions.ts` |
| ☐ | Final offer values, eligibility and dates for ELEFIN, SHARK EXCHANGE, LEMONN and IND Money | These follow MBL's pages. Update them when MBL's are updated. |
| ☐ | Platforms' regulatory status and registrations | Placeholders in each brand's disclosures (to be provided by the platforms) |
| ☐ | Confirmation that the MBL referral links, codes and flows may be used on this site | `links.ts`: ELEFIN `go/mbl`, SHARK `code=MBL`, LEMONN, IND Money, VIP Club, Pro Course, Telegram claims bot (`@MBLGoldBot`) |

## Founder content

| ☐ | Item | Where |
|---|---|---|
| ☐ | Additional journey details (how it started, the year MBL was co-founded, anything else to share) | `journey` in `src/config/founder.ts` |

## Contact and social

| ☐ | Item | Where |
|---|---|---|
| ☐ | Confirm the WhatsApp support number. It comes from MBL (`917620843618`) because MBL's FAQs and claim help refer to WhatsApp. | `WHATSAPP` in `links.ts`. Set it to `null` to hide WhatsApp everywhere. |
| ☐ | Additional social links (X, Facebook, LinkedIn…) | `LINKS` in `links.ts`. A link appears once its URL is set. |
| — | Email | **Not displayed, by instruction.** Do not add one. |

## Legal and launch

| ☐ | Item | Where |
|---|---|---|
| ☐ | Legal entity, registered address, grievance officer, data-retention periods, privacy response time | `src/pages/privacy-policy.astro` |
| ☐ | Affiliate arrangements: who receives compensation for each link | `src/pages/disclosures.astro`, `src/config/legal.ts` |
| ☐ | Who reviews claim submissions (for example the MBL team) | `privacy-policy.astro` |
| ☐ | Legal review and approval dates on the policy pages | `updated="…"` in each legal page |
| ☐ | Production domain | `PUBLIC_SITE_URL` |
| ☐ | Form secret and submission storage: webhook to the existing MBL backend | `FORM_SECRET`, `SUBMISSIONS_DRIVER=webhook`, `SUBMISSIONS_WEBHOOK_URL`, `SUBMISSIONS_WEBHOOK_SECRET` |
| ☐ | Gold price feed key | `TWELVEDATA_API_KEY`. Without it, Gold shows "Unavailable". |
| ☐ | Optional: YouTube Data API key for real "Live now" detection | `YOUTUBE_API_KEY`. Without it, the site shows the published schedule and the latest video, and never claims a stream is live. |
| ☐ | Optional: Cloudflare Turnstile and GA4 | See `.env.example` |
| ☐ | Before launch: replace every remaining `[[…]]`, then set `showDraftMarkers: false` | `src/config/site.ts` |
