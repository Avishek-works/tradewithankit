/**
 * Market data providers — each returns real quotes or throws. No sample data.
 *
 *  Metals  goldapi     gold-api.com keyless spot price for XAU and XAG (price + timestamp, no % change).
 *                      Free, commercial use permitted by its terms; ~6 requests/second limit.
 *  Crypto  binance     Public market-data REST (data-api.binance.vision), no key. Real-time. USDT pairs.
 *          kraken      Fallback ticker (USD pairs). Real-time.
 *  Global  twelvedata  WTI · NDX · SPX · DXY. Needs TWELVEDATA_API_KEY on a plan that permits PUBLIC
 *                      DISPLAY (business tier) plus the exchanges' display licences. Off by default.
 * See MARKET-DATA.md for pricing, limits and licensing notes.
 */
import { MARKET_SYMBOLS } from '../../config/market';
import type { MarketProvider, Quote } from './types';

async function getJson<T>(url: string, init: RequestInit = {}, ms = 5000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; market-strip)', ...(init.headers ?? {}) } });
    if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};
const iso = (ms: number | null) => (ms && Number.isFinite(ms) ? new Date(ms).toISOString() : null);

/* ───────────── Metals ───────────── */

export const goldApi: MarketProvider = {
  name: 'gold-api.com',
  kind: 'live',
  async fetch() {
    const out = await Promise.allSettled(
      ([['XAU', 'xauusd'], ['XAG', 'xagusd']] as const).map(async ([sym, id]): Promise<Quote> => {
        const g = await getJson<{ price?: number; updatedAt?: string }>(`https://api.gold-api.com/price/${sym}`);
        return { id, price: num(g.price), change: null, changePct: null, asOf: g.updatedAt ?? null };
      }),
    );
    const ok = out.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    if (!ok.length) throw new Error('gold-api.com returned no data');
    return ok;
  },
};

/* ───────────── Crypto ───────────── */

export const binance: MarketProvider = {
  name: 'Binance',
  kind: 'live',
  async fetch() {
    const rows = await getJson<{ symbol: string; lastPrice: string; priceChange: string; priceChangePercent: string; closeTime: number }[]>(
      'https://data-api.binance.vision/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22%5D',
    );
    const map: Record<string, string> = { BTCUSDT: 'btc', ETHUSDT: 'eth' };
    return rows
      .filter((r) => map[r.symbol])
      .map((r) => ({ id: map[r.symbol], price: num(r.lastPrice), change: num(r.priceChange), changePct: num(r.priceChangePercent), asOf: iso(r.closeTime) }));
  },
};

export const kraken: MarketProvider = {
  name: 'Kraken',
  kind: 'live',
  async fetch() {
    const body = await getJson<{ result: Record<string, { c: string[]; o: string }> }>('https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD');
    const pick = (keys: string[], id: string): Quote => {
      const k = keys.find((x) => body.result[x]);
      const t = k ? body.result[k] : null;
      const last = num(t?.c?.[0]);
      const open = num(t?.o);
      const change = last !== null && open ? last - open : null;
      return { id, price: last, change, changePct: change !== null && open ? (change / open) * 100 : null, asOf: new Date().toISOString() };
    };
    return [pick(['XXBTZUSD', 'XBTUSD'], 'btc'), pick(['XETHZUSD', 'ETHUSD'], 'eth')];
  },
};

/* ───────────── Global (licence-gated) ───────────── */

type TdQuote = { symbol?: string; close?: string; change?: string; percent_change?: string; timestamp?: number; is_market_open?: boolean; status?: string; message?: string };

/** Twelve Data batch /quote. Only used when GLOBAL_MARKETS_PROVIDER=twelvedata (see index.ts). */
export function twelveDataGlobal(key: string, delayed: boolean): MarketProvider {
  const symbols = MARKET_SYMBOLS.filter((s) => s.group === 'global' && s.vendorSymbol);
  return {
    name: 'Twelve Data',
    kind: delayed ? 'delayed' : 'live',
    async fetch() {
      const list = symbols.map((s) => s.vendorSymbol!).join(',');
      const body = await getJson<Record<string, TdQuote> | TdQuote>(
        `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(list)}&apikey=${encodeURIComponent(key)}`,
      );
      // One symbol → a bare quote; several → keyed by symbol.
      const bySymbol: Record<string, TdQuote> = symbols.length === 1 ? { [symbols[0].vendorSymbol!]: body as TdQuote } : (body as Record<string, TdQuote>);
      if ((body as TdQuote).status === 'error') throw new Error((body as TdQuote).message ?? 'Twelve Data error');
      return symbols.flatMap((s): Quote[] => {
        const q = bySymbol[s.vendorSymbol!];
        if (!q || q.status === 'error') return [];
        return [{
          id: s.id,
          price: num(q.close),
          change: num(q.change),
          changePct: num(q.percent_change),
          asOf: iso((q.timestamp ?? 0) * 1000),
          marketOpen: typeof q.is_market_open === 'boolean' ? q.is_market_open : undefined,
        }];
      });
    },
  };
}
