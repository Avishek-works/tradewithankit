/**
 * Market strip configuration. There is NO demo/sample data: every value comes from a provider in
 * src/lib/market/providers.ts, or the tile is hidden / shown as unavailable. No Indian instruments.
 * Provider choice + credentials live in environment variables (see MARKET-DATA.md).
 */
export type MarketGroup = 'metals' | 'crypto' | 'global';

export interface MarketSymbol {
  id: string;
  /** Short name shown first on the tile, e.g. "GOLD". */
  label: string;
  /** Instrument code shown after it, e.g. "XAU/USD". */
  code: string;
  group: MarketGroup;
  currency: 'USD';
  /** Decimal places to display. */
  dp: number;
  /** Show the tile as “Unavailable” (no number) when its feed is down, instead of hiding it. */
  showWhenUnavailable?: boolean;
  /**
   * Licence-gated: only rendered when the server reports data for it. These are hidden by default
   * and need GLOBAL_MARKETS_PROVIDER + a display licence (see MARKET-DATA.md).
   */
  optional?: boolean;
  /** Twelve Data symbol (global group only). TODO(client): confirm with Twelve Data before enabling. */
  vendorSymbol?: string;
}

/**
 * Order = order on the strip. Gold, silver and crypto are live by default (keyless public sources
 * that permit display). The four "global" instruments need a paid display licence via a data vendor
 * and stay off until the client approves that and sets GLOBAL_MARKETS_PROVIDER.
 */
export const MARKET_SYMBOLS: MarketSymbol[] = [
  { id: 'xauusd', label: 'GOLD', code: 'XAU/USD', group: 'metals', currency: 'USD', dp: 2, showWhenUnavailable: true },
  { id: 'xagusd', label: 'SILVER', code: 'XAG/USD', group: 'metals', currency: 'USD', dp: 3 },
  { id: 'btc', label: 'BITCOIN', code: 'BTC/USD', group: 'crypto', currency: 'USD', dp: 0 },
  { id: 'eth', label: 'ETHEREUM', code: 'ETH/USD', group: 'crypto', currency: 'USD', dp: 2 },
  { id: 'wti', label: 'CRUDE OIL', code: 'WTI', group: 'global', currency: 'USD', dp: 2, optional: true, vendorSymbol: 'WTI/USD' },
  { id: 'ndx', label: 'NASDAQ 100', code: 'NDX', group: 'global', currency: 'USD', dp: 2, optional: true, vendorSymbol: 'NDX' },
  { id: 'spx', label: 'S&P 500', code: 'SPX', group: 'global', currency: 'USD', dp: 2, optional: true, vendorSymbol: 'SPX' },
  { id: 'dxy', label: 'US DOLLAR INDEX', code: 'DXY', group: 'global', currency: 'USD', dp: 3, optional: true, vendorSymbol: 'DXY' },
];

/** Server-side cache per group (ms): how long one upstream answer is reused. */
export const MARKET_TTL: Record<MarketGroup, number> = { metals: 30_000, crypto: 8_000, global: 60_000 };

/** Browser polling interval (ms) as a fallback when the WebSocket is not connected. */
export const MARKET_REFRESH = { open: 20_000, closed: 120_000 };

/** A quote older than this (ms) is flagged STALE while its market should be updating. */
export const STALE_AFTER: Record<MarketGroup, number> = {
  metals: 15 * 60_000,
  crypto: 3 * 60_000,
  global: 30 * 60_000, // delayed feeds lag ~15–20 min
};

/** Human names for the source line under the strip. */
export const MARKET_SOURCE_NOTE = 'Indicative prices for information only — not an offer, quote or advice.';
