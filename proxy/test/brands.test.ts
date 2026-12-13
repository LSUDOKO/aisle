import { describe, expect, it } from 'vitest';
import { BRANDS, KEYWORD_COUNT, matchBrand, normalise } from '../src/brands';

describe('normalise', () => {
  it('lowercases, strips accents and punctuation', () => {
    expect(normalise('Coca-Cola®')).toBe('coca cola');
    expect(normalise('  Nestlé  Café ')).toBe('nestle cafe');
    expect(normalise("McDonald's")).toBe('mcdonalds');
    expect(normalise('Head & Shoulders')).toBe('head shoulders');
    expect(normalise(null)).toBe('');
  });
});

describe('brand map', () => {
  it('has at least 150 keywords, each pointing at one company', () => {
    expect(KEYWORD_COUNT).toBeGreaterThanOrEqual(150);
    const owner = new Map<string, string>();
    for (const [id, [company, words]] of Object.entries(BRANDS)) {
      expect(company).not.toBe('');
      for (const w of words) {
        const k = normalise(w);
        expect(k, `${w} normalises to nothing`).not.toBe('');
        expect(owner.get(k) ?? id, `"${w}" is listed under two companies`).toBe(id);
        owner.set(k, id);
      }
    }
  });
});

describe('matchBrand', () => {
  it('matches the real Open Food Facts answer for a Coke can', () => {
    expect(matchBrand({ brands: 'COCA-COLA SERVICES SA/NV', owner: null, name: 'Coca-Cola Original' })).toEqual({
      stockId: 'coca-cola',
      company: 'Coca-Cola',
      brand: 'coca-cola',
      confidence: 'high',
    });
  });

  it('is high from brands or owner, medium from the product name only', () => {
    expect(matchBrand({ brands: 'Lay\'s' })?.stockId).toBe('pepsico');
    expect(matchBrand({ brands: 'Unknown', owner: 'Procter & Gamble' })).toMatchObject({ stockId: 'procter-gamble', confidence: 'high' });
    expect(matchBrand({ brands: 'Shop own label', name: 'Doritos Nacho Cheese 150g' })).toMatchObject({ stockId: 'pepsico', brand: 'doritos', confidence: 'medium' });
  });

  it('prefers the brand field over a longer keyword in the name', () => {
    expect(matchBrand({ brands: 'Pepsi', name: 'Mountain Dew style lemonade' })).toMatchObject({ brand: 'pepsi', confidence: 'high' });
  });

  it('lets the longest keyword win', () => {
    expect(matchBrand({ brands: 'Pepsi Max' })?.brand).toBe('pepsi max');
    expect(matchBrand({ brands: 'Apple Watch' })?.brand).toBe('apple watch');
    expect(matchBrand({ brands: 'Kirkland Signature' })).toMatchObject({ stockId: 'costco', brand: 'kirkland signature' });
  });

  it('only matches whole words', () => {
    expect(matchBrand({ brands: 'Pineapple Co' })).toBeNull();
    expect(matchBrand({ brands: 'Cokeworks' })).toBeNull();
    expect(matchBrand({ brands: 'Tidewater' })).toBeNull();
  });

  it('ignores accents and punctuation', () => {
    expect(matchBrand({ brands: 'ORAL·B' })?.stockId).toBe('procter-gamble');
    expect(matchBrand({ brands: 'Mc Donalds' })).toBeNull();
    expect(matchBrand({ brands: 'McDonald’s' })?.stockId).toBe('mcdonald-s');
    expect(matchBrand({ brands: 'head&shoulders' })?.stockId).toBe('procter-gamble');
  });

  it('does not read everyday words in a product name as brands', () => {
    expect(matchBrand({ brands: 'Farm Fresh', name: 'Apple juice 1L' })).toBeNull();
    expect(matchBrand({ brands: 'Apple', name: 'USB-C cable' })).toMatchObject({ stockId: 'apple', confidence: 'high' });
  });

  it('covers the examples from the brief', () => {
    const cases: Record<string, string> = {
      sprite: 'coca-cola', fanta: 'coca-cola', dasani: 'coca-cola', 'minute maid': 'coca-cola', schweppes: 'coca-cola',
      gatorade: 'pepsico', tropicana: 'pepsico', 'mountain dew': 'pepsico', '7up': 'pepsico', quaker: 'pepsico',
      gillette: 'procter-gamble', pampers: 'procter-gamble', pantene: 'procter-gamble', vicks: 'procter-gamble', olay: 'procter-gamble',
      iphone: 'apple', airpods: 'apple', macbook: 'apple', kindle: 'amazon', echo: 'amazon', xbox: 'microsoft', surface: 'microsoft',
      pixel: 'alphabet-class-a', nest: 'alphabet-class-a', youtube: 'alphabet-class-a', jordan: 'nike', converse: 'nike', marvel: 'disney', pixar: 'disney',
    };
    for (const [brand, id] of Object.entries(cases)) expect(matchBrand({ brands: brand })?.stockId, brand).toBe(id);
  });

  it('skips companies the caller cannot show and falls through to the next hit', () => {
    expect(matchBrand({ brands: 'Pepsi' }, () => false)).toBeNull();
    expect(matchBrand({ brands: 'Kirkland', name: 'made for Costco, tastes like Coke' }, (id) => id !== 'costco')).toMatchObject({ stockId: 'coca-cola', confidence: 'medium' });
  });

  it('returns null for nothing', () => {
    expect(matchBrand({})).toBeNull();
    expect(matchBrand({ brands: '', owner: '', name: '' })).toBeNull();
  });
});
