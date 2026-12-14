import {
  address,
  createSolanaRpc,
  getTransactionDecoder,
  lamports as toLamports,
  type Address,
  type Transaction,
} from '@solana/kit'
import { toByteArray } from 'react-native-quick-base64'

import { api, type Holding, type Stock, type WalletHoldings } from '@/features/aisle/api'
import { readJson, writeJson } from '@/features/aisle/storage'

// Devnet trading: real transactions with demo money. The Aisle server prices the trade from CoinGecko, signs as
// the devnet treasury (which pays or receives SOL and mints or burns the stock token), and the wallet signs and
// sends. Switch the cluster to Mainnet in Settings to trade real tokenized stocks through Jupiter.
export const DEVNET = 'solana:devnet'
export const DEVNET_DECIMALS = 6
const TOKEN_PROGRAM = address('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')

export const devnetRpc = createSolanaRpc('https://api.devnet.solana.com')

export const solscanTx = (signature: string, cluster: string) =>
  `https://solscan.io/tx/${signature}${cluster === DEVNET ? '?cluster=devnet' : ''}`

export function decodeTransaction(base64: string): Transaction {
  return getTransactionDecoder().decode(toByteArray(base64)) as Transaction
}

export async function getDevnetSol(owner: Address): Promise<number> {
  const { value } = await devnetRpc.getBalance(owner, { commitment: 'confirmed' }).send()
  return Number(value) / 1e9
}

export async function getDevnetTokenRaw(owner: Address, mint: string): Promise<bigint> {
  const { value } = await devnetRpc
    .getTokenAccountsByOwner(owner, { mint: address(mint) }, { encoding: 'jsonParsed' })
    .send()
  return value.reduce((sum, item) => sum + BigInt(item.account.data.parsed.info.tokenAmount.amount), 0n)
}

// The public devnet faucet. It is rate limited; the error says so and faucet.solana.com is the way round it.
export async function requestDevnetSol(owner: Address) {
  return devnetRpc.requestAirdrop(owner, toLamports(1_000_000_000n)).send()
}

// ---------- cost basis, kept on the phone (devnet has no trade history service) ----------

type Cost = { costUsd: number; raw: string }
const COST_KEY = 'devnet-cost'
const costKey = (owner: string, stockId: string) => `${owner}:${stockId}`

export function recordDevnetTrade(owner: string, stockId: string, side: 'buy' | 'sell', raw: bigint, usd: number) {
  const all = readJson<Record<string, Cost>>(COST_KEY, {})
  const key = costKey(owner, stockId)
  const prev = all[key] ?? { costUsd: 0, raw: '0' }
  const held = BigInt(prev.raw)
  if (side === 'buy') {
    all[key] = { costUsd: prev.costUsd + usd, raw: (held + raw).toString() }
  } else {
    // Selling part of a position takes out the same share of its cost.
    const left = held > raw ? held - raw : 0n
    all[key] = { costUsd: held > 0n ? prev.costUsd * (Number(left) / Number(held)) : 0, raw: left.toString() }
  }
  writeJson(COST_KEY, all)
}

// ---------- basket ----------

export async function getDevnetHoldings(owner: string, stocks: Stock[]): Promise<WalletHoldings> {
  const [info, accounts] = await Promise.all([
    api.devnet(),
    devnetRpc.getTokenAccountsByOwner(address(owner), { programId: TOKEN_PROGRAM }, { encoding: 'jsonParsed' }).send(),
  ])
  const idByMint = new Map(info.stocks.map((s) => [s.mint, s.id]))
  const byId = new Map(stocks.map((s) => [s.id, s]))
  const costs = readJson<Record<string, Cost>>(COST_KEY, {})
  const raw = new Map<string, bigint>()
  for (const { account } of accounts.value) {
    const { mint, tokenAmount } = account.data.parsed.info
    const id = idByMint.get(mint)
    if (id) raw.set(id, (raw.get(id) ?? 0n) + BigInt(tokenAmount.amount))
  }
  const holdings: Holding[] = []
  for (const [id, amountRaw] of raw) {
    if (amountRaw === 0n) continue
    const stock = byId.get(id)
    const amount = Number(amountRaw) / 10 ** DEVNET_DECIMALS
    const price = stock?.price ?? null
    const valueUsd = price === null ? null : amount * price
    const cost = costs[costKey(owner, id)]
    const costUsd =
      cost && BigInt(cost.raw) > 0n ? cost.costUsd * Math.min(1, Number(amountRaw) / Number(cost.raw)) : null
    const pnlUsd = costUsd !== null && valueUsd !== null ? valueUsd - costUsd : null
    holdings.push({
      amount,
      change24h: stock?.change24h ?? null,
      costUsd,
      id,
      image: stock?.image ?? null,
      issuer: 'Aisle devnet',
      mint: info.stocks.find((s) => s.id === id)!.mint,
      name: stock?.name ?? id,
      pnlPct: pnlUsd !== null && costUsd ? (pnlUsd / costUsd) * 100 : null,
      pnlUsd,
      price,
      symbol: stock?.symbol ?? id,
      tokenPriceUsd: price,
      tokenSymbol: `${(stock?.symbol ?? id).toUpperCase()}.dev`,
      valueUsd,
    })
  }
  holdings.sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
  const totalUsd = holdings.reduce((sum, h) => sum + (h.valueUsd ?? 0), 0)
  const withPnl = holdings.filter((h) => typeof h.pnlUsd === 'number')
  return {
    holdings,
    pnlUsd: withPnl.length ? withPnl.reduce((sum, h) => sum + (h.pnlUsd ?? 0), 0) : null,
    totalUsd,
  }
}
