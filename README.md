# Aisle

<p align="center"><img src="store/banner-1200x600.png" alt="Aisle: scan what you buy, own who makes it" width="720"></p>

**Scan what you buy. Own who makes it.**

Aisle is a native Android app for the Solana Seeker. Point the camera at the barcode of anything on a shop shelf. Aisle
tells you which listed company makes it, shows that company's tokenized stock on Solana with live CoinGecko data, and
lets you buy a few dollars of it with one signature in your wallet.

Built for the **Long Tail: Seeker Mobile Apps with CoinGecko Data** track (CoinGecko API × Solana Mobile × Superteam,
December 2026). Everything in this repo was built during the hackathon, starting 13 Dec 2026.

|                |                                                                                   |
| -------------- | --------------------------------------------------------------------------------- |
| **APK**        | See [Releases](../../releases/latest) (arm64-v8a + x86_64)                        |
| **Demo video** | _link added at submission_                                                        |
| **Network**    | Solana **mainnet** (tokenized stocks only exist there)                            |
| **API**        | A Cloudflare Worker in [`proxy/`](proxy). It holds the CoinGecko key, not the app |

## The problem

A person in India, Nigeria or Brazil uses Coca-Cola, Gillette and an iPhone every day and cannot easily own a share of
any of them: a US brokerage account is slow, costly or closed to them. Tokenized stocks on Solana removed that barrier
in 2026, but they sit in a token list of tickers that means nothing to someone who has never traded.

Aisle starts from the thing in your hand instead of from a ticker. "Buy what you know", made literal.

## Why it only makes sense on a phone

- **The camera is the search box.** You are in the shop with the product in your hand. Aisle reads EAN and UPC
  barcodes, finds the product and its maker, and matches the maker to a listed company.
- **Price alerts that reach you.** Set a price on any stock. Aisle checks every minute while the Market tab is open and
  about every 15 minutes in the background (Android decides the exact timing) and sends a notification that opens
  that stock.
- **Your own money.** The phone's time zone picks your currency, so a share price is also shown in rupees, naira or
  reais.
- **Haptics** confirm a scan, a quote choice and a signed swap.
- **Your wallet is already on the phone.** Connect and sign through Mobile Wallet Adapter, with no seed phrase typed
  into a website.

## What works today

- Scan a barcode (or type a brand or barcode) and get the maker and its stock.
- Scan a QR code holding a token address to open that stock directly.
- Market list of every tokenized stock that has a Solana token, with search and Top / Gainers / Losers / Most traded.
- Stock page: price, 24h change, chart (1D / 7D / 30D), the token's pool price against CoinGecko's aggregate price
  for the asset, pool liquidity, 24h volume, buys against sells, latest trades. A pool with no trades in 24 hours is
  flagged as stale instead of showing a misleading gap.
- Buy with USDC, SOL or **SKR** (the Seeker's own token) through a Jupiter swap, signed and sent with Mobile Wallet
  Adapter. The sheet shows the estimated shares, price impact and how big your order is against the pool.
- Sell 25 / 50 / 100 % of a holding back to USDC through the same swap flow.
- **Sign only**: asks the wallet to sign the exact swap and then discards it. Nothing moves, so the full connect and
  sign flow works with an empty wallet or the Fake Wallet.
- Basket: the tokenized stocks in your wallet, valued in dollars and in your currency, with profit or loss against
  your average buy price where CoinGecko has your wallet's trades.
- Seeker Genesis Token check ("Seeker verified") and `.skr` name on the wallet card.
- Price alerts with local notifications.

Not built: a home-screen widget.

## How CoinGecko API is used

CoinGecko data is the product: without it there is no list of stocks, no price, no liquidity check and no basket
value. The app never calls CoinGecko directly. It calls the Worker in [`proxy/`](proxy), which adds the API key.

| App screen                   | Proxy endpoint              | CoinGecko endpoint                                             |
| ---------------------------- | --------------------------- | -------------------------------------------------------------- |
| Market list, scan result     | `GET /v1/stocks`            | RWA list with market data (`/rwas/markets?asset_type=stock`)   |
| Which Solana token to trade  | `GET /v1/stocks`, `/:id`    | RWA data by ID (`/rwas/{id}?tokens=true`), RWA issuers         |
| Stock page price and 7d line | `GET /v1/stocks/:id`        | RWA data by ID with `tokenized_market_data` and `sparkline`    |
| Liquidity card, token gap    | `GET /v1/stocks/:id`        | Onchain: top pools by token address                            |
| Chart                        | `GET /v1/stocks/:id/chart`  | Onchain: pool OHLCV                                            |
| Latest trades                | `GET /v1/stocks/:id/trades` | Onchain: pool trades                                           |
| Basket value and PnL         | `GET /v1/wallet/:address`   | Onchain wallet balances and wallet PnL, joined with RWA prices |
| Price in your currency       | `GET /v1/fiat`              | Simple price (`/simple/price`)                                 |
| Price alerts                 | `GET /v1/stocks`            | RWA list with market data                                      |

"Data provided by CoinGecko" is shown on every screen that shows the data, linked to CoinGecko.

Other data: product names and makers come from Open Food Facts (open data). Swap routes come from Jupiter.

## How Solana Mobile is used

- Scaffolded with `npx solana-mobile@latest create` from the official **`expo-kit-wallet`** template.
- **Mobile Wallet Adapter** through `@wallet-ui/react-native-kit`: connect, `signAndSendTransaction` for the Jupiter
  swap, `signTransaction` for the sign-only check, plus sign-in and sign-message under Settings → Wallet test actions.
- Transactions are decoded and handled with `@solana/kit`.
- **SKR** as a way to pay: the buy sheet quotes and swaps SKR straight into the stock token.
- **Seeker Genesis Token** check (`@solana-mobile/skr-genesis-token`) and **.skr names**
  (`@solana-mobile/skr-domain`) on the wallet card.
- Native Android app (Expo + React Native). It is not a wrapped web app.

## For judges: the wallet flow in one minute

1. Install the APK and a wallet. On an emulator, install the Solana Mobile Fake Wallet.
2. Open Aisle. Type `coca cola` (or scan a can) on the Scan tab, then tap **See the stock**.
3. Scroll to **Buy**, tap **Connect wallet to buy** and approve in the wallet.
4. Tap **Sign only, do not send**. The wallet shows the real Jupiter swap, you approve, and Aisle confirms it was
   signed. With USDC or SOL in the wallet on mainnet, **Buy now** sends it and links to Solscan.

## Setup

Requirements: Node 22+, pnpm, JDK 17 or 21, Android SDK with an emulator or a device, a Mobile Wallet Adapter wallet.

```bash
pnpm install

# 1. Run the proxy (works without a key on CoinGecko's public rate limit)
cd proxy
pnpm install
pnpm exec wrangler dev --port 8787

# 2. Run the app against it (10.0.2.2 is the host machine from the Android emulator)
cd ..
cp .env.example .env        # then set EXPO_PUBLIC_AISLE_API=http://10.0.2.2:8787
pnpm run android
```

To use your CoinGecko key, set it on the Worker only: `pnpm exec wrangler secret put COINGECKO_API_KEY` in `proxy/`.
No key is ever bundled in the APK or committed here. See [`proxy/README.md`](proxy/README.md).

Checks:

```bash
pnpm typecheck && pnpm lint:check && pnpm test     # app
cd proxy && pnpm test                              # proxy
```

Release APK:

```bash
pnpm run android:build
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

## Screenshots

_Added with the release._

## A note on tokenized stocks

Tokenized stocks are issued by third parties (for example xStocks and Ondo). Holding one is not the same as holding
the share in your own name, they are not offered to US persons, and prices can drift from the underlying share when
US markets are closed. Aisle shows that drift on every stock page. Nothing in the app is financial advice.

## License

Apache-2.0, as in the template. See [LICENSE](LICENSE).
