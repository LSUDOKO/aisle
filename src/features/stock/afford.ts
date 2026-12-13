export type Spendable = { skr: number; sol: number; usdc: number }

// SOL kept back for the network fee and the token account the swap may create.
export const FEE_RESERVE_SOL = 0.003

// Can the wallet pay `cost` of the chosen token and still cover the fee?
export function canAfford(spendable: Spendable, payWith: keyof Spendable, cost: number | null) {
  if (cost === null) return false
  if (payWith === 'sol') return spendable.sol >= cost + FEE_RESERVE_SOL
  return spendable[payWith] >= cost && spendable.sol >= FEE_RESERVE_SOL
}

export const SELL_PERCENTS = [25, 50, 100] as const
export type SellPercent = (typeof SELL_PERCENTS)[number]

// A share of a raw token balance (smallest units), rounded down. Integer maths only: token balances
// do not fit in a float. 100% returns the balance itself, so selling everything leaves no dust.
export function percentOfRaw(raw: bigint | string, percent: number): bigint {
  const total = BigInt(raw)
  if (total <= 0n || !Number.isInteger(percent) || percent <= 0) return 0n
  if (percent >= 100) return total
  return (total * BigInt(percent)) / 100n
}

// Can the wallet sell this raw amount? It needs the tokens and SOL for the fee.
export function canSell(amountRaw: bigint | string, sol: number) {
  return BigInt(amountRaw) > 0n && sol >= FEE_RESERVE_SOL
}
