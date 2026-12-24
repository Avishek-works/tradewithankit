import { MARKET_SYMBOLS, MARKET_TTL, type MarketGroup } from '../../config/market';
import { env } from '../env';
import { singleFlight } from '../server/resilient-fetch';
import { binance, goldApi, kraken, twelveDataGlobal } from './providers';
import { metalsOpen, usSessionOpen } from './session';
import type { GroupMeta, MarketProvider, MarketSnapshot, Quote } from './types';

/** Per group: providers in priority order. Empty = group disabled. */
function providersFor(group: MarketGroup): MarketProvider[] {
  if (group === 'crypto') return [binance, kraken];
  if (group === 'metals') return [goldApi];
  // WTI · NDX · SPX · DXY need a display licence. Nothing is enabled unless chosen on purpose.
  const key = env('TWELVEDATA_API_KEY');
  if (env('GLOBAL_MARKETS_PROVIDER', 'off') === 'twelvedata' && key) {
    return [twelveDataGlobal(key, env('GLOBAL_MARKETS_REALTIME') !== 'true')];
  }
  return [];
}

function groupOpen(group: MarketGroup): boolean {
  if (group === 'crypto') return true;
  if (group === 'metals') return metalsOpen();
  return usSessionOpen();
}

/** Last good values per quote id, kept in memory so one failed refresh never blanks the ticker. */
const lastGood = new Map<string, Quote>();
const fetched = new Map<MarketGroup, { at: number; meta: GroupMeta }>();

async function refreshGroup(group: MarketGroup): Promise<GroupMeta> {
  const cached = fetched.get(group);
  if (cached && Date.now() - cached.at < MARKET_TTL[group]) return cached.meta;

  const providers = providersFor(group);
  const prev = cached?.meta.fetchedAt ?? null;
  let meta: GroupMeta = { group, source: providers.length ? 'none' : 'off', kind: 'unavailable', marketOpen: groupOpen(group), stale: true, fetchedAt: prev };

  for (const p of providers) {
    try {
      const quotes = await p.fetch();
      const wanted = new Set(MARKET_SYMBOLS.filter((s) => s.group === group).map((s) => s.id));
      let got = 0;
      for (const q of quotes) {
        if (wanted.has(q.id) && q.price !== null) {
          lastGood.set(q.id, q);
          got++;
        }
      }
      if (got) {
        meta = { ...meta, source: p.name, kind: p.kind, stale: false, fetchedAt: new Date().toISOString() };
        break;
      }
    } catch {
      /* try the next provider */
    }
  }
  // Nothing fresh: keep serving the last good values, clearly flagged as stale (with their own timestamps).
  if (meta.kind === 'unavailable' && MARKET_SYMBOLS.some((s) => s.group === group && lastGood.has(s.id))) {
    meta = { ...meta, kind: cached?.meta.kind === 'delayed' ? 'delayed' : 'live', source: cached?.meta.source ?? 'Last known values', stale: true };
  }
  fetched.set(group, { at: Date.now(), meta });
  return meta;
}

export const getMarketSnapshot = singleFlight(async (): Promise<MarketSnapshot> => {
  const groups = await Promise.all([...new Set(MARKET_SYMBOLS.map((s) => s.group))].map(refreshGroup));
  return {
    quotes: MARKET_SYMBOLS.map((s) => lastGood.get(s.id) ?? { id: s.id, price: null, change: null, changePct: null, asOf: null }),
    groups,
  };
});
