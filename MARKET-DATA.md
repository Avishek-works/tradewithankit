# Live market data — Trade with Ankit

The ticker under the header shows **GOLD XAU/USD, BTC and ETH**, which match the site's gold and crypto focus. It shows only real values from a feed and never sample or estimated prices.

## Status (checked 21 Dec 2026 from the development machine)

| Asset | Source | Key needed | State |
|---|---|---|---|
| BTC, ETH | Binance public REST + WebSocket (Kraken fallback) | No | Working (live prices seen) |
| GOLD XAU/USD | Twelve Data (`TWELVEDATA_API_KEY`), else gold-api.com | Twelve Data: yes | gold-api.com was **unreachable from this network** (connection reset), so Gold showed **"— Unavailable"**. Set `TWELVEDATA_API_KEY` in production. |

## How each tile behaves
- **Live value:** price, % change and a green **LIVE** tag.
- **No value from any feed:**
  - **Gold** stays visible and shows `—` with **Unavailable**, because gold is a headline asset (`showWhenUnavailable: true` in `src/config/market.ts`).
  - **Other assets** are hidden.
- The last good snapshot is kept in the browser (`twa-market-v1`), so a failed request does not blank the strip. Once its age passes the limit it is tagged **Stale** instead of **LIVE**.

## Adding or removing an asset
Edit `MARKET_SYMBOLS` in `src/config/market.ts`. The API groups and the ticker read from that list.

Indian indices (NIFTY/SENSEX) are switched off. Showing them on a public site needs a licensed vendor feed (NSE/BSE display rights). If that is ever wanted, the `INDIA_PROVIDER=http` path inherited from the MBL code base can be pointed at a licensed vendor proxy.

## Environment variables
- `TWELVEDATA_API_KEY`: gold (server-side only, never sent to the browser).
- `INDIA_PROVIDER`, `MARKET_FEED_URL`, `MARKET_FEED_TOKEN`: unused here (leave `off`).
