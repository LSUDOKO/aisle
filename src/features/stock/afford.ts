export type Spendable = { skr: number; sol: number; usdc: number }

// SOL kept back for the network fee and the token account the swap may create.
export const FEE_RESERVE_SOL = 0.003

// Can the wallet pay `cost` of the chosen token and still cover the fee?
export function canAfford(spendable: Spendable, payWith: keyof Spendable, cost: number | null) {
  if (cost === null) return false
  if (payWith === 'sol') return spendable.sol >= cost + FEE_RESERVE_SOL
  return spendable[payWith] >= cost && spendable.sol >= FEE_RESERVE_SOL
}
