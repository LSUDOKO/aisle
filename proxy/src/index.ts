import { matchBrand } from './brands';
import { address, createKeyPairSignerFromBytes } from '@solana/kit';
import { buildDevnetTrade, DEVNET_DECIMALS, DEVNET_STOCKS, devnetMint, parseTreasury, priceTrade, type DevnetQuote } from './devnet';
import {
  HttpError,
  ISSUERS,
  buildHoldings,
  buildStocks,
  cgAvgBuy,
  cgBalances,
  detailSolTokens,
  STALE_MAX_AGE_S,
  freshness,
  inflight,
  isBarcode,
  isRwaId,
  isSolAddress,
  issuerSolTokens,
  movers,
  num,
  pickPool,
  pickToken,
  poolHealth,
  staleOk,
  toMarketRow,
  type Balance,
  type IssuerToken,
  type MarketRow,
  type Pool,
} from './lib';

interface AppEnv {
  COINGECKO_API_KEY?: string;
  COINGECKO_DEMO_API_KEY?: string;
  JUPITER_API_KEY?: string;
  SOLANA_RPC_URL?: string;
  /** Devnet treasury keypair as a 64-byte JSON array. Devnet only: it holds no real value. */
  DEVNET_TREASURY_KEY?: string;
  /** The treasury's public address (a plain var), so the mint list works before the key is set. */
  DEVNET_TREASURY?: string;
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

// Calls in flight in this isolate, by cache key. Detail, chart and trades of one stock arrive together and
// all need /rwas/{id}: the first one fetches, the others wait for it.
const pending = new Map<string, Promise<unknown>>();
const GONE = Symbol('gone');

// In-memory copy in front of the Cache API (which does nothing on workers.dev). Lives as long as the isolate.
const memory = new Map<string, { t: number; v: unknown }>();
const MEMORY_MAX = 500;

function remember(key: string, entry: { t: number; v: unknown }) {
  memory.delete(key);
  memory.set(key, entry);
  if (memory.size > MEMORY_MAX) memory.delete(memory.keys().next().value!); // oldest insert goes first
}

/**
 * Memory, then Workers Cache API, then the fetcher. Errors and `undefined` ("nothing there yet") are not stored.
 * If the fetcher fails on upstream trouble and a copy under an hour old exists, that copy is served instead.
 * `dated: false` keeps slow-moving reference data (the 6 h mint map) from dragging `fetchedAt` back by hours.
 */
async function cached<T>(rc: Rc, key: string, ttl: number, fn: () => Promise<T>, dated = true): Promise<T> {
  const req = new Request(`https://cache.aisle.internal/v1/${encodeURIComponent(key)}`);
  let entry = memory.get(key) as { t: number; v: T } | undefined;
  if (!entry || freshness(entry.t, ttl, Date.now()) !== 'fresh') {
    const hit = await caches.default.match(req).catch(() => undefined);
    const stored = hit ? ((await hit.json()) as { t: number; v: T }) : undefined;
    if (stored && (!entry || stored.t > entry.t)) remember(key, (entry = stored));
  }
  const use = (e: { t: number; v: T }) => {
    if (dated) rc.oldest = Math.min(rc.oldest, e.t);
    return e.v;
  };
  if (entry && freshness(entry.t, ttl, Date.now()) === 'fresh') return use(entry);

  const call = inflight(pending, key, fn);
  let v: T;
  try {
    if (call.owner) {
      v = await call.promise;
    } else {
      // The call belongs to another request. If that one fails or its client hangs up, do the work here instead.
      const got = await Promise.race([call.promise.catch(() => GONE), new Promise<typeof GONE>((r) => setTimeout(() => r(GONE), 12_000))]);
      v = got === GONE ? await fn() : (got as T);
    }
  } catch (e) {
    if (entry && staleOk(e) && freshness(entry.t, ttl, Date.now()) === 'stale') return use(entry);
    throw e;
  }
  rc.miss = true;
  if (call.owner && v !== undefined) {
    const fresh = { t: Date.now(), v };
    remember(key, fresh);
    // Kept for at least an hour so a stale copy survives its TTL; freshness is judged from `t`, not by the cache.
    const headers = { 'content-type': 'application/json', 'cache-control': `max-age=${Math.max(ttl, STALE_MAX_AGE_S)}` };
    rc.ctx.waitUntil(caches.default.put(req, new Response(JSON.stringify(fresh), { headers })).catch(() => {}));
  }
  return v;
}

// ---------- data ----------

/**
 * Every tokenized stock CoinGecko lists, 250 a page, biggest market cap first: 4 pages (856 stocks) on
 * 2026-12-13, fetched together. Pages are used up to the first one that fails, so a rate limit costs only the
 * small-cap tail; the first page must load.
 * ponytail: fixed at 4 pages to bound cold work. Raise it when the list passes 1000 stocks.
 */
async function markets(rc: Rc): Promise<MarketRow[]> {
  const pages = await Promise.allSettled(
    [1, 2, 3, 4].map((n) =>
      cached(rc, `markets:${n}`, 5 * MIN, async () => ((await cg(rc, `/rwas/markets?asset_type=stock&per_page=250&page=${n}`)) as any[]).map(toMarketRow)),
    ),
  );
  const out: MarketRow[] = [];
  for (const [i, r] of pages.entries()) {
    if (r.status === 'rejected') {
      if (i === 0) throw r.reason;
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
    ISSUERS.map((i) => cached(rc, `issuer:${i.id}`, 360 * MIN, async () => issuerSolTokens(i.id, await cg(rc, `/rwas/issuers/${i.id}`)), false)),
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

async function stockList(rc: Rc, url?: URL) {
  const q = url?.searchParams.get('q') ?? undefined;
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
    ...poolHealth(pool, d.price),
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

/** Balances from CoinGecko's onchain wallet endpoint (paid plans). 100 a page, biggest value first, at most 500. */
async function cgWalletBalances(rc: Rc, address: string): Promise<Balance[]> {
  const page = (n: number) => cg(rc, `/onchain/wallets/${address}/balances?networks=solana&token_type=non_native&per_page=100&page=${n}`);
  const first = await page(1);
  const pages = Math.min(5, Math.ceil((num(first?.data?.attributes?.total_holdings) ?? 0) / 100));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 2)));
  return [first, ...rest].flatMap(cgBalances);
}

/** Balances from Solana RPC, SPL Token and Token-2022. Amounts are the UI amounts a wallet app shows. */
async function rpcWalletBalances(rc: Rc, address: string): Promise<Balance[]> {
  const rpc = rc.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  // The public RPC answers 403 to anything carrying the CF-Worker header, which every deployed Worker sends.
  const rpcLabel = rc.env.SOLANA_RPC_URL ? 'Solana RPC' : 'Public Solana RPC (it blocks Cloudflare Workers, set SOLANA_RPC_URL)';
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
  return Object.entries(byMint).map(([mint, amount]) => ({ mint, amount, valueUsd: null, tokenPriceUsd: null }));
}

async function wallet(rc: Rc, address: string): Promise<[data: unknown, source: string]> {
  if (!isSolAddress(address)) throw bad('address must be a base58 Solana address (32 to 44 characters)');
  const keyed = Boolean(rc.env.COINGECKO_API_KEY);
  const read = cached(rc, `wallet:${address}`, 20, async () => {
    if (keyed) {
      try {
        return { via: 'coingecko' as const, balances: await cgWalletBalances(rc, address) };
      } catch (e) {
        // Not on the plan, rate limited or down. Without an RPC of our own there is nothing to fall back to:
        // the public RPC refuses Workers, so trying it would only double the wait.
        if (!rc.env.SOLANA_RPC_URL) throw e;
      }
    }
    return { via: 'rpc' as const, balances: await rpcWalletBalances(rc, address) };
  });
  // Cost basis is a bonus (the 300 tokens the wallet bought most of; enough for anyone but a trading bot): slow or missing PnL data must never cost the user their balances. CoinGecko can take
  // far longer than 4 s the first time it sees a busy wallet, so the answer goes out without it and the call
  // finishes in the background for the next poll.
  const costs: Promise<Record<string, number> | null> = keyed
    ? cached(rc, `walletpnl:${address}`, MIN, async () => cgAvgBuy(await cg(rc, `/onchain/wallets/${address}/pnl?networks=solana&sort=total_buy_usd_desc&per_page=300`))).catch(() => null)
    : Promise.resolve(null);
  rc.ctx.waitUntil(costs);
  const inTime = Promise.race([costs, new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
  const [{ via, balances }, avgBuy, u] = await Promise.all([read, inTime, universe(rc)]);
  const data = buildHoldings(u.markets, u.tokens, balances, via === 'coingecko' ? avgBuy : null);
  return [data, via === 'coingecko' ? CG : `Solana RPC, ${CG}`];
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


// ---------- devnet trading (demo money, real transactions) ----------

async function solUsd(rc: Rc): Promise<number> {
  return cached(rc, 'solusd', MIN, async () => {
    const r = await cg(rc, '/simple/price?ids=solana&vs_currencies=usd');
    const v = num(r?.solana?.usd);
    if (!v) throw new HttpError(502, 'upstream_error', 'CoinGecko did not return the SOL price');
    return v;
  });
}

function treasuryKey(rc: Rc): Uint8Array {
  if (!rc.env.DEVNET_TREASURY_KEY) throw new HttpError(503, 'not_configured', 'devnet trading is not set up on this server');
  return parseTreasury(rc.env.DEVNET_TREASURY_KEY);
}

async function devnetInfo(rc: Rc) {
  const treasury = rc.env.DEVNET_TREASURY
    ? address(rc.env.DEVNET_TREASURY)
    : (await createKeyPairSignerFromBytes(treasuryKey(rc))).address;
  const ready = Boolean(rc.env.DEVNET_TREASURY_KEY);
  const stocks = await Promise.all(DEVNET_STOCKS.map(async (id) => ({ id, mint: await devnetMint(treasury, id) })));
  return { treasury, ready, decimals: DEVNET_DECIMALS, stocks };
}

type TradeInput = { stock?: unknown; side?: unknown; usd?: unknown; amount?: unknown };

async function devnetPrice(rc: Rc, input: TradeInput): Promise<DevnetQuote & { stock: string }> {
  const stock = String(input.stock ?? '');
  if (!DEVNET_STOCKS.includes(stock)) throw bad('stock has no devnet token; see GET /v1/devnet for the list');
  const [{ d }, sol] = await Promise.all([detail(rc, stock), solUsd(rc)]);
  if (!d.price) throw new HttpError(502, 'upstream_error', 'no price for this stock right now');
  if (input.side === 'buy') {
    const usd = Number(input.usd);
    if (!Number.isFinite(usd) || usd < 1 || usd > 1000) throw bad('usd must be from 1 to 1000');
    return { stock, ...priceTrade({ side: 'buy', usd }, d.price, sol) };
  }
  if (input.side === 'sell') {
    const amount = String(input.amount ?? '');
    if (!/^[1-9]\d{0,17}$/.test(amount)) throw bad('amount must be a positive integer in the token\'s smallest unit');
    return { stock, ...priceTrade({ side: 'sell', amountRaw: BigInt(amount) }, d.price, sol) };
  }
  throw bad('side must be buy or sell');
}

async function devnetTrade(rc: Rc, req: Request) {
  const text = await req.text();
  if (text.length > 10_000) throw new HttpError(413, 'too_large', 'request body is too large');
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    throw bad('body must be JSON');
  }
  const { owner, blockhash, lastValidBlockHeight } = body ?? {};
  if (typeof owner !== 'string' || !isSolAddress(owner)) throw bad('owner must be a Solana address');
  if (typeof blockhash !== 'string' || !isSolAddress(blockhash)) throw bad('blockhash must be a recent devnet blockhash');
  if (!/^\d{1,15}$/.test(String(lastValidBlockHeight))) throw bad('lastValidBlockHeight must be an integer');
  const secret = treasuryKey(rc);
  const quote = await devnetPrice(rc, body);
  const { transaction, mint } = await buildDevnetTrade({
    treasurySecret: secret,
    owner,
    stockId: quote.stock,
    quote,
    blockhash,
    lastValidBlockHeight: BigInt(lastValidBlockHeight),
  });
  rc.miss = true;
  return { ...quote, mint, transaction };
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
  if (v === 'v1' && res === 'devnet' && a === 'trade' && seg.length === 3) {
    if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'use POST');
    return [await devnetTrade(rc, req), CG];
  }
  if (!get) throw new HttpError(405, 'method_not_allowed', 'use GET');
  if (v === 'v1') {
    if (res === 'stocks' && seg.length === 2) return [await stockList(rc, url), CG];
    if (res === 'movers' && seg.length === 2) return [movers(await stockList(rc)), CG];
    if (res === 'stocks' && seg.length === 3) return [await stockDetail(rc, a!), CG];
    if (res === 'stocks' && seg.length === 4 && b === 'chart') return [await stockChart(rc, a!, url), CG];
    if (res === 'stocks' && seg.length === 4 && b === 'trades') return [await stockTrades(rc, a!), CG];
    if (res === 'scan' && seg.length === 3) return [await scan(rc, a!), 'Open Food Facts'];
    if (res === 'match' && seg.length === 2) {
      const q = url.searchParams.get('q')?.trim() ?? '';
      if (!q || q.length > 100) throw bad('q must be 1 to 100 characters');
      return [{ match: await match(rc, { brands: q }) }, CG];
    }
    if (res === 'wallet' && seg.length === 3) return wallet(rc, a!);
    if (res === 'fiat' && seg.length === 2) return [await fiat(rc, url), CG];
    if (res === 'devnet' && seg.length === 2) return [await devnetInfo(rc), 'Aisle devnet'];
    if (res === 'devnet' && a === 'quote' && seg.length === 3) {
      const p = url.searchParams;
      return [await devnetPrice(rc, { stock: p.get('stock'), side: p.get('side'), usd: p.get('usd'), amount: p.get('amount') }), CG];
    }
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
