import {
  address,
  getBase58Decoder,
  getTransactionDecoder,
  type Address,
  type SignatureBytes,
  type Transaction,
} from '@solana/kit'
import { toByteArray } from 'react-native-quick-base64'

import { api, SOL_MINT, USDC_MINT, type Quote } from '@/features/aisle/api'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

export { canAfford } from './afford'

// SKR is the Seeker's own token: https://docs.solanamobile.com/solana-mobile-stack/skr
export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'

export const PAY_TOKENS = {
  skr: { decimals: 6, label: 'SKR', mint: SKR_MINT },
  sol: { decimals: 9, label: 'SOL', mint: SOL_MINT },
  usdc: { decimals: 6, label: 'USDC', mint: USDC_MINT },
} as const

export type PayWith = keyof typeof PAY_TOKENS

// Jupiter quote for "spend this many dollars on this stock token".
// Paying in SOL or SKR: first ask how much of it the dollar amount is, then quote that -> stock token.
export async function quoteBuy({
  mint,
  payWith,
  usd,
}: {
  mint: string
  payWith: PayWith
  usd: number
}): Promise<Quote> {
  const usdcAmount = String(Math.round(usd * 1_000_000))
  if (payWith === 'usdc') {
    return api.quote({ amount: usdcAmount, inputMint: USDC_MINT, outputMint: mint, slippageBps: 100 })
  }
  const inputMint = PAY_TOKENS[payWith].mint
  const needed = await api.quote({ amount: usdcAmount, inputMint: USDC_MINT, outputMint: inputMint, slippageBps: 50 })
  return api.quote({ amount: needed.outAmount, inputMint, outputMint: mint, slippageBps: 100 })
}

export async function buildSwapTransaction(quote: Quote, owner: string): Promise<Transaction> {
  const { swapTransaction } = await api.swap(quote, owner)
  return getTransactionDecoder().decode(toByteArray(swapTransaction)) as Transaction
}

export function signatureToString(signature: SignatureBytes) {
  return getBase58Decoder().decode(signature)
}

export async function getTokenDecimals(mint: string) {
  const { value } = await mainnetRpc.getTokenSupply(address(mint)).send()
  return value.decimals
}

async function tokenBalance(owner: Address, mint: string) {
  const { value } = await mainnetRpc
    .getTokenAccountsByOwner(owner, { mint: address(mint) }, { encoding: 'jsonParsed' })
    .send()
  return value.reduce((sum, item) => sum + (item.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0)
}

// What the wallet can spend, in whole units.
export async function getSpendable(owner: Address): Promise<Record<PayWith, number>> {
  const [sol, usdc, skr] = await Promise.all([
    mainnetRpc.getBalance(owner, { commitment: 'confirmed' }).send(),
    tokenBalance(owner, USDC_MINT),
    tokenBalance(owner, SKR_MINT),
  ])
  return { skr, sol: Number(sol.value) / 1_000_000_000, usdc }
}
