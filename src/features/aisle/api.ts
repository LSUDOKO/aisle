// Client for the Aisle proxy (proxy/). The CoinGecko API key lives in the proxy, never in the app.
export const API_URL = (process.env.EXPO_PUBLIC_AISLE_API ?? 'https://aisle-api.adoranto737.workers.dev').replace(
  /\/$/,
  '',
)

export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const SOL_MINT = 'So11111111111111111111111111111111111111112'

export interface Stock {
  change24h: number | null
  id: string
  image: string | null
  issuer: string | null
  marketCap: number | null
  mint: string
  name: string
  price: number | null
  symbol: string
  tokenSymbol: string | null
  volume24h: number | null
}

export interface StockPool {
  address: string
  buys24h: number | null
  createdAt: string | null
  dex: string | null
  liquidityUsd: number | null
  name: string | null
  priceUsd: number | null
  sells24h: number | null
  volume24hUsd: number | null
}

export interface StockDetail extends Stock {
  gapPct: number | null
  high24h: number | null
  low24h: number | null
  pool: StockPool | null
  // True when the pool is too thin or too quiet for its price to mean anything; gapPct is null then.
  poolStale?: boolean
  sparkline7d: number[]
  tokens: { issuer: string | null; mint: string; name: string; symbol: string }[]
}

export interface ChartPoint {
  c: number
  t: number
}

export interface Trade {
  priceUsd: number | null
  side: 'buy' | 'sell'
  t: number
  tx: string
  usd: number | null
}

export interface BrandMatch {
  brand: string
  company: string
  confidence: 'high' | 'medium'
  stockId: string
}

export interface ScanResult {
  barcode: string
  match: BrandMatch | null
  product: { brands: string | null; image: string | null; name: string | null; owner: string | null } | null
}

export interface Holding {
  amount: number
  change24h: number | null
  costUsd?: number | null
  // Price of the token actually held. xStocks carry a multiplier, so it can differ from the share price.
  tokenPriceUsd?: number | null
  id: string
  image: string | null
  issuer?: string | null
  mint: string
  name: string
  pnlPct?: number | null
  pnlUsd?: number | null
  price: number | null
  symbol: string
  tokenSymbol?: string | null
  valueUsd: number | null
}

export interface WalletHoldings {
  holdings: Holding[]
  pnlUsd?: number | null
  totalUsd: number
}

// Jupiter's quote object is passed back to /v1/swap untouched, so only the fields the UI reads are typed.
export interface Quote {
  inAmount: string
  outAmount: string
  priceImpactPct?: string
  [key: string]: unknown
}

// Devnet trading: demo money, real devnet transactions. See proxy/src/devnet.ts.
export interface DevnetInfo {
  decimals: number
  // False until the server has its treasury key; trades are refused until then.
  ready: boolean
  stocks: { id: string; mint: string }[]
  treasury: string
}

export interface DevnetQuote {
  amountRaw: string
  lamports: string
  priceUsd: number
  side: 'buy' | 'sell'
  solUsd: number
  stock: string
  usd: number
}

export interface DevnetTrade extends DevnetQuote {
  mint: string
  // Base64 wire transaction, already signed by the treasury. The wallet adds its signature and sends it.
  transaction: string
}

export interface Envelope<T> {
  cached: boolean
  data: T
  fetchedAt: string
  source: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<Envelope<T>> {
  // AbortSignal.timeout is not available in React Native's runtime, so the timeout is done by hand.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal })
  } catch {
    throw new ApiError('No connection to the Aisle server. Check your network and try again.', 0)
  } finally {
    clearTimeout(timer)
  }
  const body = (await response.json().catch(() => null)) as (Envelope<T> & { error?: { message?: string } }) | null
  if (!response.ok || !body || body.error) {
    throw new ApiError(body?.error?.message ?? `Request failed (${response.status})`, response.status)
  }
  return body
}

const get = async <T>(path: string) => (await request<T>(path)).data
const q = encodeURIComponent

export const api = {
  chart: (id: string, range: '1d' | '7d' | '30d') =>
    get<{ points: ChartPoint[] }>(`/v1/stocks/${q(id)}/chart?range=${range}`),
  devnet: () => get<DevnetInfo>('/v1/devnet'),
  devnetQuote: (p: { amount?: string; side: 'buy' | 'sell'; stock: string; usd?: number }) =>
    get<DevnetQuote>(
      `/v1/devnet/quote?stock=${q(p.stock)}&side=${p.side}${p.usd === undefined ? '' : `&usd=${p.usd}`}${p.amount === undefined ? '' : `&amount=${p.amount}`}`,
    ),
  devnetTrade: async (body: {
    amount?: string
    blockhash: string
    lastValidBlockHeight: string
    owner: string
    side: 'buy' | 'sell'
    stock: string
    usd?: number
  }) =>
    (
      await request<DevnetTrade>('/v1/devnet/trade', {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
        method: 'POST',
      })
    ).data,
  fiat: (vs: string) => get<{ rates: Record<string, number> }>(`/v1/fiat?vs=${q(vs)}`),
  match: (text: string) => get<{ match: BrandMatch | null }>(`/v1/match?q=${q(text)}`),
  quote: (p: { amount: string; inputMint: string; outputMint: string; slippageBps: number }) =>
    get<Quote>(
      `/v1/quote?inputMint=${p.inputMint}&outputMint=${p.outputMint}&amount=${p.amount}&slippageBps=${p.slippageBps}`,
    ),
  scan: (barcode: string) => get<ScanResult>(`/v1/scan/${q(barcode)}`),
  stock: (id: string) => get<StockDetail>(`/v1/stocks/${q(id)}`),
  stocks: () => get<Stock[]>('/v1/stocks'),
  swap: async (quoteResponse: Quote, userPublicKey: string) =>
    (
      await request<{ lastValidBlockHeight?: number; swapTransaction: string }>('/v1/swap', {
        body: JSON.stringify({ quoteResponse, userPublicKey }),
        headers: { 'content-type': 'application/json' },
        method: 'POST',
      })
    ).data,
  trades: (id: string) => get<Trade[]>(`/v1/stocks/${q(id)}/trades`),
  wallet: (address: string) => get<WalletHoldings>(`/v1/wallet/${q(address)}`),
}
