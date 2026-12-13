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

export { canAfford, canSell, FEE_RESERVE_SOL, percentOfRaw, SELL_PERCENTS, type SellPercent } from './afford'

// SKR is the Seeker's own token: https://docs.solanamobile.com/solana-mobile-stack/skr
export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'

export const PAY_TOKENS = {
  skr: { decimals: 6, label: 'SKR', mint: SKR_MINT },
  sol: { decimals: 9, label: 'SOL', mint: SOL_MINT },
  usdc: { decimals: 6, label: 'USDC', mint: USDC_MINT },
} as const

export const USDC_DECIMALS = PAY_TOKENS.usdc.decimals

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

// Jupiter quote for "sell this exact raw amount of the stock token for USDC".
export async function quoteSell({ amountRaw, mint }: { amountRaw: string; mint: string }): Promise<Quote> {
  return api.quote({ amount: amountRaw, inputMint: mint, outputMint: USDC_MINT, slippageBps: 100 })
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

export type TokenHolding = { raw: string; ui: number }

// The wallet's balance of one mint on mainnet. Filtering by mint finds the account under either
// token program (the stock tokens are Token-2022). `raw` is the exact integer for swap maths,
// `ui` is the display amount as the RPC reports it.
// ponytail: sums every token account of the mint, but a swap only spends the associated one.
// Wallets with a second, non-associated account are rare; read the associated account alone if it matters.
export async function getTokenHolding(owner: Address, mint: string): Promise<TokenHolding> {
  const { value } = await mainnetRpc
    .getTokenAccountsByOwner(owner, { mint: address(mint) }, { encoding: 'jsonParsed' })
    .send()
  let raw = 0n
  let ui = 0
  for (const item of value) {
    const { amount, uiAmount } = item.account.data.parsed.info.tokenAmount
    raw += BigInt(amount)
    ui += uiAmount ?? 0
  }
  return { raw: raw.toString(), ui }
}

// What the wallet can spend, in whole units.
export async function getSpendable(owner: Address): Promise<Record<PayWith, number>> {
  const [sol, usdc, skr] = await Promise.all([
    mainnetRpc.getBalance(owner, { commitment: 'confirmed' }).send(),
    getTokenHolding(owner, USDC_MINT),
    getTokenHolding(owner, SKR_MINT),
  ])
  return { skr: skr.ui, sol: Number(sol.value) / 1_000_000_000, usdc: usdc.ui }
}
