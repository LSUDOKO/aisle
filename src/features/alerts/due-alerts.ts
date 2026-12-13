export interface PriceAlert {
  createdAt: number
  firedAt?: number
  id: string
  kind: 'above' | 'below'
  price: number
  stockId: string
  symbol: string
}

// Pure: which alerts have been crossed by the latest prices and have not fired yet.
export function dueAlerts(alerts: PriceAlert[], prices: Record<string, number | null | undefined>) {
  return alerts.filter((alert) => {
    if (alert.firedAt) return false
    const price = prices[alert.stockId]
    if (price === null || price === undefined || !Number.isFinite(price)) return false
    return alert.kind === 'above' ? price >= alert.price : price <= alert.price
  })
}

export function alertText(alert: PriceAlert, price: number) {
  const direction = alert.kind === 'above' ? 'rose above' : 'fell below'
  return {
    body: `Now $${price.toFixed(2)}. Tap to see the pool and trade.`,
    title: `${alert.symbol.toUpperCase()} ${direction} $${alert.price.toFixed(2)}`,
  }
}
