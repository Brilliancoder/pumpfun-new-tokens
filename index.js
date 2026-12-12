import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: pumpfun-new-tokens [--limit 20] [--watch] [--json]';

/** The newest pump.fun launches, newest first. */
export const newTokens = ({ limit = 20, ...o } = {}) => call('/v1/memecoin/launches', { ...o, query: { limit } });

export const view = (d) => table(d.launches || [], [
  ['TICKER', (t) => t.symbol], ['NAME', (t) => (t.name || '').slice(0, 24)], ['MCAP', (t) => usd(t.market_cap_usd)],
  ['CURVE', (t) => t.progress_pct == null ? '-' : t.progress_pct + '%'], ['DEV BUY', (t) => t.creator_bought_sol == null ? '-' : num(t.creator_bought_sol) + ' SOL'],
  ['AGE', (t) => ago(t.created_at)], ['MINT', (t) => t.mint],
]);

export async function run(args) {
  const limit = Number(args.limit) || 20;
  if (!args.watch) { const data = await newTokens({ limit }); return { data, text: view(data) }; }
  const seen = new Set();
  for (;;) {
    const d = await newTokens({ limit: 50 });
    const fresh = (d.launches || []).filter((t) => !seen.has(t.mint)).reverse();
    for (const t of fresh) { if (seen.size) console.log([new Date().toLocaleTimeString(), t.symbol, usd(t.market_cap_usd), t.mint].join('  ')); seen.add(t.mint); }
    if (args.once) return { data: d, text: '' };
    await new Promise((r) => setTimeout(r, 5000));
  }
}
