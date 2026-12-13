import type { Stock } from '@/features/aisle/api'

export type MarketSort = 'cap' | 'gainers' | 'losers' | 'traded'

export const MARKET_SORTS: readonly { hint: string; label: string; value: MarketSort }[] = [
  { hint: 'largest companies first', label: 'Top', value: 'cap' },
  { hint: 'biggest rise in 24 hours first', label: 'Gainers', value: 'gainers' },
  { hint: 'biggest fall in 24 hours first', label: 'Losers', value: 'losers' },
  { hint: 'highest 24 hour volume first', label: 'Most traded', value: 'traded' },
]

// Highest first; a stock with no figure goes last.
const highFirst = (pick: (stock: Stock) => number | null) => (a: Stock, b: Stock) => {
  const x = pick(a) ?? Number.NEGATIVE_INFINITY
  const y = pick(b) ?? Number.NEGATIVE_INFINITY
  return x === y ? 0 : y > x ? 1 : -1
}

// The market list for a search and a sort, worked out on the stocks already loaded.
// Gainers and Losers also filter: only stocks that actually rose or fell belong there.
export function marketRows(stocks: readonly Stock[], query: string, sort: MarketSort): Stock[] {
  const needle = query.trim().toLowerCase()
  const matched = stocks.filter(
    (stock) =>
      !needle ||
      stock.name.toLowerCase().includes(needle) ||
      stock.symbol.toLowerCase().includes(needle) ||
      (stock.tokenSymbol ?? '').toLowerCase().includes(needle),
  )
  switch (sort) {
    case 'gainers':
      return matched.filter((stock) => (stock.change24h ?? 0) > 0).sort(highFirst((stock) => stock.change24h))
    case 'losers':
      return matched
        .filter((stock) => (stock.change24h ?? 0) < 0)
        .sort(highFirst((stock) => (stock.change24h === null ? null : -stock.change24h)))
    case 'traded':
      return matched.sort(highFirst((stock) => stock.volume24h))
    default:
      return matched.sort(highFirst((stock) => stock.marketCap))
  }
}
