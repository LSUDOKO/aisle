import { describe, expect, it } from 'vitest';
import { DEVNET_STOCKS, mintSeed, priceTrade } from '../src/devnet';

describe('devnet pricing', () => {
  it('turns dollars into shares and lamports for a buy', () => {
    const q = priceTrade({ side: 'buy', usd: 10 }, 50, 200);
    expect(q.amountRaw).toBe('200000'); // 0.2 shares at 6 decimals
    expect(q.lamports).toBe('50000000'); // 0.05 SOL
  });
  it('pays a sell at the share value, rounded down', () => {
    const q = priceTrade({ side: 'sell', amountRaw: 200000n }, 50, 200);
    expect(q.usd).toBeCloseTo(10);
    expect(q.lamports).toBe('50000000');
    expect(priceTrade({ side: 'sell', amountRaw: 1n }, 50, 3).lamports).toBe('16666');
  });
  it('a buy then a full sell never pays out more than came in', () => {
    const buy = priceTrade({ side: 'buy', usd: 7.31 }, 91.7, 143.2);
    const sell = priceTrade({ side: 'sell', amountRaw: BigInt(buy.amountRaw) }, 91.7, 143.2);
    expect(BigInt(sell.lamports) <= BigInt(buy.lamports)).toBe(true);
  });
  it('refuses missing prices', () => {
    expect(() => priceTrade({ side: 'buy', usd: 5 }, 0, 100)).toThrow();
  });
  it('every devnet stock id fits the 32-byte seed limit uniquely', () => {
    const seeds = DEVNET_STOCKS.map(mintSeed);
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(DEVNET_STOCKS).toContain('coca-cola');
  });
});
