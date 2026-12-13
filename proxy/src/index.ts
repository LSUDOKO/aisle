import { matchBrand } from './brands';
import {
  HttpError,
  ISSUERS,
  buildStocks,
  detailSolTokens,
  gapPct,
  groupTokens,
  isBarcode,
  isRwaId,
  isSolAddress,
  issuerSolTokens,
  num,
  pickPool,
  pickToken,
  toMarketRow,
  type IssuerToken,
  type MarketRow,
  type Pool,
} from './lib';

interface AppEnv {
  COINGECKO_API_KEY?: string;
  COINGECKO_DEMO_API_KEY?: string;
  JUPITER_API_KEY?: string;
  SOLANA_RPC_URL?: string;
}

/** Per-request state: `miss` flips when anything had to be fetched, `oldest` is the age of the stalest piece used. */
interface Rc {
  env: AppEnv;
  ctx: ExecutionContext;
  miss: boolean;
  oldest: number;
}

const CG = 'CoinGecko API';
const UA = 'aisle-proxy/1.0';
const MIN = 60;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });

const bad = (message: string) => new HttpError(400, 'bad_request', message);

// ---------- upstream ----------

async function up(label: string, url: string, init: RequestInit = {}, opt: { null404?: boolean; relay4xx?: boolean } = {}): Promise<any> {
  let r: Response;
  try {
    r = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  } catch (e) {
    console.warn(`${label} fetch failed: ${(e as Error)?.name}`); // never log the URL: RPC URLs carry keys
    throw new HttpError(502, 'upstream_unreachable', `${label} did not answer within 10 s`);
  }
  if (r.status === 404) {
    if (opt.null404) return null;
    throw new HttpError(404, 'not_found', `${label} has nothing at that id`);
  }
  if (r.status === 429) throw new HttpError(502, 'upstream_rate_limited', `${label} rate limit reached, try again in a minute`);
  if (opt.relay4xx && r.status >= 400 && r.status < 500) {
    const body: any = await r.json().catch(() => null);
    throw new HttpError(400, 'upstream_rejected', `${label}: ${body?.error ?? body?.message ?? `request rejected (${r.status})`}`);
  }
  if (!r.ok) {
    console.warn(`${label} ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`);
    throw new HttpError(502, 'upstream_error', `${label} returned ${r.status}`);
  }
  try {
    return await r.json();
  } catch {
    throw new HttpError(502, 'upstream_error', `${label} sent a response that is not JSON`);
  }
}

function cg(rc: Rc, path: string) {
  const { COINGECKO_API_KEY: pro, COINGECKO_DEMO_API_KEY: demo } = rc.env;
  const auth: Record<string, string> = pro ? { 'x-cg-pro-api-key': pro } : demo ? { 'x-cg-demo-api-key': demo } : {};
  return up('CoinGecko', (pro ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3') + path, {
    headers: { accept: 'application/json', 'user-agent': UA, ...auth },
  });
}

function onchain(rc: Rc, path: string) {
  const pro = rc.env.COINGECKO_API_KEY;
  const auth: Record<string, string> = pro ? { 'x-cg-pro-api-key': pro } : {};
  return up('CoinGecko onchain', (pro ? 'https://pro-api.coingecko.com/api/v3/onchain' : 'https://api.geckoterminal.com/api/v2') + path, {
    headers: { accept: 'application/json', 'user-agent': UA, ...auth },
  });
}

function jupiter(rc: Rc, path: string, init: RequestInit = {}) {
  const key = rc.env.JUPITER_API_KEY;
  const auth: Record<string, string> = key ? { 'x-api-key': key } : {};
  return up(
    'Jupiter',
    (key ? 'https://api.jup.ag' : 'https://lite-api.jup.ag') + '/swap/v1' + path,
    { ...init, headers: { accept: 'application/json', 'content-type': 'application/json', 'user-agent': UA, ...auth } },
    { relay4xx: true },
  );
}

// ---------- cache ----------

/** Workers Cache API around a fetcher. Errors throw before `put`, and `undefined` ("nothing there yet") is not stored. */
async function cached<T>(rc: Rc, key: string, ttl: number, fn: () => Promise<T>): Promise<T> {
  const req = new Request(`https://cache.aisle.internal/v1/${encodeURIComponent(key)}`);
  const hit = await caches.default.match(req);
  if (hit) {
    const { t, v } = (await hit.json()) as { t: number; v: T };
    rc.oldest = Math.min(rc.oldest, t);
    return v;
  }
  rc.miss = true;
  const v = await fn();
  if (v !== undefined) {
    const body = JSON.stringify({ t: Date.now(), v });
    rc.ctx.waitUntil(caches.default.put(req, new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${ttl}` } })));
  }
  return v;
}

// ---------- data ----------

/**
 * Every tokenized stock CoinGecko lists, 250 a page, biggest market cap first.
 * There were 4 pages (856 stocks) on 2026-12-13, so those are fetched together; more are followed one by one.
 */
async function markets(rc: Rc): Promise<MarketRow[]> {
  const page = (n: number) =>
    cached(rc, `markets:${n}`, 5 * MIN, async () => ((await cg(rc, `/rwas/markets?asset_type=stock&per_page=250&page=${n}`)) as any[]).map(toMarketRow));
  const head = await Promise.allSettled([1, 2, 3, 4].map(page));
  const out: MarketRow[] = [];
  for (let n = 1; n <= 8; n++) {
    const r = head[n - 1] ?? (await Promise.allSettled([page(n)]))[0]!;
    if (r.status === 'rejected') {
      // ponytail: a rate limit on a later page costs only the small-cap tail; the first page must load.
      if (n === 1) throw r.reason;
      break;
    }
    out.push(...r.value);
    if (r.value.length < 250) break;
  }
  return out;
}

/** Solana tokens of every stock issuer, each issuer cached 6 h on its own so one failure does not lose the rest. */
async function solTokens(rc: Rc): Promise<IssuerToken[]> {
  const res = await Promise.allSettled(
    ISSUERS.map((i) => cached(rc, `issuer:${i.id}`, 360 * MIN, async () => issuerSolTokens(i.id, await cg(rc, `/rwas/issuers/${i.id}`)))),
  );
  const ok = res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (!ok.length) throw (res.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason;
  return ok;
}

async function universe(rc: Rc) {
  const [m, t] = await Promise.all([markets(rc), solTokens(rc)]);
  return { markets: m, tokens: t };
}

async function detail(rc: Rc, id: string) {
  if (!isRwaId(id)) throw bad('stock id must be letters, digits and dashes');
  const d = await cached(rc, `detail:${id}`, MIN, async () => {
    const r = await cg(rc, `/rwas/${id}?tokens=true&tokenized_market_data=true&sparkline=true`);
    if (r.asset_type !== 'stock') throw new HttpError(404, 'not_found', `${id} is not a stock`);
    const m = r.tokenized_market_data ?? {};
    return {
      ...toMarketRow(r),
      high24h: num(m.high_24h),
      low24h: num(m.low_24h),
      sparkline7d: ((m.sparkline_in_7d?.price ?? []) as unknown[]).map(Number).filter(Number.isFinite),
      tokens: detailSolTokens(r),
    };
  });
  const token = pickToken(d.tokens);
  if (!token) throw new HttpError(404, 'no_solana_token', `${d.name} has no token on Solana`);
  return { d, token };
}

const poolOf = (rc: Rc, mint: string): Promise<Pool | null> =>
  cached(rc, `pool:${mint}`, MIN, async () => pickPool((await onchain(rc, `/networks/solana/tokens/${mint}/pools`)).data, mint));

/**
 * The pool behind chart and trades; unlike the detail view these cannot do without one.
 * Kept 5 min so that polling a chart does not spend a CoinGecko call on every request.
 */
const requirePool = (rc: Rc, id: string) =>
  cached(rc, `route:${id}`, 5 * MIN, async () => {
    const { token } = await detail(rc, id);
    const pool = await poolOf(rc, token.mint);
    if (!pool) throw new HttpError(404, 'no_pool', `no Solana pool found for ${token.symbol}`);
    return { mint: token.mint, pool: pool.address };
  });

// ---------- handlers ----------

async function stockList(rc: Rc, url: URL) {
  const q = url.searchParams.get('q') ?? undefined;
  if (q !== undefined && q.length > 50) throw bad('q must be 50 characters or fewer');
  const u = await universe(rc);
  return buildStocks(u.markets, u.tokens, q);
}

async function stockDetail(rc: Rc, id: string) {
  const { d, token } = await detail(rc, id);
  // A pool lookup that fails must not take the whole card down; nothing is cached for it, so the next call retries.
  const pool = await poolOf(rc, token.mint).catch(() => null);
  const { tokens, ...row } = d;
  return {
    ...row,
    mint: token.mint,
    tokenSymbol: token.symbol,
    issuer: token.issuer,
    tokens: tokens.map(({ symbol, name, mint, issuer }) => ({ symbol, name, mint, issuer })),
    pool,
    gapPct: gapPct(pool?.priceUsd, d.price),
  };
}

const RANGES: Record<string, [string, number, number]> = { '1d': ['minute', 15, 96], '7d': ['hour', 1, 168], '30d': ['hour', 4, 180] };

async function stockChart(rc: Rc, id: string, url: URL) {
  const range = url.searchParams.get('range') ?? '7d';
  const spec = RANGES[range];
  if (!spec) throw bad('range must be 1d, 7d or 30d');
  const { mint, pool } = await requirePool(rc, id);
  const [frame, aggregate, limit] = spec;
  return cached(rc, `chart:${pool}:${range}`, 5 * MIN, async () => {
    const r = await onchain(rc, `/networks/solana/pools/${pool}/ohlcv/${frame}?aggregate=${aggregate}&limit=${limit}&token=${mint}`);
    const rows: number[][] = r?.data?.attributes?.ohlcv_list ?? [];
    return { points: rows.map(([t, , , , c]) => ({ t, c })).reverse() };
  });
}

async function stockTrades(rc: Rc, id: string) {
  const { mint, pool } = await requirePool(rc, id);
  return cached(rc, `trades:${pool}`, 20, async () => {
    const r = await onchain(rc, `/networks/solana/pools/${pool}/trades`);
    return ((r?.data ?? []) as any[]).slice(0, 20).map(({ attributes: a }) => {
      const buy = a.to_token_address === mint;
      return {
        t: Math.floor(Date.parse(a.block_timestamp) / 1000),
        side: buy ? 'buy' : 'sell',
        usd: num(a.volume_in_usd),
        priceUsd: num(buy ? a.price_to_in_usd : a.price_from_in_usd),
        tx: a.tx_hash,
      };
    });
  });
}

/** Brand match limited to stocks that have a Solana mint. If the list cannot be loaded the match is returned unfiltered. */
async function match(rc: Rc, input: Parameters<typeof matchBrand>[0]) {
  const ids = await universe(rc)
    .then((u) => new Set(buildStocks(u.markets, u.tokens).map((s) => s.id)))
    .catch(() => null);
  return matchBrand(input, ids ? (id) => ids.has(id) : undefined);
}

async function scan(rc: Rc, barcode: string) {
  if (!isBarcode(barcode)) throw bad('barcode must be 8 to 14 digits');
  const found = await cached(rc, `barcode:${barcode}`, 24 * 60 * MIN, async () => {
    const r = await up(
      'Open Food Facts',
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,brands,brand_owner,image_front_small_url`,
      { headers: { accept: 'application/json', 'user-agent': UA } },
      { null404: true },
    );
    const p = r?.product;
    if (!p || r.status === 0) return undefined; // unknown today, may be added tomorrow: do not cache
    return { name: p.product_name || null, brands: p.brands || null, owner: p.brand_owner || null, image: p.image_front_small_url || null };
  });
  const product = found ?? null;
  return { barcode, product, match: product ? await match(rc, product) : null };
}

const TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];

async function wallet(rc: Rc, address: string) {
  if (!isSolAddress(address)) throw bad('address must be a base58 Solana address (32 to 44 characters)');
  const rpc = rc.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  // The public RPC answers 403 to anything carrying the CF-Worker header, which every deployed Worker sends.
  const rpcLabel = rc.env.SOLANA_RPC_URL ? 'Solana RPC' : 'Public Solana RPC (it blocks Cloudflare Workers, set SOLANA_RPC_URL)';
  const balances = await cached(rc, `wallet:${address}`, 20, async () => {
    const replies = await Promise.all(
      TOKEN_PROGRAMS.map((programId) =>
        up(rpcLabel, rpc, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'user-agent': UA },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner', params: [address, { programId }, { encoding: 'jsonParsed' }] }),
        }),
      ),
    );
    const byMint: Record<string, number> = {};
    for (const r of replies) {
      if (r.error) {
        if (r.error.code === -32602) throw bad('address is not a valid Solana public key');
        throw new HttpError(502, 'upstream_error', `Solana RPC: ${r.error.message ?? 'error'}`);
      }
      for (const acc of r.result?.value ?? []) {
        const info = acc.account?.data?.parsed?.info;
        const amount = num(info?.tokenAmount?.uiAmountString) ?? 0;
        if (info?.mint && amount > 0) byMint[info.mint] = (byMint[info.mint] ?? 0) + amount;
      }
    }
    return byMint;
  });
  const u = await universe(rc);
  const rows = new Map(u.markets.map((m) => [m.id, m]));
  const holdings = [];
  for (const [id, tokens] of groupTokens(u.markets, u.tokens)) {
    const m = rows.get(id)!;
    for (const t of tokens) {
      const amount = balances[t.mint];
      if (!amount) continue;
      holdings.push({ id, symbol: m.symbol, name: m.name, image: m.image, mint: t.mint, amount, price: m.price, valueUsd: m.price === null ? null : amount * m.price, change24h: m.change24h });
    }
  }
  holdings.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  return { totalUsd: holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0), holdings };
}

async function fiat(rc: Rc, url: URL) {
  const vs = [...new Set((url.searchParams.get('vs') ?? '').toLowerCase().split(',').filter(Boolean))].sort();
  if (!vs.length || vs.length > 30 || !vs.every((c) => /^[a-z]{2,6}$/.test(c))) throw bad('vs must be 1 to 30 currency codes, comma separated, for example inr,eur');
  return cached(rc, `fiat:${vs.join(',')}`, 5 * MIN, async () => {
    const r = await cg(rc, `/simple/price?ids=usd-coin&vs_currencies=${vs.join(',')}`);
    return { rates: (r?.['usd-coin'] ?? {}) as Record<string, number> };
  });
}

async function quote(rc: Rc, url: URL) {
  const p = url.searchParams;
  const inputMint = p.get('inputMint') ?? '';
  const outputMint = p.get('outputMint') ?? '';
  const amount = p.get('amount') ?? '';
  const slippageBps = p.get('slippageBps') ?? '50';
  if (!isSolAddress(inputMint) || !isSolAddress(outputMint)) throw bad('inputMint and outputMint must be Solana mint addresses');
  if (inputMint === outputMint) throw bad('inputMint and outputMint must differ');
  if (!/^[1-9]\d{0,19}$/.test(amount)) throw bad('amount must be a positive integer in the smallest unit of the input token');
  if (!/^\d{1,4}$/.test(slippageBps) || Number(slippageBps) > 5000) throw bad('slippageBps must be an integer from 0 to 5000');
  rc.miss = true;
  return jupiter(rc, `/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}&slippageBps=${slippageBps}`);
}

async function swap(rc: Rc, req: Request) {
  const text = await req.text();
  if (text.length > 100_000) throw new HttpError(413, 'too_large', 'request body is too large');
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    throw bad('body must be JSON');
  }
  const { quoteResponse, userPublicKey } = body ?? {};
  if (!quoteResponse || typeof quoteResponse !== 'object' || Array.isArray(quoteResponse)) throw bad('quoteResponse must be the object returned by /v1/quote');
  if (typeof userPublicKey !== 'string' || !isSolAddress(userPublicKey)) throw bad('userPublicKey must be a Solana address');
  rc.miss = true;
  const r = await jupiter(rc, '/swap', {
    method: 'POST',
    body: JSON.stringify({ quoteResponse, userPublicKey, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true }),
  });
  if (typeof r?.swapTransaction !== 'string') throw new HttpError(502, 'upstream_error', 'Jupiter did not return a transaction');
  return { swapTransaction: r.swapTransaction, lastValidBlockHeight: r.lastValidBlockHeight ?? null };
}

// ---------- router ----------

async function route(rc: Rc, req: Request, url: URL): Promise<[data: unknown, source: string]> {
  let seg: string[];
  try {
    seg = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    throw bad('path is not valid');
  }
  const [v, res, a, b] = seg;
  const get = req.method === 'GET';
  if (v === 'v1' && res === 'swap' && seg.length === 2) {
    if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'use POST');
    return [await swap(rc, req), 'Jupiter'];
  }
  if (!get) throw new HttpError(405, 'method_not_allowed', 'use GET');
  if (v === 'v1') {
    if (res === 'stocks' && seg.length === 2) return [await stockList(rc, url), CG];
    if (res === 'stocks' && seg.length === 3) return [await stockDetail(rc, a!), CG];
    if (res === 'stocks' && seg.length === 4 && b === 'chart') return [await stockChart(rc, a!, url), CG];
    if (res === 'stocks' && seg.length === 4 && b === 'trades') return [await stockTrades(rc, a!), CG];
    if (res === 'scan' && seg.length === 3) return [await scan(rc, a!), 'Open Food Facts'];
    if (res === 'match' && seg.length === 2) {
      const q = url.searchParams.get('q')?.trim() ?? '';
      if (!q || q.length > 100) throw bad('q must be 1 to 100 characters');
      return [{ match: await match(rc, { brands: q }) }, CG];
    }
    if (res === 'wallet' && seg.length === 3) return [await wallet(rc, a!), CG];
    if (res === 'fiat' && seg.length === 2) return [await fiat(rc, url), CG];
    if (res === 'quote' && seg.length === 2) return [await quote(rc, url), 'Jupiter'];
  }
  throw new HttpError(404, 'not_found', 'no such endpoint');
}

export default {
  async fetch(req: Request, env: AppEnv, ctx: ExecutionContext): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true, keyed: Boolean(env.COINGECKO_API_KEY || env.COINGECKO_DEMO_API_KEY) });
    const rc: Rc = { env, ctx, miss: false, oldest: Date.now() };
    try {
      const [data, source] = await route(rc, req, url);
      return json({ data, source, fetchedAt: new Date(rc.oldest).toISOString(), cached: !rc.miss });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: { code: e.code, message: e.message } }, e.status);
      console.error(e);
      return json({ error: { code: 'internal', message: 'unexpected error' } }, 500);
    }
  },
};
