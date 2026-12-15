<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.png">
    <img src="docs/assets/logo.png" alt="Aisle — scan what you buy, own who makes it" width="360">
  </picture>
</p>

# Aisle

<p align="center">
  <a href="https://github.com/LSUDOKO/aisle/actions/workflows/ci.yml"><img src="https://github.com/LSUDOKO/aisle/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/platform-Android%20(Seeker)-0B1F14" alt="Android / Solana Seeker">
  <img src="https://img.shields.io/badge/network-Solana%20mainnet-12B76A" alt="Solana mainnet">
  <img src="https://img.shields.io/badge/data-CoinGecko%20RWA%20%2B%20Onchain-8DC63F" alt="CoinGecko data">
  <img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="Apache-2.0">
</p>

<p align="center"><img src="store/banner-1200x600.png" alt="Aisle: a phone scans a Coke barcode and the receipt it prints is the KO tokenized stock, buyable for $5" width="820"></p>

**Scan what you buy. Own who makes it.**

Point the camera at the barcode of anything on a shop shelf. Aisle tells you which listed company makes it, shows that company's **tokenized stock on Solana** with live CoinGecko data, and lets you buy a few dollars of it with one signature in your wallet — paying with USDC, SOL, or **SKR**, the Seeker's own token.

Built for the **"Long Tail: Seeker Mobile Apps with CoinGecko Data"** track (CoinGecko API × Solana Mobile × Superteam, December 2026). Everything in this repo was built during the hackathon, starting 13 Dec 2026.

|                      |                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Judge this first** | Install the [latest APK](https://github.com/LSUDOKO/aisle/releases/latest) (arm64-v8a + x86_64), follow the [1-minute wallet flow](#for-judges-the-wallet-flow-in-one-minute)                   |
| **Demo video**       | [aisle-demo.mp4 on the v1.1.0 release](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0) (story film + real phone recording)                                                                                                                                           |
| **Live API**         | [`aisle-api.adoranto737.workers.dev`](https://aisle-api.adoranto737.workers.dev/health) — the CoinGecko-key-holding Worker in [`proxy/`](proxy/) · health: `/health` |
| **Network**          | Solana **mainnet** (tokenized stocks only exist there) · **devnet is the demo default** (real txs, free test SOL — see Devnet trading below)                                                                                                               |
| **Package**          | `app.aisle.mobile` · native Android (Expo / React Native), not a wrapped web app                                                                                     |

## Contents

- [The problem](#the-problem) · [Why it only makes sense on a phone](#why-it-only-makes-sense-on-a-phone)
- [What it does](#what-works-today) · [Screenshots](#screenshots) · [For judges: the 1-minute flow](#for-judges-the-wallet-flow-in-one-minute)
- [Architecture](#architecture) · [Architecture gallery (rendered)](#architecture-gallery-rendered) · [How CoinGecko API is used](#how-coingecko-api-is-used) · [How Solana Mobile is used](#how-solana-mobile-is-used)
- [Hackathon judging map](#hackathon-judging-map--long-tail-seeker-mobile-apps-with-coingecko-data) · [Judge's verification checklist](#judges-verification-checklist)
- [Features in depth](#features-in-depth) · [Demo recordings](#demo-recordings) · [Try it in 2 minutes](#try-it-in-2-minutes-no-wallet-needed)
- [Tech stack](#tech-stack) · [Repo map](#repo-map) · [Setup](#setup) · [Tests & CI](#tests--ci)
- [Security & privacy](#security--privacy) · [Troubleshooting](#troubleshooting) · [Limitations](#limitations--honest-gaps) · [Roadmap](#roadmap) · [Submission checklist](#submission-checklist) · [License](#license)

## The problem

A person in India, Nigeria or Brazil uses Coca-Cola, Gillette and an iPhone every day and cannot easily own a share of any of them: a US brokerage account is slow, costly or closed to them. Tokenized stocks on Solana removed that barrier in 2026 — but they sit in a token list of tickers that means nothing to someone who has never traded.

Aisle starts from the thing already in your hand instead of from a ticker. **"Buy what you know," made literal.**

## Why it only makes sense on a phone

- **The camera is the search box.** You are in the shop with the product in your hand. Aisle reads EAN/UPC barcodes (and QR codes holding a token address), finds the product and its maker via Open Food Facts, and matches the maker to a listed company via a curated brand map checked against CoinGecko's live RWA list.
- **Alerts that reach you where you are.** Set a price on any stock. Aisle checks about every minute while the Market tab is open and ~15 minutes in the background (Android schedules the exact timing) and sends a notification that deep-links to that stock.
- **Your money, your currency.** The phone's time zone picks your fiat, so a share price is also shown in rupees, naira or reais.
- **Haptics** confirm a scan, a quote choice and a signed swap.
- **Your wallet is already on the phone.** Connect and sign through Mobile Wallet Adapter — no seed phrase typed into a website, no keys in the app.

## What works today

| Feature            | Detail                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Scan to stock**  | Barcode (EAN/UPC) or typed brand → product, maker, confidence (high/medium), and the maker's tokenized stock. QR holding a Solana token address opens that stock directly.                                                                                                                                                                                                     |
| **Market**         | Every tokenized stock that has a Solana mint, with search and Top / Gainers / Losers / Most traded sorting.                                                                                                                                                                                                                                                                    |
| **Stock page**     | Price, 24h change, chart (1D / 7D / 30D), pool liquidity, 24h volume, buys vs sells, latest trades — plus the token's pool price **gapped against CoinGecko's aggregate price**, with a stale-pool warning instead of a misleading chart when the pool is thin.                                                                                                                |
| **Buy**            | USDC, SOL or **SKR** → stock token via a Jupiter swap, signed and sent with Mobile Wallet Adapter. The sheet shows estimated shares, price impact and order size vs the pool before you sign.                                                                                                                                                                                  |
| **Sell**           | 25 / 50 / 100 % of a holding back to USDC through the same flow (exact raw-balance arithmetic — no dust, no oversell).                                                                                                                                                                                                                                                         |
| **Sign only**      | Asks the wallet to sign the exact Jupiter swap, then discards it. Nothing moves, so the full connect-and-sign flow works with an empty wallet or the Fake Wallet.                                                                                                                                                                                                              |
| **Basket**         | Tokenized stocks in your wallet valued in USD and your currency, with P&L against your average buy price where CoinGecko has your wallet's trades.                                                                                                                                                                                                                             |
| **Devnet trading** | The default for the demo: real Solana devnet buy and sell with free test SOL. The Worker prices each trade from CoinGecko, builds one transaction (SOL to the Aisle treasury + mint, or burn + SOL back), signs it as the treasury, and the wallet signs and sends it over MWA. The Basket shows devnet holdings with P&L. Switch to Mainnet in Settings for the Jupiter flow. |
| **Seeker-native**  | Seeker Genesis Token check ("Seeker verified"), `.skr` domain on the wallet card, SKR as a pay token.                                                                                                                                                                                                                                                                          |
| **Price alerts**   | Above/below alerts stored on-device (MMKV), checked in-app and via an Android background task, delivered as local notifications.                                                                                                                                                                                                                                               |

Not built: a home-screen widget.

## Features in depth

### Scan engine — barcode → product → maker → stock (`proxy/src/brands.ts`, `proxy/src/index.ts: scan/match`)

`/v1/scan/:barcode` validates 8–14 digit codes, looks the product up on Open Food Facts (24 h cache, "not found" never cached), then runs the brand map: text is normalised (lowercase, accents and punctuation stripped), matched whole-word with the longest keyword winning (`proxy/src/brands.ts`, 28 companies, ids verified against the live RWA list on 2026-12-13). A hit in the product's `brands`/`brand_owner` is `high` confidence; a name-only hit is `medium`; a company with no Solana token is never returned. Typed brands take the same path via `/v1/match?q=`. QR codes holding a Solana address skip all of it and open the stock directly.

### Market-data integrity — the stale-pool guard (`proxy/src/lib.ts: pickPool/poolHealth`)

The tradable price is not taken on faith: `pickPool` selects the deepest Solana pool by `reserve_in_usd` (order-book pools with null reserves are skipped — GOOGon showed $2.3M/share this way on 2026-12-13), and `poolHealth` flags the pool stale — suppressing the gap entirely — when 24 h volume < $500, liquidity < $5,000, or the pool sits >25% from CoinGecko's aggregate price. Structural gaps are explained, not hidden: xStocks tokens carry a dividend multiplier (KOx ×1.027 on 2026-12-13), so a small positive gap is expected and shown.

### Trading — mainnet Jupiter and devnet treasury, one wallet signature (`src/features/stock/buy.ts`, `proxy/src/devnet.ts`)

Mainnet: `quoteBuy` quotes USDC directly, or SOL/SKRs through a USDC hop first; the Worker passes Jupiter's quote through untouched and returns the base64 swap transaction; `getTransactionDecoder` (via `@solana/kit`) decodes it and Mobile Wallet Adapter signs. Sell amounts are `percentOfRaw` BigInt math on the exact raw balance (tested above 2⁵³ — no dust, no oversell), and affordability checks reserve SOL for fees before any buy is offered. **Sign-only** swaps `signAndSendTransaction` for `signTransaction` and discards the signature, so the full flow is verifiable with an empty wallet. Devnet (the demo default): the Worker prices the trade from CoinGecko (`priceTrade` — buys floor shares/ceil lamports, sells floor the payout so a round trip never pays out more than came in), builds **one** transaction (buy: create ATA + SOL→treasury + mintTo; sell: burn + SOL→wallet), signs it as the treasury mint authority, and the wallet — fee payer — adds the second signature over MWA. Mint addresses are derived (`createAccountWithSeed` from treasury + stock id), so no mint list is stored anywhere. Both legs land together or not at all; `proxy/scripts/devnet-e2e.ts` confirms buy+sell on devnet with the same builder code.

### Wallet & Seeker surface (`src/features/wallet/`, `src/features/tools/`)

Connect, `signAndSendTransaction`, sign-only `signTransaction`, SIWS sign-in and sign-message (Settings → wallet test actions) all go through `@wallet-ui/react-native-kit`; transactions are decoded/built with `@solana/kit` (`src/features/stock/buy.ts`, `src/features/cluster/` with an MMKV-backed JSON response cache). SKR (`SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3`) is a first-class pay token in the buy sheet, the Seeker Genesis Token check shows "Seeker verified" (`@solana-mobile/skr-genesis-token`), and `.skr` names resolve on the wallet card (`@solana-mobile/skr-domain`).

### Basket, alerts, and on-device state (`src/features/basket/`, `src/features/alerts/`)

`/v1/wallet/:address` joins CoinGecko onchain balances (paid key) or Solana RPC `getTokenAccountsByOwner` (SPL + Token-2022) against every stock mint; cost basis comes from CoinGecko wallet PnL (`cgAvgBuy`), raced against a 4 s budget so a slow PnL answer never delays balances — it finishes in the background for the next poll. Alerts are above/below levels in MMKV, checked against live prices in-app and by an `expo-background-task` (~15 min, Android-scheduled), firing once with a deep-linking local notification. There is deliberately **no database and no account system**: holdings are on-chain, alerts are on-device, caches are short-lived — the wallet is the account.

## Demo recordings

**[Watch the demo video](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0)** (`aisle-demo.mp4`, about 2 minutes, on the v1.1.0 release, next to the signed APK).

- **0:00–0:46: the story.** An animated short: Riya scans her daily cola, and Aisle uses CoinGecko (`/rwas`, `/simple/price`, `/market_chart`, GeckoTerminal pools) to find the maker, its price and its tokenized stock, then she buys it with one wallet signature.
- **0:46 to the end: the real app on a real phone** (moto g34 5G, the release APK from this repo). Welcome, Home, connecting a wallet over Mobile Wallet Adapter, typing a brand, the CoinGecko-powered stock page and 1D/7D/30D chart, a $10 buy approved in **Solflare**, the "Bought" confirmation with its transaction signature, and Home showing the new basket value.

The narration is generated by Chatterbox TTS. Also on record:

- **Screenshots below** are real captures from the app with live CoinGecko data; prices are live, not mocked.
- **Devnet proof:** `proxy/scripts/devnet-e2e.ts` builds a buy and a sell with the same code the Worker runs and confirms both on Solana devnet.
- **Sign-only proof:** screenshot 5 shows the Fake Wallet signing the exact Jupiter swap with an empty wallet, then Aisle discarding it.

## For judges: the wallet flow in one minute

1. Install the APK and a Mobile Wallet Adapter wallet. On an emulator, install the Solana Mobile **Fake Wallet**.
2. Open Aisle. Type `coca cola` (or scan a can) on the **Scan** tab, then tap **See the stock**.
3. Scroll to **Buy**, tap **Connect wallet to buy** and approve in the wallet.
4. Tap **Sign only, do not send**. The wallet shows the real Jupiter swap, you approve, and Aisle confirms it was signed. Nothing moved.
5. With USDC or SOL in the wallet on mainnet, **Buy now** sends it and links to Solscan.

**On devnet (the default):** tap **Get free devnet SOL**, then **Buy $10 of KO.dev**. The wallet signs a real devnet transaction, Solscan (devnet) shows it, and the **Basket** tab shows the position and its P&L. **Sell 50%** burns half and pays devnet SOL back.

## Screenshots

Real captures from a development build running on an Android emulator (Pixel 6 / API 35) against the local proxy with live CoinGecko data — prices are live, not mocked. The grey gear at top-right is the Expo dev-menu button of the dev build.

<table>
  <tr>
    <td align="center"><img src="docs/assets/screenshots/scan-result.jpg" width="250" alt="Scan result: Coca-Cola brand matched to KOx tokenized stock at $92.67"><br><b>1. Scan → receipt.</b> Brand matched to its maker and Solana stock; the item lands on “Your shelf”.</td>
    <td align="center"><img src="docs/assets/screenshots/stock.jpg" width="250" alt="KOx stock page: $92.67, 7D chart, pool gap card"><br><b>2. Stock page.</b> 7D chart, INR conversion, and the pool-vs-CoinGecko gap (+3.2% while US markets are closed).</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/screenshots/buy.jpg" width="250" alt="Buy sheet: pay with USDC, SOL or SKR, Jupiter quote estimate and price impact"><br><b>3. Buy sheet.</b> Pay token (USDC/SOL/SKR), live Jupiter estimate, price impact and pool-depth note before signing.</td>
    <td align="center"><img src="docs/assets/screenshots/market.jpg" width="250" alt="Market list: 644 tokenized stocks on Solana with live prices"><br><b>4. Market.</b> All 644 tokenized stocks that have a Solana mint, with search and Top/Gainers/Losers/Most-traded sorting.</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/assets/screenshots/signed.jpg" width="250" alt="Sign-only success: the buy swap was signed by the wallet and discarded, nothing moved"><br><b>5. Sign-only, verified.</b> Connected to the Solana Mobile Fake Wallet, read live balances (0 USDC), and signed the exact Jupiter swap — then discarded it.</td>
    <td align="center"><img src="docs/assets/screenshots/alert.jpg" width="250" alt="Price alert card with quick levels and a custom price input"><br><b>6. Price alerts.</b> Quick ±5%/±10% levels or a custom price; alerts persist on-device and check in the background.</td>
  </tr>
</table>

Also verified live on the emulator: the full wallet flow with the Solana Mobile Fake Wallet (authorize → live balance reads → Jupiter quote → sign-only signature → “Signed by your wallet”), price-alert creation (“At or below $88.44 — Waiting”), latest-trades list, Market search filtering, Basket/Settings tabs, shelf persistence across app restarts, and the honest no-wallet error state when no Mobile Wallet Adapter wallet is installed.

## Architecture

![Aisle system architecture](docs/assets/architecture.png)

_Source: [`docs/assets/architecture.svg`](docs/assets/architecture.svg) (rendered to PNG alongside it). Deep dive with sequence diagrams: [`docs/architecture.md`](docs/architecture.md)._

```mermaid
flowchart LR
    U[User · Seeker / Android] --> A[Aisle app<br/>Expo · React Native]
    A -->|connect · signAndSendTransaction| W[Wallet app<br/>Mobile Wallet Adapter]
    W -->|signed tx| S[Solana mainnet<br/>@solana/kit]
    A -->|RPC reads: balances · SGT · .skr| S
    A -->|HTTPS /v1/*<br/>EXPO_PUBLIC_AISLE_API| P[Cloudflare Worker<br/>proxy/ — holds CoinGecko key]
    P --> CG[CoinGecko RWA + Onchain APIs]
    P --> OFF[Open Food Facts]
    P --> J[Jupiter quote / swap]
```

**Request lifecycle.** The app never talks to CoinGecko, Open Food Facts or Jupiter directly for market data. It calls the Worker, which (1) coalesces concurrent identical requests per isolate, (2) serves memory-cache hits (20 s – 24 h depending on the endpoint) or **stale** data with a `cached` flag, (3) joins CoinGecko's RWA list to issuers' token lists on ticker+suffix to find each stock's Solana mint, and (4) returns small flat JSON — `{ data, source, fetchedAt, cached }` — so the phone does no heavy joining. Swap transactions are the one exception to "the phone only reads": the Worker passes Jupiter's quote through, the app builds the buy sheet, the wallet signs, and the signed transaction lands on Solana mainnet.

**Why a proxy at all?** Three reasons judges can verify in [`proxy/src/index.ts`](proxy/src/index.ts): the CoinGecko key never ships in an APK (anyone can extract it), one cold `/v1/stocks` is up to ~9 upstream CoinGecko calls that belong server-side, and per-endpoint caching/serve-stale keeps the app fast and friendly to CoinGecko's rate limits.

## Architecture gallery (rendered)

The system diagram above is the map; these five rendered diagrams (SVG sources beside the PNGs in `docs/assets/`, same emerald style) zoom into the flows judges most often probe. Text companion: [`docs/architecture.md`](docs/architecture.md).

### Scan → stock

![Scan flow: camera barcode → Open Food Facts → 28-company brand map → CoinGecko mint join → stock detail with pool gap → receipt](docs/assets/arch-scan-flow.png)

### Inside the Worker

![Worker internals: app request → memory cache → Workers Cache API → in-flight coalescing → serve-stale → CoinGecko/Open Food Facts/Jupiter upstreams](docs/assets/arch-proxy-cache.png)

### Two trade flows

![Two trade flows: mainnet Jupiter buy/sell/sign-only versus devnet treasury-signed buy and sell, both ending in one Mobile Wallet Adapter signature](docs/assets/arch-trade-flows.png)

### App map

![App map: Expo Router screens over feature modules, with TanStack Query, Nanostores and MMKV state, Seeker/SKR surface and native phone capabilities](docs/assets/arch-app-map.png)

### Testing & proof

![Testing pipeline: 9 app logic tests, 52 proxy Vitest tests, typecheck and lint, CI with app and proxy jobs, devnet end-to-end and emulator screenshots](docs/assets/arch-testing-ci.png)

```mermaid
sequenceDiagram
    actor U as User with product in hand
    participant A as Aisle app
    participant P as Worker proxy
    participant O as Open Food Facts
    participant C as CoinGecko RWA + Onchain
    participant W as Wallet via MWA
    participant S as Solana
    U->>A: scan barcode or type brand
    A->>P: GET /v1/scan/:barcode
    P->>O: product by barcode
    O-->>P: name, brands, owner
    P->>P: brand map (whole-word, longest wins)
    P->>C: /rwas/markets + issuers (mint join, 6 h)
    P-->>A: product, company, confidence, stockId
    A->>P: GET /v1/quote then POST /v1/swap
    P-->>A: Jupiter swapTransaction (base64)
    A->>W: signAndSendTransaction
    W->>S: signed swap settles
    S-->>A: signature, Solscan link
```

## How CoinGecko API is used

CoinGecko data is the product: without it there is no stock list, no price, no liquidity check and no basket value. The Worker uses **both** CoinGecko surfaces — the RWA (real-world asset) API for what a stock _is_, and the Onchain API for how its Solana token _trades_.

| App screen                                             | Proxy endpoint                         | CoinGecko endpoint                                                                                     |
| ------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Market list, scan result                               | `GET /v1/stocks?q=`                    | RWA list with market data (`/rwas/markets?asset_type=stock`) + RWA issuers (`/rwas/issuers/{id}`)      |
| Which Solana token to trade                            | `GET /v1/stocks`, `GET /v1/stocks/:id` | RWA by ID with `tokens=true`; issuer token lists joined on ticker + suffix (`x` xStocks, `on` Ondo, …) |
| Stock price, tokenized market data, 7d sparkline       | `GET /v1/stocks/:id`                   | `/rwas/{id}?tokenized_market_data=true&sparkline=true`                                                 |
| Liquidity card, pool-vs-CoinGecko gap, stale-pool flag | `GET /v1/stocks/:id`                   | Onchain top pools by token address (`/networks/solana/tokens/{mint}/pools`)                            |
| Chart 1D/7D/30D                                        | `GET /v1/stocks/:id/chart`             | Onchain pool OHLCV                                                                                     |
| Latest trades, buys vs sells                           | `GET /v1/stocks/:id/trades`            | Onchain pool trades                                                                                    |
| Basket value + P&L                                     | `GET /v1/wallet/:address`              | Onchain wallet balances + wallet PnL (paid key), joined with RWA prices; Solana RPC fallback           |
| Local-currency price                                   | `GET /v1/fiat?vs=inr,eur`              | Simple price (`/simple/price`)                                                                         |
| Price alerts                                           | `GET /v1/stocks`                       | RWA list with market data                                                                              |

Details worth a judge's eye:

- **Mint resolution is a join, done once per 6 h**, not one detail call per stock — issuers list tokens by address without naming the stock, so the Worker joins on ticker + issuer suffix, preferring xStocks, then Ondo, then any other Solana token. The detail endpoint reads tokens from `/rwas/{id}` itself and never relies on the join.
- **Stale-pool guard:** if a pool traded < $500 in 24 h, holds < $5,000, or sits > 25 % from CoinGecko's stock price, the app says so (`poolStale`, `gapPct: null`) instead of charting a dead pool. Small positive gaps on dividend payers (e.g. KOx ×1.027) are structural — xStocks tokens carry reinvested dividends — and are documented in [`proxy/README.md`](proxy/README.md).
- **Caching:** stocks 5 min, stock detail 60 s, chart 5 min, trades 20 s, scan 24 h, issuers 6 h. Errors and "not found" are never cached; stale data is served while a refresh fails.
- **Attribution:** "Data provided by CoinGecko" is shown on every screen that displays the data, linked to CoinGecko (`src/features/aisle/ui/attribution.tsx`).

Other data: product names/makers from Open Food Facts (open data); swap routes from Jupiter.

## How Solana Mobile is used

- Scaffolded with `npx solana-mobile@latest create` from the official **`expo-kit-wallet`** template.
- **Mobile Wallet Adapter** via `@wallet-ui/react-native-kit`: connect, `signAndSendTransaction` for the Jupiter swap, `signTransaction` for the sign-only check, plus sign-in and sign-message under Settings → Wallet test actions.
- Transactions decoded and handled with **`@solana/kit`** (`src/features/cluster/`, `src/features/wallet/`).
- **SKR as a pay token**: the buy sheet quotes and swaps SKR straight into the stock token — the Seeker token is a first-class way to pay, not a demo balance.
- **Seeker Genesis Token** check (`@solana-mobile/skr-genesis-token`) and **`.skr` names** (`@solana-mobile/skr-domain`) on the wallet card.
- Native Android app via Expo Router + React Native. It is not a wrapped web app — camera, haptics, notifications and background tasks are all native modules.

## Hackathon judging map — "Long Tail: Seeker Mobile Apps with CoinGecko Data"

Built for the **Long Tail** track (CoinGecko API × Solana Mobile × Superteam, December 2026). How Aisle maps to what this track exists to reward:

| Track theme | How Aisle answers it | Proof to click |
| --- | --- | --- |
| **CoinGecko data, used deeply** | Both CoinGecko surfaces end-to-end: RWA API for what a stock *is* (list, issuers, detail, tokenized market data, sparkline) and Onchain API for how its token *trades* (pools, OHLCV, trades, wallet balances + PnL), plus `/simple/price` for fiat and SOL pricing. Mint resolution is a real join (ticker + issuer suffix, xStocks→Ondo preference), not a hardcoded list. | [How CoinGecko API is used](#how-coingecko-api-is-used) · [`proxy/src/lib.ts`](proxy/src/lib.ts) · [`proxy/README.md`](proxy/README.md) |
| **Solana Mobile / Seeker-native** | Scaffolded from the official `expo-kit-wallet` template; MWA connect/sign/sign-only/SIWS via `@wallet-ui/react-native-kit`; `@solana/kit` transaction handling; **SKR as a pay token**, Seeker Genesis Token verification, `.skr` domains. | [How Solana Mobile is used](#how-solana-mobile-is-used) · [`src/features/wallet/`](src/features/wallet/) · [`src/features/stock/buy.ts`](src/features/stock/buy.ts) |
| **Long-tail, real-world use** | Starts from an everyday product barcode (Open Food Facts + a 28-company brand map verified against the live RWA list) instead of a ticker list — "buy what you know" for users outside US brokerage reach, priced in their own currency by timezone. | [The problem](#the-problem) · [Scan → stock diagram](docs/assets/arch-scan-flow.png) · screenshots 1–2 |
| **Working, verifiable product** | Full loop ships: scan → stock → buy/sell (mainnet Jupiter **and** real devnet txs) → basket P&L → background price alerts. 61 tests, CI on every push, devnet buy+sell confirmed on-chain, sign-only flow works with an empty wallet. | [Tests & CI](#tests--ci) · [Devnet e2e](#devnet-end-to-end) · [For judges](#for-judges-the-wallet-flow-in-one-minute) |
| **Sound engineering** | Key-holding Worker (no secret in the APK), layered cache with serve-stale and request coalescing, stale-pool guard instead of misleading charts, exact BigInt money math, honest "no match" instead of guesses. | [Security & privacy](#security--privacy) · [Architecture gallery](#architecture-gallery-rendered) |

### Judge's verification checklist

Every row runs in minutes. *Pass signal* is what success looks like.

| Do this | Pass signal |
| --- | --- |
| `curl https://aisle-api.adoranto737.workers.dev/health` | `{"ok":true,"keyed":true}` — the live key-holding Worker is up |
| `curl …/v1/stocks` twice | second response has `cached:true` in the envelope; same shape `{data, source, fetchedAt, cached}` |
| `pnpm test` (repo root) | **9/9** app logic tests pass |
| `cd proxy && pnpm test` | **52/52** Vitest tests pass, no network used |
| `pnpm typecheck && pnpm lint:check` | 0 errors / 0 warnings |
| Open [`docs/assets/screenshots/`](docs/assets/screenshots/) | 6 real emulator captures against live CoinGecko data (scan, stock+gap, buy sheet, market, sign-only, alerts) |
| Install APK + Fake Wallet, run the [1-minute flow](#for-judges-the-wallet-flow-in-one-minute) | sign-only completes with an empty wallet; devnet buy shows on Solscan (devnet) and in Basket with P&L |
| Read [`proxy/src/devnet.ts`](proxy/src/devnet.ts) + `proxy/scripts/devnet-e2e.ts` | one-tx buy/sell builders; treasury signs, wallet is fee payer — both legs atomic |

## Try it in 2 minutes (no wallet needed)

```bash
curl -s https://aisle-api.adoranto737.workers.dev/health        # {"ok":true,"keyed":true}
curl -s "https://aisle-api.adoranto737.workers.dev/v1/match?q=coca%20cola"   # brand → KOx stock, live
pnpm test && pnpm typecheck && pnpm lint:check                  # app: 9 tests + types + lint
cd proxy && pnpm test                                           # proxy: 52 tests, no network
```

Then run the app locally (see [Setup](#setup)) or install the [latest APK](https://github.com/LSUDOKO/aisle/releases/latest).

## Tech stack

| Layer       | Choice                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| App         | Expo 58 · React Native 0.88 · React 19 · Expo Router · TypeScript (strict)                                                                        |
| Styling/UI  | Tailwind CSS 4 via Uniwind · HeroUI Native · Space Grotesk + JetBrains Mono · Reanimated                                                          |
| State/data  | TanStack Query · Nanostores · react-native-mmkv (alerts, RPC response cache)                                                                      |
| Solana      | `@solana/kit` · `@solana/kit-plugin-rpc` · `@solana-mobile/skr-domain` · `@solana-mobile/skr-genesis-token` · `@wallet-ui/react-native-kit` (MWA) |
| Proxy       | Cloudflare Worker · TypeScript, zero runtime dependencies · Wrangler                                                                              |
| Market data | CoinGecko RWA API + CoinGecko Onchain API (key server-side) · Open Food Facts · Jupiter swap API                                                  |
| Tests/CI    | Node test runner (app logic) · Vitest (proxy) · GitHub Actions (typecheck + lint + tests on every push/PR)                                        |

## Repo map

```
src/app/            Expo Router screens: Scan (index), Market + [id], Basket + activity, Settings/cluster, Tools/wallet-actions
src/features/
  aisle/            API client, formatting, queries, storage, attribution + receipt UI kit
  scan/             Camera scanner, shelf/receipt results
  market/ stock/    Market list + sorting · stock page, chart, buy/sell sheets, affordability math
  basket/ alerts/   Holdings/P&L view · alert engine (due-alerts) + background task + notifications
  wallet/ tools/    MWA connect/sign flows, SGT + .skr hooks · wallet test actions (sign-in/message/tx)
  cluster/ core/ shell/  RPC/cluster providers + MMKV cache · app providers · fonts/theme/header
proxy/              Cloudflare Worker (aisle-api): src/index.ts (router+cache), src/brands.ts (28-company brand map), src/lib.ts
tests/              App logic tests (formatting, alerts, afford/sell math) — node --test
docs/assets/        Logo lockups + rendered architecture diagrams: architecture + arch-{scan-flow,proxy-cache,trade-flows,app-map,testing-ci} (SVG sources beside the PNGs) + screenshots/
docs/art/           Anidoodle source that drew the banner (see Credits)
store/              Play-ready banner 1200×600 + OG card 1200×630
assets/             App icon set (aisle-icon.svg is the source mark) + splash/favicon
```

## Setup

Requirements: Node 22+, pnpm, JDK 17 or 21, Android SDK with an emulator or a device, and a Mobile Wallet Adapter wallet (or the Solana Mobile Fake Wallet on an emulator).

```bash
pnpm install

# 1. Run the proxy (works keyless on CoinGecko's public rate limit; a free demo key is more comfortable)
cd proxy
pnpm install
pnpm exec wrangler dev --port 8787

# 2. Run the app against it (10.0.2.2 = the host machine as seen from the Android emulator)
cd ..
cp .env.example .env        # then set EXPO_PUBLIC_AISLE_API=http://10.0.2.2:8787
pnpm run android
```

To use your own CoinGecko key, set it on the Worker only — never in the app:

```bash
cd proxy
pnpm exec wrangler secret put COINGECKO_API_KEY        # paid: pro-api.coingecko.com
pnpm exec wrangler secret put COINGECKO_DEMO_API_KEY   # demo: api.coingecko.com
pnpm exec wrangler secret put JUPITER_API_KEY          # optional: api.jup.ag instead of lite-api
pnpm exec wrangler secret put SOLANA_RPC_URL           # recommended for the RPC wallet fallback
pnpm exec wrangler deploy
```

| Env var                                        | Where                       | Purpose                                                                                                        |
| ---------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_AISLE_API`                        | app (`.env`)                | Worker base URL. Defaults to the deployed `aisle-api.adoranto737.workers.dev` (`src/features/aisle/api.ts:2`). |
| `COINGECKO_API_KEY` / `COINGECKO_DEMO_API_KEY` | Worker secret               | CoinGecko access; paid key unlocks Onchain wallet balances/P&L (Analyst plan+).                                |
| `JUPITER_API_KEY`                              | Worker secret (optional)    | Jupiter pro host instead of the lite host.                                                                     |
| `SOLANA_RPC_URL`                               | Worker secret (recommended) | Wallet-balance RPC fallback. Cloudflare IPs are blocked by the default public RPC, so set a provider URL.      |

Release APK:

```bash
pnpm run android:build
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

## Tests & CI

Every check below runs on each push and pull request to `main` (`.github/workflows/ci.yml`, two jobs: **app** and **proxy**). The badge at the top shows the latest run.

```bash
pnpm typecheck && pnpm lint:check && pnpm test   # app: tsc, expo lint, 9 logic tests
cd proxy && pnpm test                            # proxy: 52 Vitest tests, no network
```

### Results (15 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| App types | `pnpm typecheck` | pass, 0 errors |
| App lint | `pnpm lint:check` | pass, 0 warnings |
| App formatting | `npx prettier --check src` | pass |
| App logic | `pnpm test` (node:test) | **9 / 9 pass** |
| Proxy types | `cd proxy && npx tsc --noEmit` | pass |
| Proxy | `cd proxy && pnpm test` (Vitest) | **52 / 52 pass** in 3 files |
| Android bundle | `npx expo export --platform android` | builds |
| Devnet on chain | `proxy/scripts/devnet-e2e.ts` | buy and sell confirmed on Solana devnet |

### App logic tests (`tests/logic.test.mjs`)

| Test | What it proves |
| --- | --- |
| alert fires only when its price is crossed | above / below alerts trigger at the right side of the level |
| alert never fires twice or on a missing price | fired alerts stay quiet; no price means no alert |
| alert text names the direction | notification title says "rose above" / "fell below" |
| money and percent formatting | USD, local currency and signed percents render as expected |
| liquidity note warns on thin pools | order size vs pool depth warning |
| buy needs the pay token and SOL for the fee | no buy is offered the wallet cannot pay for |
| sell amount is an exact share of the raw balance | 25/50/100 % computed in integer units, safe above 2^53 |
| sell amount is zero when there is nothing to sell | no empty sell |
| sell needs the tokens and SOL for the fee | fee reserve checked before a sell |

### Proxy tests (`proxy/test/*.test.ts`)

| Area | Tests | What they cover |
| --- | --- | --- |
| Input validation | 3 | barcodes (8 to 14 digits), Solana addresses, CoinGecko ids |
| Stock list from CoinGecko `/rwas` | 7 | normalising market rows, Solana-only mints, issuer preference, search, grouping mints for the wallet join |
| Pools and price gap | 5 | deepest GeckoTerminal pool, quote-side price, pool vs CoinGecko gap |
| Stale-pool rule | 5 | thin volume, thin liquidity, >25 % drift flag the pool instead of a misleading chart |
| Movers | 3 | gainers, losers, most traded; ignores illiquid moves |
| Wallet holdings and P&L | 4 | CoinGecko on-chain balances, average buy price, P&L per mint |
| Caching | 5 | in-flight de-duplication, serve-stale window, only upstream errors served stale |
| Brand matching | 12 | barcode product to listed company (accents, whole words, longest keyword, owner field, everyday words) |
| Devnet pricing | 5 | dollars to shares and lamports, sells rounded down, a round trip never pays out more than came in, 32-byte seeds |
| Devnet transaction | 3 | wallet is fee payer, treasury signs and the wallet slot is empty; buy = create account + SOL transfer + mint, sell = burn + SOL back; mint address derivation |

### Devnet end-to-end

`proxy/scripts/devnet-e2e.ts` builds a buy and a sell with the same code the Worker runs, signs the wallet half with a test key and sends both to devnet. Both confirm. On the phone the same flow is signed by the wallet over Mobile Wallet Adapter (see [Demo recordings](#demo-recordings)).

```bash
cd proxy
npx tsx scripts/devnet-mints.ts <treasury.json>          # create the devnet stock mints (idempotent)
npx tsx scripts/devnet-e2e.ts <treasury.json> <wallet.json>
```

## Security & privacy

- **No API key in the APK.** All CoinGecko/Jupiter keys are Worker secrets; `EXPO_PUBLIC_AISLE_API` is the only app env var and it holds a URL, not a credential.
- **No seed phrase, ever.** Keys stay in the wallet app; Aisle only receives signatures over the exact transaction the user reviewed.
- **On-device by default.** Price alerts live in MMKV on the phone; the camera frames are processed locally and only the barcode string leaves the device (to look up the product name).
- **Fail-safe money math.** Sell amounts are computed in raw integer units (`percentOfRaw` tests cover >2⁵³ balances) and affordability checks reserve SOL for fees before any buy is offered.

## Troubleshooting

| Symptom | Check | Fix |
| --- | --- | --- |
| App builds but shows connection errors | `EXPO_PUBLIC_AISLE_API` in `.env` | emulator must use `http://10.0.2.2:8787` (host), a device your LAN IP or the deployed Worker URL (default) |
| Market list empty / 502 | Worker health + upstream | `curl …/health`; a 502 with `cached` data is serve-stale working — wait for the CoinGecko rate limit to clear |
| "No wallet installed" | an MWA wallet app present? | on an emulator install the Solana Mobile **Fake Wallet**; sign-only then works with an empty wallet |
| Buy button unavailable | affordability check | needs the pay token balance **and** SOL reserved for fees (`canAfford`); top up SOL first |
| Devnet trade refused ("not set up") | Worker treasury secret | `DEVNET_TREASURY_KEY` unset → `/v1/devnet` returns `ready:false`; set the secret (see Setup) |
| Wallet balances empty on RPC path | `SOLANA_RPC_URL` | Cloudflare IPs are 403'd by the public RPC — set a provider RPC URL secret (see [`proxy/README.md`](proxy/README.md)) |
| Stock page says pool is stale | the guard, by design | volume < $500/24h, liquidity < $5k, or >25% drift — chart/trades need a healthier pool; detail still shows CoinGecko price |
| Scan finds no match | brand map coverage | honest no-match for unlisted brands; try the typed-brand path (`/v1/match`) or Market search |

## Limitations & honest gaps

- **Tokenized stocks are third-party tokens** (xStocks, Ondo, …), not shares held in your name; not offered to US persons; prices can drift from the underlying share when US markets are closed. Aisle shows that drift on every stock page. Nothing in the app is financial advice.
- **Devnet tokens stand in for the stocks.** Tokenized stocks don't exist on devnet, so the devnet flow mints Aisle demo tokens (6 decimals, worthless) at CoinGecko prices from a treasury the Worker holds. The mainnet flow trades the real tokens through Jupiter.
- **Brand map is curated** (`proxy/src/brands.ts`, 28 companies, ids verified against the live RWA list on 2026-12-13). An unlisted brand honestly answers "no match" rather than guessing a wrong stock.
- **No home-screen widget** (deliberately cut to finish the core loop well).
- **Demo video** is on the [v1.1.0 release](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0); the screenshots below are real captures from the running app (see [Screenshots](#screenshots)).

## Roadmap

1. Home-screen widget (top holding + alert state) — the one planned feature not yet built.
2. Grow the brand map from real scans (every "no match" with a known product is a candidate, reviewed against the live RWA list).
3. Recurring buys ("$5 of KO every payday") once the one-off swap flow has battle-tested volume behind it.
4. Portfolio history chart from CoinGecko wallet PnL series.

## Submission checklist

- [x] Track fit written up: [Hackathon judging map](#hackathon-judging-map--long-tail-seeker-mobile-apps-with-coingecko-data) (CoinGecko × Solana Mobile, Long Tail)
- [x] Live API serving real CoinGecko data: `aisle-api.adoranto737.workers.dev` (`/health` → keyed)
- [x] 61 tests green in CI (9 app + 52 proxy), typecheck + lint clean, badge at the top
- [x] Real screenshots from the running app (`docs/assets/screenshots/`), prices live not mocked
- [x] Devnet buy+sell confirmed on-chain (`proxy/scripts/devnet-e2e.ts`); sign-only verified with Fake Wallet
- [x] Release APK linked at the top (arm64-v8a + x86_64)
- [x] CoinGecko attribution on every data screen; Apache-2.0 licence
- [x] Demo video uploaded and linked in the top table

## Credits

- **Market data:** [CoinGecko](https://www.coingecko.com) RWA + Onchain APIs — the track's data layer, used end-to-end (list → detail → pools → OHLCV → trades → wallet PnL).
- **Product data:** [Open Food Facts](https://world.openfoodfacts.org) (open data, ODbL).
- **Swaps:** [Jupiter](https://jup.ag) quote/swap APIs. **Tokens:** tokenized stocks by xStocks, Ondo, Backpack, Securitize, PreStocks and peers.
- **Solana Mobile:** scaffolded from the official `expo-kit-wallet` template; MWA via `@wallet-ui/react-native-kit`.
- **Banner art:** drawn entirely in code with the [Anidoodle](https://github.com/alexgreensh/anidoodle) still workflow — source in [`docs/art/aisleHero.ts`](docs/art/aisleHero.ts), reproducible via `node tools/still.mjs aisleHero --scale 2` in an Anidoodle project. Logo bars are lifted from `assets/aisle-icon.svg`.

## License

Apache-2.0, as in the template. See [LICENSE](LICENSE).
