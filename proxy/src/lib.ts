// Pure helpers: validation, normalisers, joins. No I/O here so vitest can cover it without a network.

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s);
export const isSolAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
export const isRwaId = (s: string) => /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/.test(s);

export const num = (x: unknown): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

// Issuers that have Solana mints for stocks, in order of preference.
// `suffix` is what the issuer appends to the ticker (NVDA -> NVDAx, NVDAon). CoinGecko's issuer
// endpoint does not return the RWA id of a token, so the ticker is the join key.
// ponytail: ticker join, checked against /rwas/{id} for nvidia, apple, coca-cola, tesla. If an
// issuer ever breaks its naming rule, /v1/stocks/:id still reads the mint from /rwas/{id} itself.
export const ISSUERS = [
  { id: 'xstocks-ecosystem', suffix: 'x' },
  { id: 'ondo-tokenized-assets', suffix: 'on' },
  { id: 'backpack-securities-ecosystem', suffix: '' },
  { id: 'securitize-ecosystem', suffix: '' },
  { id: 'prestocks-ecosystem', suffix: '' },
] as const;

const issuerRank = (issuerId: string) => {
  const i = ISSUERS.findIndex((x) => x.id === issuerId);
  return i < 0 ? ISSUERS.length : i;
};

export interface MarketRow {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number | null;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
}

export interface SolToken {
  symbol: string;
  name: string;
  mint: string;
  issuer: string;
  issuerId: string;
}

/** A Solana token from an issuer list, with `base` = the underlying ticker in lowercase. */
export interface IssuerToken extends SolToken {
  base: string;
}

export interface Stock extends MarketRow {
  mint: string;
  tokenSymbol: string;
  issuer: string;
}

export interface Pool {
  address: string;
  dex: string | null;
  name: string | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  priceUsd: number | null;
  buys24h: number | null;
  sells24h: number | null;
  createdAt: string | null;
}

const imageOf = (img: any): string | null => (typeof img === 'string' ? img : img?.large ?? img?.small ?? img?.thumb ?? null);

/** One row of /rwas/markets (or the top of /rwas/{id}) -> our flat shape. */
export function toMarketRow(r: any): MarketRow {
  const m = r?.tokenized_market_data ?? {};
  return {
    id: String(r.id),
    symbol: String(r.symbol ?? '').toUpperCase(),
    name: String(r.name ?? ''),
    image: imageOf(r.image),
    price: num(m.current_price),
    change24h: num(m.price_change_percentage_24h),
    marketCap: num(m.market_cap),
    volume24h: num(m.total_volume),
  };
}

const tokenSymbol = (raw: string, issuerId: string) => {
  const suffix = ISSUERS.find((i) => i.id === issuerId)?.suffix ?? '';
  const s = String(raw ?? '');
  return suffix && s.toLowerCase().endsWith(suffix) ? s.slice(0, -suffix.length).toUpperCase() + suffix : s.toUpperCase();
};

/** /rwas/issuers/{id} -> its Solana tokens. */
export function issuerSolTokens(issuerId: string, resp: any): IssuerToken[] {
  const suffix = ISSUERS.find((i) => i.id === issuerId)?.suffix ?? '';
  const out: IssuerToken[] = [];
  for (const t of resp?.tokens ?? []) {
    const mint = t?.platforms?.solana;
    const sym = String(t?.symbol ?? '').toLowerCase();
    if (!mint || !sym || !sym.endsWith(suffix) || sym.length <= suffix.length) continue;
    out.push({
      base: suffix ? sym.slice(0, -suffix.length) : sym,
      symbol: tokenSymbol(sym, issuerId),
      name: String(t.name ?? ''),
      mint,
      issuer: String(resp?.name ?? issuerId),
      issuerId,
    });
  }
  return out;
}

/** `tokens` of /rwas/{id}?tokens=true -> Solana ones, preferred issuer first. */
export function detailSolTokens(detail: any): SolToken[] {
  const out: SolToken[] = [];
  for (const t of detail?.tokens ?? []) {
    const mint = t?.platforms?.solana;
    if (!mint) continue;
    const issuerId = String(t.issuer_details?.id ?? '');
    out.push({ symbol: tokenSymbol(t.symbol, issuerId), name: String(t.name ?? ''), mint, issuer: String(t.issuer_details?.name ?? issuerId), issuerId });
  }
  return out.sort((a, b) => issuerRank(a.issuerId) - issuerRank(b.issuerId));
}

/** xStocks first, else Ondo, else any. */
export function pickToken<T extends SolToken>(tokens: T[]): T | null {
  let best: T | null = null;
  for (const t of tokens) if (!best || issuerRank(t.issuerId) < issuerRank(best.issuerId)) best = t;
  return best;
}

/** RWA id -> its Solana tokens, joined on the ticker. */
export function groupTokens(markets: MarketRow[], tokens: IssuerToken[]): Map<string, IssuerToken[]> {
  const idBySymbol = new Map(markets.map((m) => [m.symbol.toLowerCase(), m.id]));
  const out = new Map<string, IssuerToken[]>();
  for (const t of tokens) {
    const id = idBySymbol.get(t.base);
    if (!id) continue;
    const list = out.get(id);
    if (list) list.push(t);
    else out.set(id, [t]);
  }
  return out;
}

/** The /v1/stocks list: stocks that have a Solana mint, biggest market cap first, optional name/symbol filter. */
export function buildStocks(markets: MarketRow[], tokens: IssuerToken[], q?: string): Stock[] {
  const byId = groupTokens(markets, tokens);
  const needle = q?.trim().toLowerCase();
  const out: Stock[] = [];
  for (const m of markets) {
    const tok = pickToken(byId.get(m.id) ?? []);
    if (!tok) continue;
    if (needle && !m.name.toLowerCase().includes(needle) && !m.symbol.toLowerCase().includes(needle)) continue;
    out.push({ ...m, mint: tok.mint, tokenSymbol: tok.symbol, issuer: tok.issuer });
  }
  return out.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
}

/**
 * Deepest pool (by reserve_in_usd) from a GeckoTerminal /tokens/{mint}/pools `data` array.
 * Pools with no reserve are skipped: order-book markets report `null` there and carry stale prices
 * (GOOGon showed $2.3M a share on 2026-12-13).
 */
export function pickPool(pools: any[], mint: string): Pool | null {
  let best: any = null;
  for (const p of pools ?? []) {
    if ((num(p?.attributes?.reserve_in_usd) ?? 0) > (num(best?.attributes?.reserve_in_usd) ?? 0)) best = p;
  }
  if (!best) return null;
  const a = best.attributes;
  const isBase = best.relationships?.base_token?.data?.id === `solana_${mint}`;
  return {
    address: a.address,
    dex: best.relationships?.dex?.data?.id ?? null,
    name: a.name ?? null,
    liquidityUsd: num(a.reserve_in_usd),
    volume24hUsd: num(a.volume_usd?.h24),
    priceUsd: num(isBase ? a.base_token_price_usd : a.quote_token_price_usd),
    buys24h: num(a.transactions?.h24?.buys),
    sells24h: num(a.transactions?.h24?.sells),
    createdAt: a.pool_created_at ?? null,
  };
}

/** How far the Solana pool price sits from CoinGecko's aggregate price, in percent. */
export function gapPct(poolPriceUsd: number | null | undefined, price: number | null | undefined): number | null {
  if (poolPriceUsd == null || price == null || !Number.isFinite(poolPriceUsd) || !Number.isFinite(price) || price === 0) return null;
  return Math.round(((poolPriceUsd - price) / price) * 1e6) / 1e4;
}

const STALE_VOLUME_USD = 500;
const STALE_LIQUIDITY_USD = 5000;
const STALE_GAP_PCT = 25;

/**
 * The gap to show for a pool, or `poolStale` when the pool cannot be trusted for one:
 * under $500 traded in 24 h, under $5000 of liquidity, or a price more than 25 % away from the stock.
 * A stale pool gets no gap. No pool at all is not "stale": both come back empty.
 */
export function poolHealth(pool: Pool | null | undefined, price: number | null | undefined): { gapPct: number | null; poolStale: boolean } {
  if (!pool) return { gapPct: null, poolStale: false };
  const gap = gapPct(pool.priceUsd, price);
  const poolStale = (pool.volume24hUsd ?? 0) < STALE_VOLUME_USD || (pool.liquidityUsd ?? 0) < STALE_LIQUIDITY_USD || (gap !== null && Math.abs(gap) > STALE_GAP_PCT);
  return { gapPct: poolStale ? null : gap, poolStale };
}

/** Top movers among stocks that actually trade (24 h volume over $10k), so dead tokens do not top the lists. */
export function movers(stocks: Stock[], n = 5): { gainers: Stock[]; losers: Stock[]; active: Stock[] } {
  const live = stocks.filter((s) => (s.volume24h ?? 0) > 10_000);
  const moved = live.filter((s): s is Stock & { change24h: number } => s.change24h !== null);
  return {
    gainers: moved.filter((s) => s.change24h > 0).sort((a, b) => b.change24h - a.change24h).slice(0, n),
    losers: moved.filter((s) => s.change24h < 0).sort((a, b) => a.change24h - b.change24h).slice(0, n),
    active: [...live].sort((a, b) => (b.volume24h ?? 0) - (a.volume24h ?? 0)).slice(0, n),
  };
}

// ---------- wallet ----------

/** One token balance of a wallet. `valueUsd` / `tokenPriceUsd` are that token's own market value, when the source knows it. */
export interface Balance {
  mint: string;
  amount: number;
  valueUsd: number | null;
  tokenPriceUsd: number | null;
}

/** CoinGecko /onchain/wallets/{address}/balances -> Solana balances above zero. */
export function cgBalances(resp: any): Balance[] {
  const out: Balance[] = [];
  for (const b of resp?.data?.attributes?.balances ?? []) {
    if (b?.network !== 'solana' || !b.address) continue;
    const raw = num(b.balance_raw);
    const amount = num(b.balance) ?? (raw !== null && num(b.decimals) !== null ? raw / 10 ** Number(b.decimals) : null);
    if (!amount || amount <= 0) continue;
    out.push({ mint: b.address, amount, valueUsd: num(b.value_usd), tokenPriceUsd: num(b.price_usd) });
  }
  return out;
}

/** CoinGecko /onchain/wallets/{address}/pnl -> mint -> average buy price in USD, for tokens the wallet has bought. */
export function cgAvgBuy(resp: any): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of resp?.data?.attributes?.token_stats ?? []) {
    const avg = num(t?.average_buy_price_usd);
    if (t?.network === 'solana' && t.address && avg !== null && avg > 0 && (num(t.total_buy_count) ?? 0) > 0) out[t.address] = avg;
  }
  return out;
}

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  mint: string;
  tokenSymbol: string;
  issuer: string;
  amount: number;
  price: number | null;
  tokenPriceUsd: number | null;
  valueUsd: number | null;
  change24h: number | null;
  costUsd: number | null;
  pnlUsd: number | null;
  pnlPct: number | null;
}

/**
 * Wallet balances joined against every Solana stock mint: one row per mint, biggest value first.
 * ponytail: cost is "amount held x average buy price", so tokens that were transferred in count at the
 * wallet's average buy price. CoinGecko's own unrealized PnL is not used: it is worked out on bought minus
 * sold, which is wrong for any wallet that moved tokens in or out.
 */
export function buildHoldings(markets: MarketRow[], tokens: IssuerToken[], balances: Balance[], avgBuy?: Record<string, number> | null) {
  const held = new Map(balances.map((b) => [b.mint, b]));
  const rows = new Map(markets.map((m) => [m.id, m]));
  const holdings: Holding[] = [];
  for (const [id, list] of groupTokens(markets, tokens)) {
    const m = rows.get(id)!;
    for (const t of list) {
      const b = held.get(t.mint);
      if (!b || !(b.amount > 0)) continue;
      const valueUsd = b.valueUsd ?? (m.price === null ? null : b.amount * m.price);
      const avg = avgBuy?.[t.mint];
      const costUsd = avg ? b.amount * avg : null;
      const pnlUsd = costUsd !== null && valueUsd !== null ? valueUsd - costUsd : null;
      holdings.push({
        id, symbol: m.symbol, name: m.name, image: m.image, mint: t.mint, tokenSymbol: t.symbol, issuer: t.issuer,
        amount: b.amount, price: m.price, tokenPriceUsd: b.tokenPriceUsd, valueUsd, change24h: m.change24h,
        costUsd, pnlUsd, pnlPct: pnlUsd !== null && costUsd ? Math.round((pnlUsd / costUsd) * 1e6) / 1e4 : null,
      });
    }
  }
  holdings.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  const known = holdings.filter((h) => h.pnlUsd !== null);
  return {
    totalUsd: holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0),
    pnlUsd: known.length ? known.reduce((s, h) => s + h.pnlUsd!, 0) : null,
    holdings,
  };
}

// ---------- in-flight dedupe ----------

/**
 * Join a call that is already running for `key`, or start it. `owner` is true for the caller that started it.
 * The entry is removed as soon as the call settles, so nothing is held after the fact.
 */
export function inflight<T>(pending: Map<string, Promise<unknown>>, key: string, fn: () => Promise<T>): { promise: Promise<T>; owner: boolean } {
  const running = pending.get(key) as Promise<T> | undefined;
  if (running) return { promise: running, owner: false };
  const promise = fn().finally(() => pending.delete(key));
  pending.set(key, promise);
  return { promise, owner: true };
}

// ---------- cache rules ----------

export const STALE_MAX_AGE_S = 3600;

/** What a cached value fetched at `t` (ms) is worth now: usable as is, usable only if a refresh fails, or nothing. */
export function freshness(t: number, ttlSeconds: number, now: number): 'fresh' | 'stale' | 'expired' {
  const age = (now - t) / 1000;
  if (age < ttlSeconds) return 'fresh';
  return age < STALE_MAX_AGE_S ? 'stale' : 'expired';
}

/** Serve-stale applies to upstream trouble (429, 5xx, timeout: all surface as 502), never to 4xx such as "not found". */
export const staleOk = (err: unknown): boolean => err instanceof HttpError && err.status === 502;
