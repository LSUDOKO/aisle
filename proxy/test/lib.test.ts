import { describe, expect, it } from 'vitest';
import { buildStocks, detailSolTokens, gapPct, groupTokens, isBarcode, isRwaId, isSolAddress, issuerSolTokens, pickPool, pickToken, toMarketRow } from '../src/lib';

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
