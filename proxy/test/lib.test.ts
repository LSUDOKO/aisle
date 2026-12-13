import { describe, expect, it } from 'vitest';
import { HttpError, freshness, staleOk, buildHoldings, buildStocks, cgAvgBuy, cgBalances, detailSolTokens, gapPct, groupTokens, inflight, isBarcode, isRwaId, isSolAddress, issuerSolTokens, movers, pickPool, pickToken, poolHealth, toMarketRow, type Pool, type Stock } from '../src/lib';

const NVDAX = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh';
const NVDAON = 'gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo';

// Trimmed copies of real CoinGecko responses.
const marketsFixture = [
  { id: 'coca-cola', symbol: 'ko', name: 'Coca-Cola', asset_type: 'stock', image: 'https://img/ko.png', tokenized_market_data: { current_price: 70.1, market_cap: 5_000_000, total_volume: 90_000, price_change_percentage_24h: -0.4 } },
  { id: 'nvidia', symbol: 'nvda', name: 'Nvidia', asset_type: 'stock', image: 'https://img/nvda.png', tokenized_market_data: { current_price: 127.97, market_cap: 432_610_597, total_volume: 44_535_757, high_24h: 129.18, low_24h: 127.33, price_change_percentage_24h: 0.23171 } },
  { id: 'alphabet-class-c', symbol: 'goog', name: 'Alphabet Class C', asset_type: 'stock', image: 'https://img/goog.png', tokenized_market_data: { current_price: 300, market_cap: 40_069, total_volume: 10, price_change_percentage_24h: 1 } },
  { id: 'tencent', symbol: '700', name: 'Tencent', asset_type: 'stock', image: null, tokenized_market_data: { current_price: 60, market_cap: 9_999_999_999, total_volume: 1, price_change_percentage_24h: 0 } },
  { id: 'broken', symbol: 'brk', name: 'No market data', asset_type: 'stock', image: 'x' },
];
const xstocks = {
  id: 'xstocks-ecosystem', name: 'xStocks',
  tokens: [
    { id: 'nvidia-xstock', symbol: 'nvdax', name: 'NVIDIA xStock', platforms: { ethereum: '0xc845', solana: NVDAX } },
    { id: 'coca-cola-xstock', symbol: 'kox', name: 'Coca-Cola xStock', platforms: { solana: 'XsaBXg8dU5cPM6ehmVctMkVqoiRG2ZjMo1cyBJ3AykQ' } },
    { id: 'wrapped-nvidia-xstock', symbol: 'wnvdax', name: 'Wrapped NVIDIA xStock', platforms: { ethereum: '0x93e6' } },
    { id: '3m-xstock', symbol: 'mmmx', name: '3M xStock', platforms: { solana: 'XsTEo8W2L8JprN57bmJgatDT84z57ReJYizr5f32BfP' } },
  ],
};
const ondo = {
  id: 'ondo-tokenized-assets', name: 'Ondo Finance',
  tokens: [
    { id: 'nvidia-ondo', symbol: 'nvdaon', name: 'NVIDIA (Ondo Tokenized Stock)', platforms: { solana: NVDAON } },
    { id: 'alphabet-c-ondo', symbol: 'googon', name: 'Alphabet Class C (Ondo)', platforms: { solana: 'jcA9zXHWuTuDFDDDDYJTNhersed1B5etkuB6X9Eondo' } },
  ],
};
const rows = marketsFixture.map(toMarketRow);
const tokens = [...issuerSolTokens('ondo-tokenized-assets', ondo), ...issuerSolTokens('xstocks-ecosystem', xstocks)];

describe('validation', () => {
  it('accepts barcodes of 8 to 14 digits only', () => {
    for (const ok of ['12345678', '5449000000996', '12345678901234']) expect(isBarcode(ok), ok).toBe(true);
    for (const no of ['', '1234567', '123456789012345', '54490000 0996', '544900000099x', '-5449000000996', '5449000000996\n']) expect(isBarcode(no), no).toBe(false);
  });

  it('accepts base58 addresses of 32 to 44 characters only', () => {
    for (const ok of [NVDAX, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', '11111111111111111111111111111111']) expect(isSolAddress(ok), ok).toBe(true);
    const zero = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt10';
    for (const no of ['', 'abc', NVDAX + 'XX', zero, zero.replace(/0$/, 'O'), zero.replace(/0$/, 'I'), zero.replace(/0$/, 'l'), '0x02fca66c1d1afb4e2a7884261eb00f63598a7436', `${NVDAX}/..`]) expect(isSolAddress(no), no).toBe(false);
  });

  it('accepts CoinGecko style ids only', () => {
    for (const ok of ['nvidia', 'mcdonald-s', 'digitalOcean-holdings', 's-p-global']) expect(isRwaId(ok), ok).toBe(true);
    for (const no of ['', '-x', 'a/b', 'a?b=c', 'a b', '../etc', 'x'.repeat(81)]) expect(isRwaId(no), no).toBe(false);
  });
});

describe('stock list normaliser', () => {
  it('flattens a markets row and survives missing market data', () => {
    expect(rows[1]).toEqual({ id: 'nvidia', symbol: 'NVDA', name: 'Nvidia', image: 'https://img/nvda.png', price: 127.97, change24h: 0.23171, marketCap: 432_610_597, volume24h: 44_535_757 });
    expect(rows[4]).toMatchObject({ id: 'broken', price: null, marketCap: null });
  });

  it('reads the image object of the detail endpoint', () => {
    expect(toMarketRow({ id: 'a', symbol: 'a', name: 'A', image: { thumb: 't', small: 's', large: 'l' } }).image).toBe('l');
  });

  it('keeps only Solana tokens of an issuer and strips its ticker suffix', () => {
    expect(issuerSolTokens('xstocks-ecosystem', xstocks).map((t) => [t.base, t.symbol])).toEqual([['nvda', 'NVDAx'], ['ko', 'KOx'], ['mmm', 'MMMx']]);
    expect(issuerSolTokens('ondo-tokenized-assets', ondo)[0]).toMatchObject({ base: 'nvda', symbol: 'NVDAon', mint: NVDAON, issuer: 'Ondo Finance' });
    expect(issuerSolTokens('xstocks-ecosystem', {})).toEqual([]);
  });

  it('lists only stocks with a Solana mint, biggest market cap first, xStocks preferred', () => {
    const list = buildStocks(rows, tokens);
    expect(list.map((s) => s.id)).toEqual(['nvidia', 'coca-cola', 'alphabet-class-c']);
    expect(list[0]).toEqual({ ...rows[1], mint: NVDAX, tokenSymbol: 'NVDAx', issuer: 'xStocks' });
    expect(list[2]).toMatchObject({ mint: 'jcA9zXHWuTuDFDDDDYJTNhersed1B5etkuB6X9Eondo', tokenSymbol: 'GOOGon', issuer: 'Ondo Finance' });
  });

  it('filters by name or symbol, case-insensitive', () => {
    expect(buildStocks(rows, tokens, 'NVD').map((s) => s.id)).toEqual(['nvidia']);
    expect(buildStocks(rows, tokens, ' cola ').map((s) => s.id)).toEqual(['coca-cola']);
    expect(buildStocks(rows, tokens, 'zzz')).toEqual([]);
  });

  it('groups every Solana mint of a stock for the wallet join', () => {
    expect(groupTokens(rows, tokens).get('nvidia')?.map((t) => t.mint).sort()).toEqual([NVDAX, NVDAON].sort());
    expect(groupTokens(rows, tokens).has('tencent')).toBe(false);
  });

  it('reads Solana tokens from the detail endpoint, preferred issuer first', () => {
    const detail = {
      tokens: [
        { symbol: 'nvdab', name: 'bStocks', platforms: { 'binance-smart-chain': '0x02' }, issuer_details: { id: 'bstocks-ecosystem', name: 'BTech' } },
        { symbol: 'nvda', name: 'Nvidia (Backpack Securities)', platforms: { solana: 'NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv' }, issuer_details: { id: 'backpack-securities-ecosystem', name: 'Backpack Securities' } },
        { symbol: 'nvdaon', name: 'NVIDIA (Ondo Tokenized Stock)', platforms: { solana: NVDAON }, issuer_details: { id: 'ondo-tokenized-assets', name: 'Ondo Finance' } },
        { symbol: 'nvdax', name: 'NVIDIA xStock', platforms: { solana: NVDAX }, issuer_details: { id: 'xstocks-ecosystem', name: 'xStocks' } },
      ],
    };
    const sol = detailSolTokens(detail);
    expect(sol.map((t) => t.symbol)).toEqual(['NVDAx', 'NVDAon', 'NVDA']);
    expect(pickToken(sol)?.mint).toBe(NVDAX);
    expect(pickToken(sol.slice(1))?.mint).toBe(NVDAON);
    expect(pickToken(sol.slice(2))?.issuer).toBe('Backpack Securities');
    expect(pickToken([])).toBeNull();
  });
});

describe('pool and gap', () => {
  const pool = (address: string, reserve: string, base: string, quote: string) => ({
    attributes: {
      address, name: 'NVDAx / USDC', reserve_in_usd: reserve, base_token_price_usd: '128.5', quote_token_price_usd: '1.0', pool_created_at: '2026-05-01T00:00:33Z',
      volume_usd: { h24: '502414.55' }, transactions: { h24: { buys: 3713, sells: 3246 } },
    },
    relationships: { base_token: { data: { id: `solana_${base}` } }, quote_token: { data: { id: `solana_${quote}` } }, dex: { data: { id: 'raydium-clmm' } } },
  });
  const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

  it('picks the deepest pool by reserve_in_usd', () => {
    const p = pickPool([pool('small', '480404.89', NVDAX, USDC), pool('deep', '2373297.86', NVDAX, USDC), pool('none', null as never, NVDAX, USDC)], NVDAX);
    expect(p).toEqual({ address: 'deep', dex: 'raydium-clmm', name: 'NVDAx / USDC', liquidityUsd: 2373297.86, volume24hUsd: 502414.55, priceUsd: 128.5, buys24h: 3713, sells24h: 3246, createdAt: '2026-05-01T00:00:33Z' });
  });

  it('reads the price from the quote side when the token is the quote token', () => {
    expect(pickPool([pool('p', '10', USDC, NVDAX)], NVDAX)?.priceUsd).toBe(1);
  });

  it('returns null when there are no pools, or none with a reserve', () => {
    expect(pickPool([], NVDAX)).toBeNull();
    expect(pickPool([pool('orderbook', null as never, NVDAX, USDC), pool('empty', '0', NVDAX, USDC)], NVDAX)).toBeNull();
    expect(pickPool(undefined as never, NVDAX)).toBeNull();
  });

  it('computes the gap between the pool price and the aggregate price', () => {
    expect(gapPct(101, 100)).toBe(1);
    expect(gapPct(99.5, 100)).toBe(-0.5);
    expect(gapPct(128.5163276688, 127.92583217173166)).toBeCloseTo(0.4616, 4);
    expect(gapPct(100, 100)).toBe(0);
  });

  it('is null when either side is missing or the price is zero', () => {
    expect(gapPct(null, 100)).toBeNull();
    expect(gapPct(100, null)).toBeNull();
    expect(gapPct(undefined, undefined)).toBeNull();
    expect(gapPct(100, 0)).toBeNull();
    expect(gapPct(NaN, 100)).toBeNull();
  });
});

describe('stale pool rule', () => {
  const healthy: Pool = { address: 'p', dex: 'raydium-clmm', name: 'NVDAx / USDC', liquidityUsd: 2_363_767, volume24hUsd: 494_403, priceUsd: 128.36, buys24h: 1, sells24h: 1, createdAt: null };

  it('gives the gap for a pool that trades', () => {
    expect(poolHealth(healthy, 128.04)).toEqual({ gapPct: 0.2499, poolStale: false });
  });

  it('is stale under $500 of 24 h volume', () => {
    expect(poolHealth({ ...healthy, volume24hUsd: 499.99 }, 128.04)).toEqual({ gapPct: null, poolStale: true });
    expect(poolHealth({ ...healthy, volume24hUsd: 500 }, 128.04).poolStale).toBe(false);
    expect(poolHealth({ ...healthy, volume24hUsd: null }, 128.04).poolStale).toBe(true);
  });

  it('is stale under $5000 of liquidity', () => {
    expect(poolHealth({ ...healthy, liquidityUsd: 4999 }, 128.04)).toEqual({ gapPct: null, poolStale: true });
    expect(poolHealth({ ...healthy, liquidityUsd: 5000 }, 128.04).poolStale).toBe(false);
    expect(poolHealth({ ...healthy, liquidityUsd: null }, 128.04).poolStale).toBe(true);
  });

  it('is stale when the price is more than 25 % away, in either direction', () => {
    // NVDAon on 2026-12-13: $6.9k pool, no trades that day, 226 against 128.
    expect(poolHealth({ ...healthy, priceUsd: 226.5 }, 128.04)).toEqual({ gapPct: null, poolStale: true });
    expect(poolHealth({ ...healthy, priceUsd: 90 }, 128.04).poolStale).toBe(true);
    expect(poolHealth({ ...healthy, priceUsd: 125 }, 100)).toEqual({ gapPct: 25, poolStale: false });
    expect(poolHealth({ ...healthy, priceUsd: 75 }, 100)).toEqual({ gapPct: -25, poolStale: false });
  });

  it('is not stale when there is simply nothing to compare', () => {
    expect(poolHealth(null, 128.04)).toEqual({ gapPct: null, poolStale: false });
    expect(poolHealth(healthy, null)).toEqual({ gapPct: null, poolStale: false });
  });
});

describe('movers', () => {
  const s = (id: string, change24h: number | null, volume24h: number | null): Stock => ({ id, symbol: id.toUpperCase(), name: id, image: null, price: 1, change24h, marketCap: 1, volume24h, mint: `mint-${id}`, tokenSymbol: `${id}x`, issuer: 'xStocks' });
  const list = [s('a', 5, 20_000), s('b', -3, 900_000), s('c', 80, 9_999), s('d', 1, 50_000), s('e', -9, 10_001), s('f', 0, 70_000), s('g', null, 2_000_000), s('h', -99, 10_000), s('i', 2, 30_000), s('j', 3, 30_000), s('k', 4, 30_000), s('l', 6, 30_000)];

  it('ranks gainers, losers and most traded, five each', () => {
    const m = movers(list);
    expect(m.gainers.map((x) => x.id)).toEqual(['l', 'a', 'k', 'j', 'i']);
    expect(m.losers.map((x) => x.id)).toEqual(['e', 'b']);
    expect(m.active.map((x) => x.id)).toEqual(['g', 'b', 'f', 'd', 'i']);
  });

  it('leaves out anything with $10k or less of volume, however far it moved', () => {
    const ids = Object.values(movers(list, 50)).flat().map((x) => x.id);
    expect(ids).not.toContain('c');
    expect(ids).not.toContain('h');
  });

  it('keeps flat and unknown changes out of gainers and losers', () => {
    const m = movers(list, 50);
    for (const id of ['f', 'g']) expect([...m.gainers, ...m.losers].map((x) => x.id)).not.toContain(id);
    expect(movers([])).toEqual({ gainers: [], losers: [], active: [] });
  });
});

describe('wallet holdings', () => {
  // Trimmed from a real /onchain/wallets/{address}/balances answer.
  const balancesResp = {
    data: { attributes: { total_holdings: 4, balances: [
      { network: 'solana', address: NVDAX, token_type: 'spl', symbol: 'NVDAx', decimals: 8, balance_raw: '200000000', balance: '2.0', price_usd: '128.36', value_usd: '256.72' },
      { network: 'solana', address: NVDAON, token_type: 'spl', symbol: 'NVDAon', decimals: 9, balance_raw: '500000000', balance: null, price_usd: null, value_usd: null },
      { network: 'solana', address: 'pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn', token_type: 'spl', symbol: 'PUMP', decimals: 6, balance_raw: '207051884248', balance: '207051.884248', price_usd: '0.0024', value_usd: '504.5' },
      { network: 'solana', address: 'XsaBXg8dU5cPM6ehmVctMkVqoiRG2ZjMo1cyBJ3AykQ', token_type: 'spl', symbol: 'KOx', decimals: 8, balance_raw: '0', balance: '0.0', price_usd: '96.8', value_usd: '0.0' },
      { network: 'eth', address: '0xae7ab96520de3a18e5e111b5eaab095312d7fe84', token_type: 'erc20', symbol: 'stETH', decimals: 18, balance_raw: '1', balance: '1', price_usd: '1', value_usd: '1' },
    ] } },
  };
  const pnlResp = {
    data: { attributes: { token_stats: [
      { network: 'solana', address: NVDAX, symbol: 'NVDAx', unrealized_pnl_usd: '-40767.61', average_buy_price_usd: '120.0', total_buy_count: 3 },
      { network: 'solana', address: NVDAON, symbol: 'NVDAon', unrealized_pnl_usd: null, average_buy_price_usd: '0.0', total_buy_count: 0 },
    ] } },
  };

  it('reads CoinGecko balances, falling back to balance_raw and dropping zero and non-Solana rows', () => {
    expect(cgBalances(balancesResp)).toEqual([
      { mint: NVDAX, amount: 2, valueUsd: 256.72, tokenPriceUsd: 128.36 },
      { mint: NVDAON, amount: 0.5, valueUsd: null, tokenPriceUsd: null },
      { mint: 'pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn', amount: 207051.884248, valueUsd: 504.5, tokenPriceUsd: 0.0024 },
    ]);
    expect(cgBalances({})).toEqual([]);
  });

  it('reads average buy prices only for tokens that were bought', () => {
    expect(cgAvgBuy(pnlResp)).toEqual({ [NVDAX]: 120 });
    expect(cgAvgBuy(null)).toEqual({});
  });

  it('joins on every Solana mint: one row per mint with its issuer, cost and PnL where known', () => {
    const w = buildHoldings(rows, tokens, cgBalances(balancesResp), cgAvgBuy(pnlResp));
    expect(w.holdings).toEqual([
      { id: 'nvidia', symbol: 'NVDA', name: 'Nvidia', image: 'https://img/nvda.png', mint: NVDAX, tokenSymbol: 'NVDAx', issuer: 'xStocks', amount: 2, price: 127.97, tokenPriceUsd: 128.36, valueUsd: 256.72, change24h: 0.23171, costUsd: 240, pnlUsd: expect.closeTo(16.72, 6), pnlPct: 6.9667 },
      { id: 'nvidia', symbol: 'NVDA', name: 'Nvidia', image: 'https://img/nvda.png', mint: NVDAON, tokenSymbol: 'NVDAon', issuer: 'Ondo Finance', amount: 0.5, price: 127.97, tokenPriceUsd: null, valueUsd: 63.985, change24h: 0.23171, costUsd: null, pnlUsd: null, pnlPct: null },
    ]);
    expect(w.totalUsd).toBeCloseTo(320.705, 6);
    expect(w.pnlUsd).toBeCloseTo(16.72, 6);
  });

  it('has no PnL without cost data, as on the RPC path', () => {
    const w = buildHoldings(rows, tokens, [{ mint: NVDAX, amount: 2, valueUsd: null, tokenPriceUsd: null }], null);
    expect(w).toMatchObject({ totalUsd: 255.94, pnlUsd: null, holdings: [{ mint: NVDAX, valueUsd: 255.94, costUsd: null, pnlUsd: null, pnlPct: null }] });
    expect(buildHoldings(rows, tokens, [])).toEqual({ totalUsd: 0, pnlUsd: null, holdings: [] });
  });
});

describe('in-flight dedupe', () => {
  it('runs one call for callers that arrive together, then forgets it', async () => {
    const pending = new Map<string, Promise<unknown>>();
    let calls = 0;
    let release!: (v: string) => void;
    const fn = () => { calls++; return new Promise<string>((r) => (release = r)); };
    const a = inflight(pending, 'detail:nvidia', fn);
    const b = inflight(pending, 'detail:nvidia', fn);
    const other = inflight(pending, 'detail:tesla', async () => 'tesla');
    expect([a.owner, b.owner, other.owner]).toEqual([true, false, true]);
    release('nvidia');
    expect(await Promise.all([a.promise, b.promise, other.promise])).toEqual(['nvidia', 'nvidia', 'tesla']);
    expect(calls).toBe(1);
    expect(pending.size).toBe(0);
    expect(inflight(pending, 'detail:nvidia', async () => 'again').owner).toBe(true);
  });

  it('hands a failure to every waiter and clears the entry so the next call retries', async () => {
    const pending = new Map<string, Promise<unknown>>();
    const fail = async () => { throw new Error('upstream down'); };
    const a = inflight(pending, 'k', fail);
    const b = inflight(pending, 'k', fail);
    await expect(a.promise).rejects.toThrow('upstream down');
    await expect(b.promise).rejects.toThrow('upstream down');
    expect(pending.size).toBe(0);
  });
});

describe('serve-stale rule', () => {
  const now = 1_800_000_000_000;
  const ago = (seconds: number) => now - seconds * 1000;

  it('is fresh inside the TTL, stale up to an hour old, then worthless', () => {
    expect(freshness(ago(0), 300, now)).toBe('fresh');
    expect(freshness(ago(299), 300, now)).toBe('fresh');
    expect(freshness(ago(300), 300, now)).toBe('stale');
    expect(freshness(ago(3599), 300, now)).toBe('stale');
    expect(freshness(ago(3600), 300, now)).toBe('expired');
    expect(freshness(ago(86_400), 20, now)).toBe('expired');
  });

  it('has no stale window for data cached longer than an hour', () => {
    expect(freshness(ago(3600), 21_600, now)).toBe('fresh');
    expect(freshness(ago(21_600), 21_600, now)).toBe('expired');
  });

  it('covers upstream trouble only, never a real 4xx answer', () => {
    expect(staleOk(new HttpError(502, 'upstream_rate_limited', 'CoinGecko rate limit reached'))).toBe(true);
    expect(staleOk(new HttpError(502, 'upstream_unreachable', 'timeout'))).toBe(true);
    expect(staleOk(new HttpError(404, 'not_found', 'gone'))).toBe(false);
    expect(staleOk(new HttpError(400, 'bad_request', 'bad'))).toBe(false);
    expect(staleOk(new Error('bug'))).toBe(false);
  });
});
