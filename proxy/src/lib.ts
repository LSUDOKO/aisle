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
