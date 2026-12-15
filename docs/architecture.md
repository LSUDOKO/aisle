# Aisle — architecture deep dive

Rendered diagrams: Mermaid in the [README architecture section](../README.md#architecture) (source SVGs under `assets/` are kept for reference).
This document is the text companion: components, request lifecycles, caching, and the two flows that matter most (scan→stock, buy→settlement).

## Components

| Component       | Where                                         | Responsibility                                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screens         | `src/app/`                                    | Expo Router routes: Scan (`index`), Market + stock detail (`market/`), Basket + activity (`basket/`), Settings/cluster (`settings/`), wallet test actions (`tools/`).                                                                                             |
| Feature modules | `src/features/`                               | One folder per domain (`scan`, `market`, `stock`, `basket`, `alerts`, `wallet`, `tools`) split into data-access hooks and UI; `aisle/` holds the shared API client, formatters and receipt UI kit; `cluster/`/`core/`/`shell/` hold providers, fonts and theming. |
| API client      | `src/features/aisle/api.ts`                   | Single base URL (`EXPO_PUBLIC_AISLE_API`, default: the deployed Worker). TanStack Query hooks in `queries.ts`; no screen calls CoinGecko/Open Food Facts/Jupiter directly for market data.                                                                        |
| Proxy Worker    | `proxy/src/index.ts`                          | All upstream fan-out, joining, caching and shaping. Stateless; per-isolate memory cache with serve-stale and request coalescing.                                                                                                                                  |
| Brand map       | `proxy/src/brands.ts`                         | 28 companies → brand keywords (whole-word match on normalised text). Hit in brand/owner = `high`, name-only = `medium`. A company with no Solana token is never returned.                                                                                         |
| Wallet/connect  | `src/features/wallet/`, `src/features/tools/` | MWA connect, `signAndSendTransaction`, `signTransaction` (sign-only), SIWS sign-in, sign-message; SGT check and `.skr` resolution hooks.                                                                                                                          |
| Alerts          | `src/features/alerts/`                        | Alerts persisted in MMKV; `dueAlerts` pure logic (tested); foreground checks while Market is open, background task (`expo-background-task`) otherwise; local notifications deep-link to the stock.                                                                |
| RPC layer       | `src/features/cluster/`                       | `@solana/kit` clients per cluster with an MMKV-backed JSON response cache (`sync-cache`, `mmkv-cache`).                                                                                                                                                           |

## Flow 1 — scan a product, land on its stock

```mermaid
sequenceDiagram
    participant U as User
    participant A as Aisle app
    participant P as Worker proxy
    participant O as Open Food Facts
    participant C as CoinGecko
    U->>A: scan EAN/UPC (or type a brand)
    A->>P: GET /v1/scan/:barcode  (or /v1/match?q=)
    P->>O: product by barcode
    O-->>P: product name, brands, owner
    P->>P: brand-map match (whole-word, longest keyword wins)
    P->>C: /rwas/markets (cached 5 min) — keep only stocks with a Solana mint
    P-->>A: { product, company, confidence, stockId }
    A->>P: GET /v1/stocks/:id
    P->>C: /rwas/{id}?tokens=true&tokenized_market_data=true&sparkline=true
    P->>C: Onchain top pools for the chosen mint
    P-->>A: price, sparkline, pool, gapPct, poolStale
    A-->>U: receipt result → stock page (chart, trades, buy sheet)
```

Mint choice on the detail path is read from `/rwas/{id}` itself: xStocks preferred, then Ondo, then any other Solana token. The list path uses a cheaper join (ticker + issuer suffix, refreshed every 6 h) because the issuer endpoint names token addresses but not the stocks behind them.

## Flow 2 — buy $5 of KO with USDC (also SOL / SKR)

```mermaid
sequenceDiagram
    participant A as Aisle app
    participant P as Worker proxy
    participant J as Jupiter
    participant W as Wallet (MWA)
    participant S as Solana mainnet
    A->>P: GET /v1/quote?inputMint=USDC&outputMint=KOx&amount=…&slippageBps=…
    P->>J: /swap/v1/quote
    J-->>A: quote (estimated shares, price impact)
    A-->>A: affordability check (balance + SOL reserved for fees)
    A->>U: buy sheet shows shares / impact / pool share
    U->>A: confirm (or "Sign only")
    A->>P: POST /v1/swap { quoteResponse, userPublicKey }
    P->>J: /swap/v1/swap
    J-->>A: swapTransaction (base64), lastValidBlockHeight
    A->>W: signAndSendTransaction (Sign only: signTransaction, then discard)
    W->>S: signed swap lands on mainnet
    S-->>A: signature → Solscan link in UI
```

## Proxy contract (all endpoints)

Every response is `{ data, source, fetchedAt, cached }`; errors are `{ error: { code, message } }` (4xx client, 502 upstream). `GET /health` returns `{ ok, keyed }` with no envelope. Full table: [`../proxy/README.md`](../proxy/README.md).

| Endpoint                         | Cache TTL               | Upstream                                                          |
| -------------------------------- | ----------------------- | ----------------------------------------------------------------- |
| `GET /v1/stocks?q=`              | 5 min (issuers 6 h)     | CoinGecko `/rwas/markets?asset_type=stock` + `/rwas/issuers/{id}` |
| `GET /v1/stocks/:id`             | 60 s                    | CoinGecko `/rwas/{id}` + Onchain pools                            |
| `GET /v1/stocks/:id/chart`       | 5 min                   | Onchain pool OHLCV                                                |
| `GET /v1/stocks/:id/trades`      | 20 s                    | Onchain pool trades                                               |
| `GET /v1/scan/:barcode`          | 24 h                    | Open Food Facts `/api/v2/product/{barcode}.json`                  |
| `GET /v1/match?q=`               | as `/v1/stocks`         | Brand map ∩ live RWA list                                         |
| `GET /v1/wallet/:address`        | balances 20 s, PnL 60 s | CoinGecko Onchain wallet (paid key) else Solana RPC               |
| `GET /v1/fiat?vs=inr,eur`        | 5 min                   | CoinGecko `/simple/price`                                         |
| `GET /v1/quote`, `POST /v1/swap` | none                    | Jupiter quote/swap                                                |

## Storage: deliberately no database

Aisle has **no database**. State that must survive is either on-chain (holdings, swaps — read back via CoinGecko wallet APIs/RPC), in the Worker's short-lived memory cache, or on the device (alerts + RPC cache in MMKV). This is deliberate for a hackathon scope: there is no account system to secure because the wallet _is_ the account.

## Failure behaviour judges can probe

- **CoinGecko rate-limited/down:** Worker serves stale cached data where available, else `502 {code:"upstream"}`; the app shows an error state, never fabricated prices.
- **Thin/dead pool:** stock page flags `poolStale` and suppresses the misleading gap instead of charting noise.
- **Empty wallet:** sign-only mode completes the full MWA+Jupiter round-trip with zero funds.
- **Unknown barcode/brand:** honest "no match" — the brand map never guesses a ticker.
