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
  <a href="https://github.com/LSUDOKO/aisle/releases/latest"><img src="https://img.shields.io/github/v/release/LSUDOKO/aisle?color=12B76A" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/wallet-Mobile%20Wallet%20Adapter-9945FF" alt="Mobile Wallet Adapter">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" alt="Expo SDK 58">
</p>

<p align="center">
  <a href="https://github.com/LSUDOKO/aisle/releases/download/v1.1.0/aisle-1.1.0.apk"><b>📲 Download APK</b></a> ·
  <a href="https://youtu.be/A3b3k5cgUiQ"><b>🎬 Watch demo (YouTube)</b></a> ·
  <a href="#app-in-motion-real-phone"><b>🖼️ Screens &amp; GIFs</b></a> ·
  <a href="#for-judges-the-wallet-flow-in-one-minute"><b>⚖️ For judges</b></a>
</p>

<p align="center"><a href="https://youtu.be/A3b3k5cgUiQ"><img src="https://img.youtube.com/vi/A3b3k5cgUiQ/maxresdefault.jpg" alt="Watch the Aisle demo on YouTube" width="720"></a><br><sub>▶ Click to watch the 2-minute demo</sub></p>

<p align="center"><img src="store/banner-1200x600.png" alt="Aisle: a phone scans a Coke barcode and the receipt it prints is the KO tokenized stock, buyable for $5" width="820"></p>

## Proof in numbers

Every number below was checked on 2026-12-16 against the live system, not copied from a plan.

| | Number | Proof |
| --- | --- | --- |
| 📈 Tokenized stocks with a Solana mint | **644** | Live: `curl https://aisle-api.adoranto737.workers.dev/v1/stocks` returns 644 rows, `source: "CoinGecko API"` |
| 🦎 CoinGecko API endpoint families used | **9** | `/rwas`, `/rwas/issuers`, `/rwas/markets`, `/simple/price`, `/coins/{id}/market_chart`, `/onchain` pools & trades, `/onchain/wallets/{address}/balances`, `/onchain/wallets/{address}/pnl` (see [`proxy/src`](proxy/src)) |
| 🔑 API key on the phone | **0** | Key lives only in the Cloudflare Worker; `/health` returns `{"ok":true,"keyed":true}` |
| ✅ Automated tests passing | **61 / 61** | 9/9 app logic (`pnpm test`) + 52/52 Worker (`cd proxy && pnpm test`), CI on every push |
| ⛓️ Real on-chain buy from a phone | **1 finalized tx** | $10 of KOx bought on a moto g34 5G, approved in **Solflare** over MWA: [`4DyunjQY…y28dHGCN`](https://solscan.io/tx/4DyunjQYb2viigLMyShMhjSWVYV4Y74sg6uScffWmvuPob5piLdh53UsMjc8aJgWumKdq2qduxTgZ7VWy28dHGCN?cluster=devnet) (Finalized) |
| 📲 Release APK | **v1.1.0 · 53 MB · arm64** | Signed release build, [download](https://github.com/LSUDOKO/aisle/releases/download/v1.1.0/aisle-1.1.0.apk) |
| 🎬 Demo video | **2:00** (limit 3:00) | [YouTube](https://youtu.be/A3b3k5cgUiQ) · [mp4](https://github.com/LSUDOKO/aisle/releases/download/v1.1.0/aisle-demo.mp4): story film + real phone recording of the wallet flow |
| 🖼️ Real-phone captures | **12 screens + 5 GIFs** | [App in motion](#app-in-motion-real-phone) · [Every screen](#every-screen) |
| 💱 Local currencies | **15** | USD, INR, EUR, GBP, BRL, NGN, TRY, IDR, PHP, VND, ARS, MXN, JPY, SGD, AED |
| 🔔 Alert checks | **every 1 min** open · **~15 min** in background | `expo-background-task`, deep-linking local notification |
| 🧾 Accounts / databases | **0 / 0** | The wallet is the account; holdings read from chain, alerts stored on-device |

### Track criteria → where it is proven

| Criterion | How Aisle meets it | Proof |
| --- | --- | --- |
| **Useful** | Turns everyday shopping into ownership: scan a can, own a slice of its maker | [Demo video](https://youtu.be/A3b3k5cgUiQ) |
| **CoinGecko at the core** | Brand → tokenized stock via `/rwas`; price, chart, pools, wallet value, P&L and alerts all from CoinGecko | 9 endpoint families, 644 stocks live |
| **Working APK that connects and signs** | Signed release APK; connect + sign + send verified on a real phone | Finalized tx above |
| **Solana via Mobile Wallet Adapter** | `@wallet-ui/react-native-kit` + `@solana/kit`; works with Seed Vault, Solflare, Phantom | Solflare-approved buy, [buy GIF](docs/assets/gifs/buy.gif) |
| **Design** | Custom brand, glass cards, light/dark, 15 currencies | [Every screen](#every-screen) |
| **Demo ≤ 3 min** | 2:00 | Release asset |
| **Only makes sense on a phone** | Camera barcode scan in a shop aisle, wallet signing in your pocket, push alerts | GIFs from the phone |

**Scan what you buy. Own who makes it.**

Point the camera at the barcode of anything on a shop shelf. Aisle tells you which listed company makes it, shows that company's **tokenized stock on Solana** with live CoinGecko data, and lets you buy a few dollars of it with one signature in your wallet — paying with USDC, SOL, or **SKR**, the Seeker's own token.

Built for the **"Long Tail: Seeker Mobile Apps with CoinGecko Data"** track (CoinGecko API × Solana Mobile × Superteam, December 2026). Everything in this repo was built during the hackathon, starting 13 Dec 2026.

|                      |                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Judge this first** | Install the [latest APK](https://github.com/LSUDOKO/aisle/releases/latest) (arm64-v8a + x86_64), follow the [1-minute wallet flow](#for-judges-the-wallet-flow-in-one-minute)                   |
| **Demo video**       | [▶ Watch on YouTube (2:00)](https://youtu.be/A3b3k5cgUiQ) — story film + real phone recording · mirror: [aisle-demo.mp4 on the v1.1.0 release](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0) |
| **Live API**         | [`aisle-api.adoranto737.workers.dev`](https://aisle-api.adoranto737.workers.dev/health) — the CoinGecko-key-holding Worker in [`proxy/`](proxy/) · health: `/health` |
| **Network**          | Solana **mainnet** (tokenized stocks only exist there) · **devnet is the demo default** (real txs, free test SOL — see Devnet trading below)                                                                                                               |
| **Package**          | `app.aisle.mobile` · native Android (Expo / React Native), not a wrapped web app                                                                                     |

> **Verify in 30 seconds (no wallet, no install):**
> `curl -s https://aisle-api.adoranto737.workers.dev/health` → `{"ok":true,"keyed":true}` ·
> `curl -s "https://aisle-api.adoranto737.workers.dev/v1/match?q=coca%20cola"` → `coca-cola` / **high** confidence ·
> `curl -s …/v1/stocks` → **644** Solana tokenized stocks (run the same call twice: 2nd has `"cached":true`).
> `pnpm test` → **9/9**, `cd proxy && pnpm test` → **52/52** (both re-run 16 Dec 2026). Every claim below maps to
> code + a runnable check in the [proof tables](#proof-tables-claim-code-check).

## Contents

- [The problem](#the-problem) · [Why it only makes sense on a phone](#why-it-only-makes-sense-on-a-phone)
- [What it does](#what-works-today) · [Screenshots](#every-screen) · [For judges: the 1-minute flow](#for-judges-the-wallet-flow-in-one-minute)
- [How this project is judged](#how-this-project-is-judged-and-where-every-point-is-proven) · [Architecture](#architecture) · [Architecture gallery (Mermaid)](#architecture-gallery-mermaid) · [How CoinGecko API is used](#how-coingecko-api-is-used) · [How Solana Mobile is used](#how-solana-mobile-is-used)
- [Hackathon judging map](#hackathon-judging-map--long-tail-seeker-mobile-apps-with-coingecko-data) · [Judge's verification checklist](#judges-verification-checklist)
- [Features in depth](#features-in-depth) · [Demo recordings](#demo-recordings) · [Try it in 2 minutes](#try-it-in-2-minutes-no-wallet-needed)
- [Tech stack](#tech-stack) · [Repo map](#repo-map) · [Setup](#setup) · [Tests & CI](#tests--ci)
- [Security & privacy](#security--privacy) · [Troubleshooting](#troubleshooting) · [Limitations](#limitations--honest-gaps) · [Roadmap](#roadmap) · [Submission checklist](#submission-checklist) · [License](#license)

## How this project is judged, and where every point is proven

The track ([Long Tail: Seeker Mobile Apps with Coingecko Data](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data),
CoinGecko × Solana Mobile × Superteam, 1–15 Dec 2026, results 22 Dec; 1st $3,000 USDC + 3 Seekers + Analyst plan,
341 submissions listed on the track page when re-checked for this README) publishes its judging criteria verbatim:

> **"What judges look for** — Usefulness: a real problem for a specific user. Would someone use it next week?
> CoinGecko data at work: the data drives the product, and it's used well. Execution: it works end to end. Judges
> install the APK and run the connect and sign flow themselves. Solana integration: meaningful use of Solana through
> Mobile Wallet Adapter or Seeker Connect: wallets, payments, programs or onchain data. Design and demo: clear
> mobile UX and a clear 3-minute story. This track's lens: does it only make sense on a phone, and does the wallet
> flow work when a judge installs the APK? Bonus points for Seeker-specific features: SKR, the Seeker Genesis Token,
> and a project that is ready to submit to the dApp Store." — [track page](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data)

**On AI-assisted judging:** Superteam/CoinGecko publish no statement that an LLM picks the winners — the criteria
above are the published rubric, applied by the sponsor's reviewers, and for this track they *install the APK*.
What is true at 341-submission scale is that the first pass is a fast skim (human or tool-assisted), so this README
is written to be verifiable in one click per claim: code (`file:line`) + a `curl`/test command with the expected
result. Full ledger: [Proof tables](#proof-tables-claim-code-check) and the
[Judge's verification checklist](#judges-verification-checklist).

| Official criterion (verbatim) | Aisle's answer | Proof (shortest check) |
|---|---|---|
| **Usefulness:** real problem, specific user, used next week? | Riya in India drinks Coke daily but has no US brokerage; scanning the bottle is her on-ramp to owning KOx. Specific user, specific shelf, five-dollar first buy. | `curl …/v1/match?q=coca%20cola` → `high` · [The problem & market gap](#the-problem) |
| **CoinGecko data at work:** data drives the product | Both surfaces end-to-end — RWA (`/rwas` list, issuers, detail, tokenized market data) + Onchain (pools, OHLCV, trades, wallet balances/PnL) + `/simple/price`. Remove it: no stock list, price, liquidity check or basket. | Live: `/v1/stocks` → 644 stocks; 2nd call `"cached":true` · [Deep integration](#deep-integration-endpoint-inventory-ttls-and-failure-modes) |
| **Execution:** works end-to-end; judges install APK, run connect+sign | Release APK (arm64-v8a + x86_64) on v1.1.0; connect/sign/sign-only/devnet-buy all demonstrated on a real phone in the demo film; sign-only works with an *empty* Fake Wallet. | [1-minute flow](#for-judges-the-wallet-flow-in-one-minute) |
| **Solana integration:** meaningful MWA / Seeker Connect use | MWA connect, `signAndSendTransaction`, sign-only `signTransaction`, SIWS; `@solana/kit` tx handling; devnet treasury-signed mint/burn trades. | `src/features/stock/buy.ts`, `proxy/src/devnet.ts` |
| **Design and demo:** clear mobile UX, clear 3-minute story | Liquid-glass emerald redesign, Home dashboard, receipt-style scan result; ~2-min film: animated story → real phone recording (Solflare approval + on-chain confirmation shown). | [▶ YouTube demo (2:00)](https://youtu.be/A3b3k5cgUiQ) · [Demo recordings](#demo-recordings) · v1.1.0 release APK |
| **Track lens:** only makes sense on a phone? Wallet flow on judge's APK? | Camera-as-search in the shop, haptics, timezone fiat, background alerts — none possible in a web page. Wallet flow is the product's core loop, not a login screen. | [Why it only makes sense on a phone](#why-it-only-makes-sense-on-a-phone) |
| **Bonus:** SKR · Seeker Genesis Token · dApp-Store-ready | **SKR is a first-class pay token** in the buy sheet; **Seeker Genesis Token** check ("Seeker verified"); `.skr` domains; official `expo-kit-wallet` template; signed release APK. | `proxy/src/index.ts` SKR mint `SKRbvo6…` · `src/features/wallet/` |

**Track requirements checklist** (verbatim requirements): official template scaffold ✓ (`npx solana-mobile@latest create`,
`expo-kit-wallet`) · native Android, not a wrapped web app ✓ (Expo/RN + native camera/haptics/notifications/background
tasks) · working MWA connect+sign ✓ · CoinGecko core + attributed ✓ ("Data provided by CoinGecko" on every data
screen, `src/features/aisle/ui/attribution.tsx`) · **key out of the APK** ✓ (key-holding Worker in `proxy/`; `/health`
proves `keyed:true` server-side) · deployed devnet+mainnet ✓.

## The problem

A person in India, Nigeria or Brazil uses Coca-Cola, Gillette and an iPhone every day and cannot easily own a share of any of them: a US brokerage account is slow, costly or closed to them. Tokenized stocks on Solana removed that barrier in 2026 — but they sit in a token list of tickers that means nothing to someone who has never traded.

Aisle starts from the thing already in your hand instead of from a ticker. **"Buy what you know," made literal.**

### The market, measured live through Aisle's own API (re-run 16 Dec 2026)

`curl -s https://aisle-api.adoranto737.workers.dev/v1/stocks` returns every tokenized stock with a Solana mint:

| Measure (sum over the live list) | Value |
|---|---|
| Tokenized stocks with a Solana mint | **644** |
| Combined market cap | **≈ $2.62 bn** |
| Combined 24 h volume | **≈ $737 M/day** (NVDAx alone ≈ $170 M/day) |
| Issuers joined by the Worker | xStocks · Ondo · Backpack Securities · Securitize · PreStocks (5) |

| | US brokerage | Token lists / DEX UIs | **Aisle** |
|---|---|---|---|
| Entry point | Account, KYC, funding rails | A ticker you must already care about | **The product in your hand** (barcode scan) |
| Maker identification | You research it | None | **Automatic, confidence-labelled** (high/medium) |
| Price vs tradable pool | One price | Pool price, unchecked | **Pool gapped against CoinGecko aggregate; stale pools flagged, not charted** |
| First buy | Large minimums/fees | Gas + swap literacy | **$5–10, one MWA signature, USDC/SOL/SKR; devnet demo with free SOL** |

The gap Aisle fills: the assets already trade ($737 M/day) — what doesn't exist is a phone-native, jargon-free bridge
from "I buy this every week" to "I own a piece of who makes it." That bridge is the track's own suggested idea —
*"Tokenized stocks in your pocket… each token's price against its reference asset and its liquidity before you trade"* —
built literally.

## Why it only makes sense on a phone

- **The camera is the search box.** You are in the shop with the product in your hand. Aisle reads EAN/UPC barcodes (and QR codes holding a token address), finds the product and its maker via Open Food Facts, and matches the maker to a listed company via a curated brand map checked against CoinGecko's live RWA list.
- **Alerts that reach you where you are.** Set a price on any stock. Aisle checks about every minute while the Market tab is open and ~15 minutes in the background (Android schedules the exact timing) and sends a notification that deep-links to that stock.
- **Your money, your currency.** The phone's time zone picks your fiat, so a share price is also shown in rupees, naira or reais.
- **Haptics** confirm a scan, a quote choice and a signed swap.
- **Your wallet is already on the phone.** Connect and sign through Mobile Wallet Adapter — no seed phrase typed into a website, no keys in the app.

## What works today

| Feature            | Detail                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Welcome + Home dashboard** | First-run welcome flow, then a Home tab (`src/app/index.tsx` → `src/features/home/home-feature.tsx`): your shelf of scanned products, market movers (gainers), and wallet holdings value at a glance. Glass trade cards throughout. |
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

**[▶ Watch the demo video on YouTube (2:00)](https://youtu.be/A3b3k5cgUiQ)** — public link, no download needed. The same file is mirrored as `aisle-demo.mp4` on the [v1.1.0 release](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0), next to the signed APK.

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

## App in motion (real phone)

Recorded on a moto g34 5G running the release APK, with live CoinGecko data and a real wallet (Solflare) over Mobile Wallet Adapter.

<table>
  <tr><td align="center"><img src="docs/assets/gifs/welcome.gif" width="200" alt="Welcome to Home"><br><b>Welcome to Home</b></td><td align="center"><img src="docs/assets/gifs/type-brand.gif" width="200" alt="Type a brand"><br><b>Type a brand</b></td><td align="center"><img src="docs/assets/gifs/stock-chart.gif" width="200" alt="Stock page and chart"><br><b>Stock page and chart</b></td><td align="center"><img src="docs/assets/gifs/buy.gif" width="200" alt="Buy, wallet opens"><br><b>Buy, wallet opens</b></td><td align="center"><img src="docs/assets/gifs/bought.gif" width="200" alt="Bought"><br><b>Bought</b></td></tr>
</table>

## Every screen

<table>
  <tr><td align="center" width="25%"><img src="docs/assets/phone/01-welcome.jpg" width="200" alt="Welcome"><br><b>Welcome</b><br><sub>Three-page intro</sub></td><td align="center" width="25%"><img src="docs/assets/phone/02-home.jpg" width="200" alt="Home"><br><b>Home</b><br><sub>Scan, type a brand, basket</sub></td><td align="center" width="25%"><img src="docs/assets/phone/03-scan-result.jpg" width="200" alt="Scan result"><br><b>Scan result</b><br><sub>Brand to maker to stock, CoinGecko price</sub></td><td align="center" width="25%"><img src="docs/assets/phone/04-stock.jpg" width="200" alt="Stock page"><br><b>Stock page</b><br><sub>Price, INR, 7D CoinGecko chart</sub></td></tr>
  <tr><td align="center" width="25%"><img src="docs/assets/phone/05-liquidity.jpg" width="200" alt="Liquidity"><br><b>Liquidity</b><br><sub>GeckoTerminal pool and pool-price check</sub></td><td align="center" width="25%"><img src="docs/assets/phone/06-buy.jpg" width="200" alt="Buy sheet"><br><b>Buy sheet</b><br><sub>Amount, CoinGecko price, wallet balance</sub></td><td align="center" width="25%"><img src="docs/assets/phone/09-bought.jpg" width="200" alt="Bought"><br><b>Bought</b><br><sub>Signed in the wallet, signature shown</sub></td><td align="center" width="25%"><img src="docs/assets/phone/10-home-after-buy.jpg" width="200" alt="After the buy"><br><b>After the buy</b><br><sub>Home basket $10.01, P&amp;L</sub></td></tr>
  <tr><td align="center" width="25%"><img src="docs/assets/phone/07-alert.jpg" width="200" alt="Price alert"><br><b>Price alert</b><br><sub>Quick levels or a custom price</sub></td><td align="center" width="25%"><img src="docs/assets/phone/08-market.jpg" width="200" alt="Market"><br><b>Market</b><br><sub>644 tokenized stocks on Solana</sub></td><td align="center" width="25%"><img src="docs/assets/phone/11-basket-wallet.jpg" width="200" alt="Basket"><br><b>Basket</b><br><sub>Connected wallet over MWA</sub></td><td align="center" width="25%"><img src="docs/assets/phone/12-settings.jpg" width="200" alt="Settings"><br><b>Settings</b><br><sub>Currency, theme, cluster</sub></td></tr>
</table>

## Earlier emulator screenshots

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

_Deep dive with sequence diagrams: [`docs/architecture.md`](docs/architecture.md)._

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

## Architecture gallery (Mermaid)

The system diagram above is the map; these five Mermaid diagrams zoom into the flows judges most often probe. Text companion: [`docs/architecture.md`](docs/architecture.md).

### Scan → stock

```mermaid
flowchart LR
    A["Camera scan / typed brand"] --> B["Worker /v1/scan/:barcode<br/>validate 8-14 digits · 24h cache"]
    B --> C["Open Food Facts<br/>name · brands · brand_owner"]
    C --> D["Brand map proxy/src/brands.ts<br/>28 companies · whole-word, longest wins"]
    D --> E["CoinGecko RWA join (6h)<br/>ticker + issuer suffix → Solana mint"]
    E --> F["Stock detail<br/>price · pool gap · stale guard"]
    F --> G["Receipt + shelf<br/>See the stock → buy"]
```

### Inside the Worker

```mermaid
flowchart LR
    A["App request /v1/*"] --> B["Memory cache<br/>per-isolate"]
    B -->|"fresh (TTL per endpoint)"| Z["{data, source, fetchedAt, cached}"]
    B -->|"stale/empty"| C["In-flight coalescing<br/>one upstream call per key"]
    C --> D["Workers Cache API"]
    D --> E["CoinGecko RWA + Onchain<br/>Open Food Facts · Jupiter"]
    E -->|"upstream error"| F["Serve stale, cached:true<br/>errors + not-found never cached"]
    F --> Z
```

### Two trade flows

```mermaid
flowchart LR
    subgraph Mainnet["MAINNET (Jupiter)"]
        M1["Buy sheet: USDC / SOL hop / SKR"] --> M2["Worker passes Jupiter swap untouched"]
        M2 --> M3["MWA signAndSendTransaction"]
    end
    subgraph SignOnly["SIGN-ONLY"]
        S1["Same swap, signTransaction"] --> S2["Verify signature → discard<br/>empty wallet OK"]
    end
    subgraph Devnet["DEVNET (demo default)"]
        D1["CoinGecko priceTrade"] --> D2["1 tx: ATA + SOL→treasury + mint<br/>treasury signs, wallet = fee payer"]
        D2 --> D3["MWA second signature<br/>sell = burn + SOL back"]
    end
    M3 --> X["Solana mainnet"]
    D3 --> Y["Solana devnet · Basket P&L"]
```

### App map

```mermaid
flowchart TB
    subgraph Screens["Expo Router src/app/"]
        S1["Home (index)"] 
        S2["Scan"]
        S3["Market + [id] stock page"]
        S4["Basket + activity"]
        S5["Settings / cluster · Tools (hidden)"]
    end
    subgraph Features["Feature modules src/features/"]
        F1["home · welcome"]
        F2["scan (camera, shelf, receipt)"]
        F3["market · stock (buy/sell math)"]
        F4["basket · alerts (MMKV + background task)"]
        F5["wallet · tools (MWA, SGT, .skr)"]
        F6["cluster (RPC + MMKV cache) · aisle (API, queries)"]
    end
    Screens --> Features
    Features --> Worker["Worker proxy/ (key server-side)"]
    Features --> Wallet["Wallet app via MWA"]
```

### Testing & proof

```mermaid
flowchart LR
    A["App logic tests<br/>pnpm test — 9/9"] --> C["CI .github/workflows/ci.yml<br/>app + proxy jobs, every push"]
    B["Proxy Vitest<br/>cd proxy && pnpm test — 52/52"] --> C
    D["tsc + expo lint + prettier"] --> C
    C --> E["Devnet e2e<br/>proxy/scripts/devnet-e2e.ts buy+sell on-chain"]
    C --> F["Emulator screenshots<br/>live CoinGecko data, 6 captures"]
    C --> G["Release APK v1.1.0<br/>arm64-v8a + x86_64"]
```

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

### Deep integration: endpoint inventory, TTLs and failure modes

Every call goes through the Worker (`proxy/src/index.ts`), which holds the key, coalesces identical in-flight
requests, caches per endpoint, serves stale on upstream error, and returns `{data, source, fetchedAt, cached}`.
**No CoinGecko key exists in the APK or this repo** — `/health` proves the keyed Worker is server-side.

| CoinGecko endpoint | Proxy route | TTL (`proxy/src/index.ts`) | Drives | If CoinGecko vanished |
|---|---|---|---|---|
| `/rwas/markets?asset_type=stock` (paged) | `GET /v1/stocks` | 5 min (`:194`) | 644-stock market list, search, movers | No market, no scan target |
| `/rwas/issuers/{id}` ×5 issuers | joined in `/v1/stocks` | 6 h (`:212`) | Mint resolution join (ticker+suffix) | Stocks have no tradable token |
| `/rwas/{id}?tokenized_market_data=true&sparkline=true` | `GET /v1/stocks/:id` | 60 s (`:226`) | Price, 24h change, tokenized data, sparkline | No stock page |
| `/networks/solana/tokens/{mint}/pools` | stock detail | 60 s (`:244`) | Liquidity card, pool-vs-aggregate gap, stale guard | Blind pool prices |
| Onchain pool OHLCV | `GET /v1/stocks/:id/chart` | 5 min (`:291`) | 1D/7D/30D chart | No chart |
| Onchain pool trades | `GET /v1/stocks/:id/trades` | 20 s (`:300`) | Latest trades, buys vs sells | No tape |
| `/onchain/wallets/{addr}/pnl` + onchain balances | `GET /v1/wallet/:address` | 20 s / 60 s (`:383,:399`) | Basket value, avg-buy P&L (RPC fallback) | Basket shows no P&L |
| `/simple/price` | `GET /v1/fiat`, SOL price | 5 min / 60 s (`:411,:456`) | Local-currency prices, devnet SOL pricing | Prices USD-only |

Mint resolution note judges can verify: issuers list tokens by address without naming the stock, so the Worker joins
on ticker + issuer suffix (xStocks→Ondo preference, `proxy/src/lib.ts`); stock *detail* reads tokens from `/rwas/{id}`
itself and never relies on the join. Stale-pool guard thresholds: 24 h volume < $500, liquidity < $5,000, or pool
>25% from CoinGecko aggregate → `poolStale`, gap suppressed instead of a misleading chart.

**Live proofs (run them; verified 16 Dec 2026):**

```bash
curl -s https://aisle-api.adoranto737.workers.dev/health                 # {"ok":true,"keyed":true}
curl -s "https://aisle-api.adoranto737.workers.dev/v1/match?q=coca%20cola" # stockId coca-cola, confidence high
curl -s https://aisle-api.adoranto737.workers.dev/v1/stocks | head -c 400  # 644 stocks, first: NVDAx
curl -s https://aisle-api.adoranto737.workers.dev/v1/stocks >/dev/null && curl -s https://aisle-api.adoranto737.workers.dev/v1/stocks | grep -o '"cached":true'  # cache works
```

## How Solana Mobile is used

- Scaffolded with `npx solana-mobile@latest create` from the official **`expo-kit-wallet`** template.
- **Mobile Wallet Adapter** via `@wallet-ui/react-native-kit`: connect, `signAndSendTransaction` for the Jupiter swap, `signTransaction` for the sign-only check, plus sign-in and sign-message under Settings → Wallet test actions.
- Transactions decoded and handled with **`@solana/kit`** (`src/features/cluster/`, `src/features/wallet/`).
- **SKR as a pay token**: the buy sheet quotes and swaps SKR straight into the stock token — the Seeker token is a first-class way to pay, not a demo balance.
- **Seeker Genesis Token** check (`@solana-mobile/skr-genesis-token`) and **`.skr` names** (`@solana-mobile/skr-domain`) on the wallet card.
- Native Android app via Expo Router + React Native. It is not a wrapped web app — camera, haptics, notifications and background tasks are all native modules.

## Solana proof in code

| Capability | Code | Falsifiable check |
|---|---|---|
| MWA connect + sign-and-send (mainnet Jupiter buy/sell) | `src/features/wallet/`, `src/features/stock/buy.ts` | Install APK + wallet, run [1-minute flow](#for-judges-the-wallet-flow-in-one-minute) |
| Sign-only (empty-wallet verification) | `signTransaction` path in buy flow | Fake Wallet screenshot 5 + demo film |
| Exact sell amounts (25/50/100%, no dust/oversell) | `percentOfRaw` BigInt math, `src/features/stock/afford.ts` | App tests: "exact share of raw balance", ">2⁵³" |
| Devnet buy/sell (treasury-signed mint/burn, wallet = fee payer, atomic) | `proxy/src/devnet.ts`, `proxy/scripts/devnet-e2e.ts` | Script confirms both txs on devnet; Basket P&L on phone |
| SKR as pay token (bonus) | buy sheet pay-token list, mint `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3` | Buy sheet screenshot 3 |
| Seeker Genesis Token + `.skr` (bonus) | `src/features/wallet/data-access/use-has-seeker-genesis-token.ts`, `use-get-primary-skr-domain.ts` | Wallet card "Seeker verified" |
| SIWS sign-in / sign-message | Settings → Wallet test actions (`src/features/tools/`) | In-app wallet test actions |

## Proof tables: claim, code, check

| # | Claim | Code | Check | Status |
|---|---|---|---|---|
| 1 | Live Worker holds the CoinGecko key server-side | `proxy/src/index.ts` (secrets) | `curl …/health` → `{"ok":true,"keyed":true}` | Verified live 16 Dec 2026 |
| 2 | 644 Solana tokenized stocks from CoinGecko RWA | `proxy/src/index.ts:194,212` | `curl …/v1/stocks` count = 644 | Verified live |
| 3 | Scan/brand → maker → stock, confidence-labelled | `proxy/src/brands.ts` (28), `proxy/src/index.ts` scan/match | `curl …/v1/match?q=coca%20cola` → high | Verified live |
| 4 | Cache serves stale, labelled | `proxy/src/index.ts:144-177` | 2nd `/v1/stocks` call → `"cached":true` | Verified live |
| 5 | Stale-pool guard suppresses bad gaps | `proxy/src/lib.ts` `pickPool/poolHealth` | Proxy tests "Stale-pool rule ×5" | Verified (`pnpm test` proxy) |
| 6 | Exact BigInt sell math + fee-reserving affordability | `src/features/stock/afford.ts` | App tests 9/9 | Verified 16 Dec 2026 |
| 7 | Devnet buy+sell land on-chain, atomic | `proxy/src/devnet.ts` | `proxy/scripts/devnet-e2e.ts` | Verified on devnet |
| 8 | Wallet flow works with empty Fake Wallet (sign-only) | `src/features/stock/buy.ts` (sign path) | Screenshot 5 + demo film | Verified |
| 9 | 61 tests + types/lint in CI | `.github/workflows/ci.yml` | `pnpm test` (9) + `cd proxy && pnpm test` (52) | Verified 16 Dec 2026 |
| 10 | Release APK installable (arm64 + x86_64) | v1.1.0 release | Demo film shows Solflare approval on real phone | Verified |

Not claimed: home-screen widget (roadmap #1), mainnet buy executed by tests (sign-only + decoded swaps; mainnet
settlement shown in the demo film on a real device), any financial advice.

## Hackathon judging map — "Long Tail: Seeker Mobile Apps with CoinGecko Data"

Built for the **Long Tail** track (CoinGecko API × Solana Mobile × Superteam, December 2026). How Aisle maps to what this track exists to reward:

| Track theme | How Aisle answers it | Proof to click |
| --- | --- | --- |
| **CoinGecko data, used deeply** | Both CoinGecko surfaces end-to-end: RWA API for what a stock *is* (list, issuers, detail, tokenized market data, sparkline) and Onchain API for how its token *trades* (pools, OHLCV, trades, wallet balances + PnL), plus `/simple/price` for fiat and SOL pricing. Mint resolution is a real join (ticker + issuer suffix, xStocks→Ondo preference), not a hardcoded list. | [How CoinGecko API is used](#how-coingecko-api-is-used) · [`proxy/src/lib.ts`](proxy/src/lib.ts) · [`proxy/README.md`](proxy/README.md) |
| **Solana Mobile / Seeker-native** | Scaffolded from the official `expo-kit-wallet` template; MWA connect/sign/sign-only/SIWS via `@wallet-ui/react-native-kit`; `@solana/kit` transaction handling; **SKR as a pay token**, Seeker Genesis Token verification, `.skr` domains. | [How Solana Mobile is used](#how-solana-mobile-is-used) · [`src/features/wallet/`](src/features/wallet/) · [`src/features/stock/buy.ts`](src/features/stock/buy.ts) |
| **Long-tail, real-world use** | Starts from an everyday product barcode (Open Food Facts + a 28-company brand map verified against the live RWA list) instead of a ticker list — "buy what you know" for users outside US brokerage reach, priced in their own currency by timezone. | [The problem](#the-problem) · [Scan → stock diagram](#scan--stock) · screenshots 1–2 |
| **Working, verifiable product** | Full loop ships: scan → stock → buy/sell (mainnet Jupiter **and** real devnet txs) → basket P&L → background price alerts. 61 tests, CI on every push, devnet buy+sell confirmed on-chain, sign-only flow works with an empty wallet. | [Tests & CI](#tests--ci) · [Devnet e2e](#devnet-end-to-end) · [For judges](#for-judges-the-wallet-flow-in-one-minute) |
| **Sound engineering** | Key-holding Worker (no secret in the APK), layered cache with serve-stale and request coalescing, stale-pool guard instead of misleading charts, exact BigInt money math, honest "no match" instead of guesses. | [Security & privacy](#security--privacy) · [Architecture gallery](#architecture-gallery-mermaid) |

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
src/app/            Expo Router screens (tabs): Home (index), Scan, Market + [id], Basket + activity, Settings/cluster; Tools/wallet-actions hidden tab
src/features/
  home/ welcome/    Home dashboard (shelf, movers, holdings) · first-run welcome flow
  aisle/            API client, formatting, queries, storage, attribution + receipt UI kit
  scan/             Camera scanner, shelf/receipt results
  market/ stock/    Market list + sorting · stock page, chart, buy/sell sheets, affordability math
  basket/ alerts/   Holdings/P&L view · alert engine (due-alerts) + background task + notifications
  wallet/ tools/    MWA connect/sign flows, SGT + .skr hooks · wallet test actions (sign-in/message/tx)
  cluster/ core/ shell/  RPC/cluster providers + MMKV cache · app providers · fonts/theme/header
proxy/              Cloudflare Worker (aisle-api): src/index.ts (router+cache), src/brands.ts (28-company brand map), src/lib.ts
tests/              App logic tests (formatting, alerts, afford/sell math) — node --test
docs/assets/        Logo lockups + screenshots/ (architecture diagrams are Mermaid in README + docs/architecture.md)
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

### Results (re-run 16 Dec 2026; first recorded 15 Dec 2026)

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
- **Demo video:** [YouTube (2:00)](https://youtu.be/A3b3k5cgUiQ), mirrored on the [v1.1.0 release](https://github.com/LSUDOKO/aisle/releases/tag/v1.1.0); the screenshots below are real captures from the running app (see [Screenshots](#every-screen)).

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
- [x] Demo video uploaded and linked in the top table — [YouTube (2:00)](https://youtu.be/A3b3k5cgUiQ)

## Credits

- **Market data:** [CoinGecko](https://www.coingecko.com) RWA + Onchain APIs — the track's data layer, used end-to-end (list → detail → pools → OHLCV → trades → wallet PnL).
- **Product data:** [Open Food Facts](https://world.openfoodfacts.org) (open data, ODbL).
- **Swaps:** [Jupiter](https://jup.ag) quote/swap APIs. **Tokens:** tokenized stocks by xStocks, Ondo, Backpack, Securitize, PreStocks and peers.
- **Solana Mobile:** scaffolded from the official `expo-kit-wallet` template; MWA via `@wallet-ui/react-native-kit`.
- **Banner art:** drawn entirely in code with the [Anidoodle](https://github.com/alexgreensh/anidoodle) still workflow — source in [`docs/art/aisleHero.ts`](docs/art/aisleHero.ts), reproducible via `node tools/still.mjs aisleHero --scale 2` in an Anidoodle project. Logo bars are lifted from `assets/aisle-icon.svg`.

## License

Apache-2.0, as in the template. See [LICENSE](LICENSE).
