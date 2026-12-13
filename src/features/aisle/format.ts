export function formatUsd(value: number | null | undefined, digits?: number) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  if (digits === undefined && abs >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`
  if (digits === undefined && abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`
  if (digits === undefined && abs >= 100_000) return `$${(value / 1_000).toFixed(1)}K`
  return `$${value.toLocaleString('en-US', {
    maximumFractionDigits: digits ?? 2,
    minimumFractionDigits: digits ?? 2,
  })}`
}

export function formatPct(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

export function formatFiat(usd: number | null | undefined, currency: string, rate: number | undefined) {
  if (usd === null || usd === undefined || !rate) return null
  const value = usd * rate
  return `${value.toLocaleString('en-US', { maximumFractionDigits: value >= 100 ? 0 : 2 })} ${currency.toUpperCase()}`
}

export function formatShares(amount: number) {
  if (amount === 0) return '0'
  if (amount < 0.0001) return amount.toExponential(2)
  return amount.toLocaleString('en-US', { maximumFractionDigits: amount < 1 ? 6 : 4 })
}

export function timeAgo(unixSeconds: number, now = Date.now()) {
  const seconds = Math.max(0, Math.floor(now / 1000 - unixSeconds))
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

// How thin is the pool for an order of this size? Plain words for the buy sheet.
export function liquidityNote(orderUsd: number, liquidityUsd: number | null | undefined) {
  if (!liquidityUsd) return { level: 'unknown' as const, text: 'No pool liquidity data for this token.' }
  const share = (orderUsd / liquidityUsd) * 100
  if (share < 0.1) return { level: 'deep' as const, text: 'Deep enough: this order is a tiny part of the pool.' }
  if (share < 1)
    return { level: 'ok' as const, text: `This order is ${share.toFixed(2)}% of the pool. Expect a small price move.` }
  return {
    level: 'thin' as const,
    text: `Thin pool: this order is ${share.toFixed(1)}% of all liquidity. You will move the price.`,
  }
}
