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

export type PayWith = 'sol' | 'usdc'

// Jupiter quote for "spend this many dollars on this stock token".
// Paying in SOL: first ask how much SOL the dollar amount is, then quote SOL -> token.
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
  const solNeeded = await api.quote({ amount: usdcAmount, inputMint: USDC_MINT, outputMint: SOL_MINT, slippageBps: 50 })
  return api.quote({ amount: solNeeded.outAmount, inputMint: SOL_MINT, outputMint: mint, slippageBps: 100 })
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

// What the wallet can spend: SOL and USDC, in whole units.
export async function getSpendable(owner: Address) {
  const [sol, usdc] = await Promise.all([
    mainnetRpc.getBalance(owner, { commitment: 'confirmed' }).send(),
    mainnetRpc.getTokenAccountsByOwner(owner, { mint: address(USDC_MINT) }, { encoding: 'jsonParsed' }).send(),
  ])
  return {
    sol: Number(sol.value) / 1_000_000_000,
    usdc: usdc.value.reduce((sum, item) => sum + (item.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0),
  }
}
