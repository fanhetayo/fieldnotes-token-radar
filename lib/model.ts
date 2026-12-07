export interface Protocol { slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number; change_7d: number | null; mcap_usd: number | null; listed_at: string | null; gecko_id: string | null; symbol: string | null }
export interface Snapshot { as_of: string; source: string; floor_usd: number; protocols: Protocol[]; watchlist: string[] }
const cmp = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const excluded = /^(Bridge|Canonical Bridge|Cross Chain Bridge|Liquid Staking|Liquid Restaking|Restaked BTC|CEX|Stablecoin Wrapper|Staking Pool)$/i;
export function eligible(p: Protocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null && !excluded.test(p.category ?? '') && !/\b(wrapped|staked|staking)\b/i.test(p.name) && !/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)/i.test(p.name) && !/\s(v\d+(\.\d+)?|\d+\.\d+)$/i.test(p.name);
}
export function parseSnapshot(text: string): Snapshot {
  const s = JSON.parse(text);
  if (!s || !Array.isArray(s.protocols) || !Array.isArray(s.watchlist) || !/^\d{4}-\d{2}-\d{2}$/.test(s.as_of) || !Number.isFinite(Date.parse(s.as_of)) || !Number.isFinite(s.floor_usd) || typeof s.source !== 'string') throw new Error('Invalid snapshot envelope');
  const seen = new Set();
  for (const p of s.protocols) {
    if (!p || typeof p.slug !== 'string' || !/^[^\s]{1,128}$/.test(p.slug) || seen.has(p.slug) || typeof p.name !== 'string' || !p.name.trim() || !Array.isArray(p.chains) || !p.chains.every((c: unknown) => typeof c === 'string') || !Number.isSafeInteger(p.tvl_usd) || p.tvl_usd <= 0) throw new Error('Invalid protocol');
    for (const key of ['category', 'listed_at', 'gecko_id', 'symbol']) if (p[key] !== null && typeof p[key] !== 'string') throw new Error(`Invalid ${key}`);
    for (const key of ['change_7d', 'mcap_usd']) if (p[key] !== null && (typeof p[key] !== 'number' || !Number.isFinite(p[key]))) throw new Error(`Invalid ${key}`);
    seen.add(p.slug);
  }
  if (new Set(s.watchlist).size !== s.watchlist.length || !s.watchlist.every((x: unknown) => seen.has(x))) throw new Error('Invalid watchlist');
  return s;
}
export function quantile(values: number[], q: number): number {
  const a = [...values].sort((x,y) => x-y);
  if (!a.length) throw new Error('Empty quantile');
  const pos = (a.length-1)*q, i = Math.floor(pos);
  return a[i] + (a[Math.min(i+1,a.length-1)]-a[i])*(pos-i);
}
export function researchPlan(category: string | null): string[] {
  let study = 'Map the product, custody model and withdrawal process in official documentation; record unsupported claims rather than assuming rewards.';
  if (/Lending|CDP|Collateral/.test(category ?? '')) study = 'Model collateral haircuts, liquidation thresholds and oracle failures on paper; compare unlevered supply with doing nothing. Do not borrow to chase points.';
  else if (/Dexs|Liquidity|Farm|Yield/.test(category ?? '') && !/Leveraged/.test(category ?? '')) study = 'Simulate a small liquidity or vault position on paper; estimate impermanent loss, withdrawal queues, fees and reward dilution without depositing funds.';
  else if (/Derivatives|Options|Synthetics|Leveraged/.test(category ?? '')) study = 'Review margin, liquidation, funding and settlement rules using a paper position only; do not use leverage or trade to manufacture activity.';
  else if (/RWA|CeDeFi|Stablecoin|Payments|Card|Capital/.test(category ?? '')) study = 'Verify issuer identity, jurisdiction, custody, redemption rights and restrictions; calculate a redemption stress case before considering participation.';
  else if (/Restaking|BTC|Chain/.test(category ?? '')) study = 'Trace validator, bridge and slashing dependencies in documentation; examine exit timing and security assumptions without delegating or bridging assets.';
  return ['Verify the official project identity independently and read current terms. Snapshot token absence is not proof of a planned launch or eligibility; no wallet connection is needed for this research.', study, 'Check dated audits, admin-key permissions, incident history and user restrictions. Record sources and dates yourself; these facts are not provided by this sealed snapshot.', 'Only if an official incentive program is independently confirmed, document its exact eligibility, costs and end date. Otherwise mark incentives unverified and stop; do not spend, sign or approve transactions.'];
}
export function buildRadar(s: Snapshot) {
  const watch = new Set(s.watchlist);
  const peers = s.protocols.filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && (p.symbol !== null || p.gecko_id !== null) && !excluded.test(p.category ?? '') && !/\b(wrapped|staked|staking)\b/i.test(p.name) && !/\s(v\d+(\.\d+)?|\d+\.\d+)$/i.test(p.name)).sort((a,b)=>cmp(a.slug,b.slug));
  // Deduplicate shared tokens: one market cap must not stand for several independent observations.
  const unique = [...new Map(peers.map(p => [p.gecko_id ?? `symbol:${p.symbol}`, p])).values()];
  const globalRatios = unique.map(p => p.mcap_usd! / p.tvl_usd);
  const rows = s.protocols.filter(p => watch.has(p.slug) || eligible(p)).map(p => {
    const local = unique.filter(q => p.category !== null && q.category === p.category);
    const useLocal = local.length >= 5;
    const selected = useLocal ? local : unique;
    const ratios = useLocal ? local.map(q => q.mcap_usd! / q.tvl_usd) : globalRatios;
    const mode = useLocal ? 'category' : ratios.length >= 5 ? 'global fallback' : 'policy fallback';
    const empirical = ratios.length >= 5;
    const lower = empirical ? quantile(ratios, .1) : .1, upper = empirical ? quantile(ratios, .9) : .4;
    const winsor = empirical ? ratios.map(x => clamp(x, lower, upper)) : [.1,.25,.4];
    const median = quantile(winsor,.5);
    const ageRaw = p.listed_at === null ? NaN : (Date.parse(s.as_of)-Date.parse(p.listed_at))/86400000;
    const age = Number.isFinite(ageRaw) && ageRaw >= 0 ? Math.floor(ageRaw) : null;
    const confidenceScore = clamp((useLocal ? 55 : empirical ? 30 : 10) + Math.min(15,selected.length) + (p.change_7d === null ? 0 : 10) + (age === null ? 0 : 10) + (p.chains.length ? 5 : 0), 0, 95);
    const haircut = .5 + confidenceScore / 200;
    const momentum = p.change_7d === null ? 1 : 1 + clamp(p.change_7d,-30,30)/300;
    const value = (ratio: number) => Math.max(1,Math.min(100_000_000_000_000,Math.round(p.tvl_usd*ratio*haircut*momentum)));
    const center = value(median);
    const low = Math.min(center, value(quantile(winsor,.25)*.5));
    const high = Math.max(center, value(quantile(winsor,.75)*1.5));
    return {...p,rank:0,token_status:'unrecorded',watchlist:watch.has(p.slug),implied_value_usd:center,scenario_low_usd:low,scenario_high_usd:high,confidence_score:confidenceScore,confidence:confidenceScore >= 75 ? 'Stronger evidence' : confidenceScore >= 45 ? 'Limited evidence' : 'Thin evidence',age_days:age,farm_steps:researchPlan(p.category),evidence:{mode,category_peer_count:local.length,peer_count:empirical ? selected.length : 0,peer_slugs:empirical ? selected.map(q=>q.slug) : [],winsor_low:lower,winsor_high:upper,median_multiple:median,haircut,momentum},explanation:`${mode}: ${local.length} category peers; ${empirical ? selected.length : 0} observations used. TVL x median market-cap/TVL x ${haircut.toFixed(3)} evidence haircut x ${momentum.toFixed(3)} bounded momentum. Range is a sensitivity scenario, not a forecast or token price.`,risks:['No launch, allocation, supply or eligibility evidence. Market cap is not FDV or a personal reward estimate.','TVL can be recursive or subsidized; category economics and token value capture differ.','Parent-protocol metadata is absent outside the authoritative watchlist; manual identity review remains required.',...(p.change_7d === null ? ['Seven-day change is missing; neutral momentum is an assumption.'] : []),...(age === null ? ['Tracking date is missing or invalid; age evidence is withheld.'] : []),...(!useLocal ? ['Sparse category comparables: cross-category or policy fallback may be economically inappropriate.'] : [])]};
  }).sort((a,b)=>b.implied_value_usd-a.implied_value_usd || cmp(a.slug,b.slug));
  rows.forEach((r,i)=>r.rank=i+1);
  return {model_version:'Fieldnotes 1.0',as_of:s.as_of,source:s.source,watchlist_size:s.watchlist.length,board_size:rows.length,early_size:rows.filter(r=>!r.watchlist).length,excluded_size:s.protocols.length-rows.length,rows};
}
export function dataScript(data: unknown): string { return 'globalThis.RADAR = '+JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n'; }
