# aisle-api

Cloudflare Worker in front of the Aisle app. It keeps the CoinGecko API key off the phone, caches upstream answers and returns small, flat JSON.

One Worker, TypeScript, no runtime dependencies.

## Run

```sh
pnpm install
pnpm dev          # wrangler dev on http://localhost:8787
pnpm test         # vitest, no network
pnpm typecheck    # wrangler types + tsc
```

Deploy with `pnpm exec wrangler deploy`.

## Keys

All optional. Without any key the Worker uses the keyless public hosts, which rate limit quickly (a cold `/v1/stocks` needs up to 9 CoinGecko calls). A free CoinGecko demo key is enough to make that comfortable.

```sh
pnpm exec wrangler secret put COINGECKO_API_KEY        # paid key: pro-api.coingecko.com, header x-cg-pro-api-key
pnpm exec wrangler secret put COINGECKO_DEMO_API_KEY   # demo key: api.coingecko.com, header x-cg-demo-api-key
pnpm exec wrangler secret put JUPITER_API_KEY          # api.jup.ag instead of lite-api.jup.ag
pnpm exec wrangler secret put SOLANA_RPC_URL           # /v1/wallet without a paid CoinGecko key, see below
```

`/v1/wallet` reads balances from CoinGecko's onchain wallet endpoints when `COINGECKO_API_KEY` is set (Analyst plan and above), which also gives cost basis and PnL. Without that key it uses Solana RPC, and then `SOLANA_RPC_URL` is required in practice: the default `https://api.mainnet-beta.solana.com` answers 403 ("Your IP or provider is blocked") to any request that carries the `CF-Worker` header, and Cloudflare adds that header to every Worker subrequest, in `wrangler dev` too. Use an RPC provider URL (Helius, Alchemy, QuickNode and so on). With both set, RPC is the fallback when the CoinGecko call fails.

For local runs copy `.dev.vars.example` to `.dev.vars` and fill in what you have. `.dev.vars` is git-ignored.

## Endpoints

Every answer is `{ data, source, fetchedAt, cached }`. Errors are `{ error: { code, message } }` with a 4xx status for bad input and 502 when an upstream fails or rate limits. CORS is open (`*`).

| Endpoint | Returns | Upstream | Cache |
| --- | --- | --- | --- |
| `GET /health` | `{ ok, keyed }` (no envelope) | none | none |
| `GET /v1/stocks?q=` | tokenized stocks that have a Solana mint, by market cap | CoinGecko `/rwas/markets?asset_type=stock` (all pages) + `/rwas/issuers/{id}` for 5 issuers | 5 min, issuers 6 h |
| `GET /v1/stocks/:id` | one stock, its Solana tokens, 7 day sparkline, deepest pool, `gapPct`, `poolStale` | CoinGecko `/rwas/{id}?tokens=true&tokenized_market_data=true&sparkline=true` + onchain `/networks/solana/tokens/{mint}/pools` | 60 s |
| `GET /v1/movers` | `{ gainers, losers, active }`, 5 stocks each, only stocks with over $10k of 24 h volume | the `/v1/stocks` data | as `/v1/stocks` |
| `GET /v1/stocks/:id/chart?range=1d\|7d\|30d` | `{ points: [{ t, c }] }` | onchain `/networks/solana/pools/{pool}/ohlcv/{minute\|hour}` | 5 min |
| `GET /v1/stocks/:id/trades` | last 20 trades of the pool | onchain `/networks/solana/pools/{pool}/trades` | 20 s |
| `GET /v1/scan/:barcode` | product and the company behind it | Open Food Facts `/api/v2/product/{barcode}.json`, then the brand map | 24 h |
| `GET /v1/match?q=` | `{ match }` for a typed brand | brand map, checked against the `/v1/stocks` list | as `/v1/stocks` |
| `GET /v1/wallet/:address` | `{ totalUsd, pnlUsd, holdings }`: tokenized stock holdings, one row per mint, with cost and PnL where known | CoinGecko onchain `/wallets/{address}/balances?networks=solana` and `/wallets/{address}/pnl?networks=solana` (paid key), else Solana RPC `getTokenAccountsByOwner` (SPL Token and Token-2022); joined with the `/v1/stocks` data | balances 20 s, PnL 60 s |
| `GET /v1/fiat?vs=inr,eur` | `{ rates }` for 1 USD | CoinGecko `/simple/price?ids=usd-coin` | 5 min |
| `GET /v1/quote?inputMint&outputMint&amount&slippageBps` | Jupiter quote, passed through | Jupiter `/swap/v1/quote` | none |
| `POST /v1/swap` `{ quoteResponse, userPublicKey }` | `{ swapTransaction, lastValidBlockHeight }` | Jupiter `/swap/v1/swap` | none |

"onchain" is `pro-api.coingecko.com/api/v3/onchain` with `COINGECKO_API_KEY`, else the keyless `api.geckoterminal.com/api/v2` (same data, same shapes).

## How a stock gets its mint

CoinGecko's issuer endpoint lists every token of an issuer with its Solana address but not the stock it stands for, so the list is joined on the ticker: `NVDA` + the issuer's suffix (`x` for xStocks, `on` for Ondo, none for Backpack, Securitize and PreStocks). That costs 5 calls every 6 hours instead of one detail call per stock. `/v1/stocks/:id` does not rely on the join; it reads the tokens from `/rwas/{id}` itself. xStocks is preferred, then Ondo, then any other Solana token.

## Brand map

`src/brands.ts` maps brand keywords to CoinGecko RWA ids. Matching is a whole-word test on normalised text (lowercase, no accents, no punctuation); the longest keyword wins. A hit in the product's brand or owner is `high`, a hit only in its name is `medium`. A company with no Solana token is never returned as a match.

## Notes

- `cached` is true only when nothing had to be fetched for the request. `fetchedAt` is the age of the oldest piece used (the 6 h mint map does not count).
- Requests that arrive together for the same uncached data share one upstream call (per isolate), so detail, chart and trades of one stock cost a single `/rwas/{id}`.
- Errors and "product not found" are never cached.
- `pool` is the deepest Solana pool by `reserve_in_usd`; pools with no reserve (order books) are skipped, so `pool` can be `null` and chart/trades then answer 404 `no_pool`.
- `gapPct` compares the price in that pool with CoinGecko's price for the stock across all chains and issuers. `poolStale` is `true`, and `gapPct` is `null`, when the pool traded under $500 in 24 h, holds under $5000, or sits more than 25 % away from the stock price. An xStock token is worth the share price times its on-chain multiplier (reinvested dividends: 1.027 for KOx, 1.003 for NVDAx on 2026-12-13), so a small positive gap on dividend payers is structural.
- Wallet holdings: `price` is the stock's price, `tokenPriceUsd` the price of the token actually held; `valueUsd` uses the token price when CoinGecko has one. `costUsd` is the amount held times the wallet's average buy price, `pnlUsd` is `valueUsd - costUsd`, `pnlPct` is that over cost; all three are `null` when the wallet never bought the token on a DEX, on the RPC path, or while CoinGecko is still working out a busy wallet (the answer does not wait more than 4 s for it). On the CoinGecko path `amount` is in token units; on the RPC path it is the UI amount a wallet app shows, which for xStocks includes the multiplier.
- The Workers Cache API needs a real zone in production. Check `cached` flips to true after deploying; on a bare `*.workers.dev` URL it may stay false, which only costs upstream calls.
