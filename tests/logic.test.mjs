import assert from 'node:assert/strict'
import { test } from 'node:test'

import { formatFiat, formatPct, formatUsd, liquidityNote, timeAgo } from '../src/features/aisle/format.ts'
import { alertText, dueAlerts } from '../src/features/alerts/due-alerts.ts'
import { canAfford, canSell, percentOfRaw, SELL_PERCENTS } from '../src/features/stock/afford.ts'

const alert = (over) => ({
  createdAt: 1,
  id: 'a',
  kind: 'above',
  price: 100,
  stockId: 'apple',
  symbol: 'aapl',
  ...over,
})

test('alert fires only when its price is crossed', () => {
  assert.equal(dueAlerts([alert()], { apple: 99.99 }).length, 0)
  assert.equal(dueAlerts([alert()], { apple: 100 }).length, 1)
  assert.equal(dueAlerts([alert({ kind: 'below' })], { apple: 100.01 }).length, 0)
  assert.equal(dueAlerts([alert({ kind: 'below' })], { apple: 99 }).length, 1)
})

test('alert never fires twice or on a missing price', () => {
  assert.equal(dueAlerts([alert({ firedAt: 5 })], { apple: 500 }).length, 0)
  assert.equal(dueAlerts([alert()], { apple: null }).length, 0)
  assert.equal(dueAlerts([alert()], {}).length, 0)
})

test('alert text names the direction', () => {
  assert.match(alertText(alert(), 101).title, /AAPL rose above \$100\.00/)
  assert.match(alertText(alert({ kind: 'below' }), 99).title, /fell below/)
})

test('money and percent formatting', () => {
  assert.equal(formatUsd(1234.5, 2), '$1,234.50')
  assert.equal(formatUsd(432_571_090), '$432.57M')
  assert.equal(formatUsd(null), '—')
  assert.equal(formatPct(0.269), '+0.27%')
  assert.equal(formatPct(-1.5), '-1.50%')
  assert.equal(formatFiat(10, 'inr', 90), '900 INR')
  assert.equal(formatFiat(10, 'inr', undefined), null)
  assert.equal(timeAgo(1000, 1_090_000), '90s ago'.replace('90s', '1m'))
})

test('liquidity note warns on thin pools', () => {
  assert.equal(liquidityNote(10, 1_000_000).level, 'deep')
  assert.equal(liquidityNote(5_000, 1_000_000).level, 'ok')
  assert.equal(liquidityNote(100, 2_000).level, 'thin')
  assert.equal(liquidityNote(100, null).level, 'unknown')
})

test('buy needs the pay token and SOL for the fee', () => {
  const wallet = { skr: 500, sol: 0.01, usdc: 10 }
  assert.equal(canAfford(wallet, 'usdc', 10), true)
  assert.equal(canAfford(wallet, 'usdc', 10.01), false)
  assert.equal(canAfford({ ...wallet, sol: 0.001 }, 'usdc', 5), false)
  assert.equal(canAfford(wallet, 'sol', 0.007), true)
  assert.equal(canAfford(wallet, 'sol', 0.008), false)
  assert.equal(canAfford(wallet, 'skr', 500), true)
  assert.equal(canAfford(wallet, 'skr', null), false)
})

test('sell amount is an exact share of the raw balance', () => {
  assert.deepEqual([...SELL_PERCENTS], [25, 50, 100])
  assert.equal(percentOfRaw('1000', 25), 250n)
  assert.equal(percentOfRaw('1000', 50), 500n)
  // Rounds down, never sells more than the wallet holds.
  assert.equal(percentOfRaw('1000000007', 25), 250000001n)
  assert.equal(percentOfRaw('3', 50), 1n)
  // 100% is the balance itself: no dust left behind.
  assert.equal(percentOfRaw('1000000007', 100), 1000000007n)
  // Past 2^53 a float would lose the last digits.
  assert.equal(percentOfRaw('123456789012345678901', 50), 61728394506172839450n)
  assert.equal(percentOfRaw(9007199254740993n, 100), 9007199254740993n)
})

test('sell amount is zero when there is nothing to sell', () => {
  assert.equal(percentOfRaw('0', 100), 0n)
  assert.equal(percentOfRaw('3', 25), 0n)
  assert.equal(percentOfRaw('1000', 0), 0n)
  assert.equal(percentOfRaw('1000', -50), 0n)
  assert.equal(percentOfRaw('1000', 12.5), 0n)
})

test('sell needs the tokens and SOL for the fee', () => {
  assert.equal(canSell(250n, 0.003), true)
  assert.equal(canSell('250', 1), true)
  assert.equal(canSell(250n, 0.0029), false)
  assert.equal(canSell(0n, 1), false)
  assert.equal(canSell('0', 1), false)
})
