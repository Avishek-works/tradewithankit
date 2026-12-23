# Live market data — Trade with Ankit

The ticker under the header shows only real values from a feed — never sample, estimated or invented prices. There are **no Indian market instruments** (master brief, Part J.5).

## Instruments

| Tile | Source | Key? | Status |
|---|---|---|---|
| GOLD · XAU/USD | gold-api.com spot price | No | **On.** Price + source timestamp; no daily % change (the source does not provide one). |
| SILVER · XAG/USD | gold-api.com spot price | No | **On.** Same as gold. |
| BITCOIN · BTC/USD | Binance public market data (REST + WebSocket); Kraken as fallback | No | **On.** Real-time. Priced in USDT on Binance (shown in the tile tooltip). |
| ETHEREUM · ETH/USD | Same as BTC | No | **On.** |
| CRUDE OIL · WTI | Twelve Data `WTI/USD` | Yes | **Off — needs approval + licence.** |
| NASDAQ 100 · NDX | Twelve Data `NDX` (symbol to confirm) | Yes | **Off — needs approval + licence.** |
| S&P 500 · SPX | Twelve Data `SPX` (symbol to confirm) | Yes | **Off — needs approval + licence.** |
| US DOLLAR INDEX · DXY | Twelve Data `DXY` (symbol to confirm) | Yes | **Off — needs approval + licence.** |

Configuration: `src/config/market.ts`. Providers: `src/lib/market/providers.ts`. Server API: `/api/market`.

## Why the four global instruments are off ⚠ needs client approval

Showing these values on a **public website** is a "public display" of exchange/index data, which needs a licence — it is not automatically permitted (master brief, Part J.10):

- **S&P 500** — S&P Dow Jones Indices (licensed via CME Group). **NASDAQ-100** — Nasdaq charges per-website display fees.
- **DXY** — ICE; needs an ICE public display agreement. **WTI** — CME/NYMEX; CME offers a "public website (delayed only)" licence.
- Free and individual API plans (Twelve Data's included) do **not** allow public display. Twelve Data's business tier (from about $149/month at the time of research) includes external display with the attribution "Data provided by Twelve Data". `WTI/USD` is confirmed on Twelve Data; SPX, NDX and DXY availability on that plan is **not yet confirmed** — ask Twelve Data in writing.

**To enable** after written approval and a licensed plan:
1. Confirm the vendor symbols in `MARKET_SYMBOLS` (`vendorSymbol`).
2. Set `GLOBAL_MARKETS_PROVIDER=twelvedata` and `TWELVEDATA_API_KEY` in Vercel. Leave `GLOBAL_MARKETS_REALTIME=false` unless the plan is real-time — tiles are then labelled **DELAYED**.
3. Add the vendor's required attribution if it differs from the source line under the strip.

## Indian regulatory notes ⚠ for legal review (not implemented as advice)

These were researched for the master brief and are **flagged for the client's lawyer**, not silently implemented:
- Live gold/forex quotes shown beside "open account" links to offshore brokers (ELEFIN, SHARK EXCHANGE) may read as promotion of forex/CFD trading. Indian residents may only trade forex through RBI-authorised entities, and RBI's Alert List also names websites that promote unauthorised platforms (neither brand is listed; the list is non-exhaustive).
- Crypto prices: ASCI's virtual-digital-asset advertising rules require the crypto risk disclaimer prominently and in the audience's language (a Hindi version is recommended).
- SEBI's 2024 rules on associations between regulated entities and unregistered persons giving trading calls may affect the LEMONN / IND Money referrals; mainly relevant if any content covers Indian securities.

## Honest states

Each tile is labelled on its own:
- **LIVE** — fresh value while the market trades.
- **DELAYED** — the licensed feed is delayed (global instruments).
- **CLOSE · 18 Dec** — market closed (metals: Fri 22:00 → Sun 22:00 UTC; US indices outside 09:30–16:00 New York or when the vendor says closed). The last price stays, dated.
- **STALE · 12:41 AM** — the server could not refresh, or the value is older than the stale threshold. The last good value is kept, with its own timestamp.
- **Unavailable** — gold only, when no value has ever been received. Other assets without a value are hidden.

Every tile's tooltip shows the source and "as of" time (IST). On wide screens a source line shows the providers and the last update time.

## Caching

- Server: one upstream call per group per TTL (`MARKET_TTL`: metals 30 s, crypto 8 s, global 60 s); last good values are kept in memory.
- CDN: `/api/market` sends `CDN-Cache-Control: s-maxage=10, stale-while-revalidate=60`, so Vercel's edge serves most visitors without touching the providers.
- Browser: polls every 20 s (2 min when markets are closed), BTC/ETH upgrade to the Binance WebSocket, and the last snapshot is kept in `localStorage` (shown as STALE with its timestamp until refreshed).
