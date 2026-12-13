import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { cn } from 'heroui-native/utils'
import { useState } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatFiat, formatShares, formatUsd, liquidityNote } from '@/features/aisle/format'
import { useFiatRate } from '@/features/aisle/queries'
import { useCurrency } from '@/features/aisle/storage'
import {
  BarcodeRule,
  Cta,
  ink,
  Label,
  LineItem,
  Money,
  Paper,
  Perforation,
  ReceiptEdge,
  Segmented,
  Skeleton,
} from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'
import {
  buildSwapTransaction,
  canAfford,
  canSell,
  FEE_RESERVE_SOL,
  getSpendable,
  getTokenDecimals,
  getTokenHolding,
  PAY_TOKENS,
  percentOfRaw,
  quoteBuy,
  quoteSell,
  SELL_PERCENTS,
  signatureToString,
  USDC_DECIMALS,
  type PayWith,
  type SellPercent,
} from './buy'
import { CardTitle, Choice, copy, Notice } from './ui/pieces'

const AMOUNTS = [5, 10, 25, 100]
const SIDES = [
  { label: 'Buy', value: 'buy' },
  { label: 'Sell', value: 'sell' },
] as const
const PAY_OPTIONS = [
  { label: 'USDC', value: 'usdc' },
  { label: 'SOL', value: 'sol' },
  { label: 'SKR', value: 'skr' },
] as const

type Side = (typeof SIDES)[number]['value']
type Result =
  { kind: 'error'; message: string } | { kind: 'sent'; side: Side; signature: string } | { kind: 'signed'; side: Side }

const pending = <Skeleton className="h-4 w-20" />

// The trade card: a receipt that ends in one signature. Buy spends USDC, SOL or SKR on the stock token;
// Sell swaps a share of the wallet's stock token back to USDC. Both go through the same Jupiter quote and swap.
export function StockFeatureBuy({ stock }: { stock: StockDetail }) {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const queryClient = useQueryClient()
  const { isDark, mutedColor } = useTheme()
  const { width } = useWindowDimensions()
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const [side, setSide] = useState<Side>('buy')
  const [usd, setUsd] = useState(10)
  const [percent, setPercent] = useState<SellPercent>(50)
  const [payWith, setPayWith] = useState<PayWith>('usdc')
  const [busy, setBusy] = useState<'send' | 'sign' | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const { account } = wallet
  const onMainnet = cluster.id === 'solana:mainnet'
  const symbol = stock.tokenSymbol ?? stock.symbol.toUpperCase()
  const buying = side === 'buy'

  const decimals = useQuery({
    queryFn: () => getTokenDecimals(stock.mint),
    queryKey: ['decimals', stock.mint],
    staleTime: Infinity,
  })
  const spendable = useQuery({
    enabled: Boolean(account),
    queryFn: () => getSpendable(account!.address),
    queryKey: ['spendable', account?.address],
    refetchInterval: 30_000,
  })
  const holding = useQuery({
    enabled: Boolean(account),
    queryFn: () => getTokenHolding(account!.address, stock.mint),
    queryKey: ['token-holding', account?.address, stock.mint],
    refetchInterval: 30_000,
  })

  // Exact integer amount of the stock token to sell. Zero means there is nothing to quote.
  const sellRaw = holding.data ? percentOfRaw(holding.data.raw, percent) : 0n
  const sellRawText = sellRaw.toString()
  // One quote at a time, keyed by side, so a buy quote can never be signed as a sell or the reverse.
  const quote = useQuery({
    enabled: buying || sellRaw > 0n,
    queryFn: () =>
      buying ? quoteBuy({ mint: stock.mint, payWith, usd }) : quoteSell({ amountRaw: sellRawText, mint: stock.mint }),
    queryKey: buying ? ['quote', 'buy', stock.mint, payWith, usd] : ['quote', 'sell', stock.mint, sellRawText],
    refetchInterval: 20_000,
    retry: 1,
  })

  const pay = PAY_TOKENS[payWith]
  const impact = quote.data?.priceImpactPct ? Number(quote.data.priceImpactPct) * 100 : null
  const quoteFailed = quote.isError && !quote.data
  // Buy: what the order costs in the token you pay with (for USDC that is the dollar amount itself).
  const cost = payWith === 'usdc' ? usd : quote.data ? Number(quote.data.inAmount) / 10 ** pay.decimals : null
  const buyShares =
    quote.data && decimals.data !== undefined ? Number(quote.data.outAmount) / 10 ** decimals.data : null
  // Sell: display only, so floats are fine here. The swap itself uses sellRaw.
  const sellShares =
    holding.data && sellRaw > 0n ? holding.data.ui * (Number(sellRaw) / Number(holding.data.raw)) : null
  const proceeds = !buying && quote.data ? Number(quote.data.outAmount) / 10 ** USDC_DECIMALS : null
  const orderUsd = buying ? usd : proceeds
  const note = orderUsd === null ? null : liquidityNote(orderUsd, stock.pool?.liquidityUsd)
  const local = currency === 'usd' ? null : formatFiat(orderUsd, currency, rate.data)

  // Sell has states Buy does not: no wallet, balance unknown, nothing to sell.
  const sellState = buying
    ? 'ready'
    : !account
      ? 'connect'
      : holding.data
        ? sellRaw > 0n
          ? 'ready'
          : holding.data.raw === '0'
            ? 'none'
            : 'dust'
        : holding.isError
          ? 'error'
          : 'loading'

  const sol = spendable.data?.sol ?? 0
  const have = spendable.data?.[payWith] ?? 0
  const amountText = (value: number) => value.toFixed(payWith === 'sol' ? 4 : 2)
  const feeLine = `You need at least ${FEE_RESERVE_SOL} SOL for the network fee. This wallet has ${sol.toFixed(4)} SOL.`
  // Short-lived reasons Send is off. They go on the button itself, so nothing jumps while a quote loads.
  const waiting = !quote.data
    ? quoteFailed
      ? 'No route to trade'
      : 'Getting a live quote'
    : onMainnet && !spendable.data && !spendable.isError
      ? 'Checking your balance'
      : null
  // Lasting reasons Send is off, each with what to do about it. Null means it can go.
  // Worked out without the quote where possible, so the line does not blink when the amount changes.
  const blocker = !onMainnet
    ? 'Tokenized stocks trade on mainnet. Switch the cluster to Mainnet in Settings to send. Sign only still works here.'
    : !spendable.data
      ? spendable.isError
        ? 'Could not read your wallet balance from mainnet, so sending is off. Sign only still works.'
        : null
      : !buying
        ? canSell(sellRaw, sol)
          ? null
          : feeLine
        : cost === null
          ? have > 0
            ? null
            : `Not enough ${pay.label}. This wallet has none. Sign only still works.`
          : canAfford(spendable.data, payWith, cost)
            ? null
            : payWith !== 'sol' && have >= cost
              ? feeLine
              : `Not enough ${pay.label}. This order needs ${amountText(cost)} ${pay.label}${payWith === 'sol' ? ` plus ${FEE_RESERVE_SOL} SOL for the fee` : ''} and the wallet has ${amountText(have)}. Sign only still works.`

  function refreshBalances() {
    for (const key of ['holdings', 'spendable', 'token-holding']) {
      void queryClient.invalidateQueries({ queryKey: [key] })
    }
  }

  function pick(next: Side) {
    setSide(next)
    setResult(null)
  }

  async function run(mode: 'send' | 'sign') {
    if (!account || !quote.data) return
    setBusy(mode)
    setResult(null)
    try {
      const transaction = await buildSwapTransaction(quote.data, account.address)
      if (mode === 'sign') {
        await wallet.signTransaction(transaction)
        setResult({ kind: 'signed', side })
      } else {
        const {
          context: { slot },
        } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
        const signature = signatureToString(await wallet.signAndSendTransaction(transaction, slot))
        setResult({ kind: 'sent', side, signature })
        // ponytail: balances are re-read now and once more on a timer, not on confirmation. Until the
        // network confirms, the card can still show the old balance. Watch the signature if that matters.
        refreshBalances()
        setTimeout(refreshBalances, 10_000)
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (error) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
      setResult({ kind: 'error', message: formatError(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <View>
      <Paper className="rounded-b-none border-b-0">
        <CardTitle icon="receipt-outline">Trade {symbol}</CardTitle>
        <Segmented label="Trade side" onChange={pick} options={SIDES} value={side} />

        {buying ? (
          <>
            <View className="gap-2">
              <Label>Pay with</Label>
              <Segmented label="Pay with" onChange={setPayWith} options={PAY_OPTIONS} value={payWith} />
            </View>
            <View className="gap-2">
              <Label>Amount</Label>
              <View className="flex-row gap-2">
                {AMOUNTS.map((amount) => (
                  <Choice
                    accessibilityLabel={`Spend ${amount} dollars`}
                    className="flex-1 px-1"
                    key={amount}
                    label={`$${amount}`}
                    onPress={() => setUsd(amount)}
                    selected={usd === amount}
                  />
                ))}
              </View>
            </View>
          </>
        ) : (
          <View className="gap-2">
            <Label>Sell how much of what you hold</Label>
            <View className="flex-row gap-2">
              {SELL_PERCENTS.map((option) => (
                <Choice
                  accessibilityLabel={`Sell ${option} percent of your ${symbol}`}
                  className="flex-1"
                  key={option}
                  label={`${option}%`}
                  onPress={() => setPercent(option)}
                  selected={percent === option}
                />
              ))}
            </View>
          </View>
        )}

        <Perforation />

        {sellState === 'connect' ? (
          <Text className={cn('text-sm leading-relaxed', copy.body)}>
            Connect a wallet to see how much {symbol} it holds. Selling swaps it back to USDC.
          </Text>
        ) : sellState === 'loading' ? (
          <View className="gap-2">
            <Skeleton className="h-5" />
            <Skeleton className="h-5" />
            <Skeleton className="h-5" />
          </View>
        ) : sellState === 'error' ? (
          <Notice
            action={
              <Cta
                icon="refresh"
                loading={holding.isFetching}
                onPress={() => void holding.refetch()}
                variant="secondary"
              >
                Try again
              </Cta>
            }
            title={`Could not read your ${symbol} balance`}
            tone="down"
          >
            {formatError(holding.error)}
          </Notice>
        ) : sellState === 'none' ? (
          <Notice
            action={
              <Cta icon="bag-handle-outline" onPress={() => pick('buy')} variant="secondary">
                Switch to Buy
              </Cta>
            }
            icon="file-tray-outline"
            title={`No ${symbol} in this wallet`}
          >
            Buy some first, then sell any part of it here. Sign only is not offered for Sell on an empty balance: a swap
            of zero has no route to sign.
          </Notice>
        ) : sellState === 'dust' ? (
          <Notice icon="file-tray-outline" title={`Balance too small to sell ${percent}%`}>
            This wallet holds {formatShares(holding.data?.ui ?? 0)} {symbol}. Pick 100% to sell all of it.
          </Notice>
        ) : (
          <>
            <View>
              {quoteFailed ? (
                <Notice
                  action={
                    <Cta
                      icon="refresh"
                      loading={quote.isFetching}
                      onPress={() => void quote.refetch()}
                      variant="secondary"
                    >
                      Get a new quote
                    </Cta>
                  }
                  title="No route right now"
                  tone="down"
                >
                  {formatError(quote.error)}
                </Notice>
              ) : buying ? (
                <LineItem
                  label={`${symbol} you get (estimate)`}
                  value={buyShares === null ? pending : formatShares(buyShares)}
                />
              ) : (
                <LineItem
                  label={`${symbol} you sell`}
                  value={sellShares === null ? pending : `${formatShares(sellShares)} (${percent}%)`}
                />
              )}
              {quoteFailed ? null : (
                <>
                  <LineItem
                    label="Price impact"
                    value={quote.data ? (impact === null ? 'Not reported' : `${impact.toFixed(3)}%`) : pending}
                  />
                  <LineItem label="Max slippage" value="1%" />
                </>
              )}
              {account ? (
                <>
                  <LineItem
                    label={buying ? `Wallet ${pay.label}` : `Wallet ${symbol}`}
                    value={
                      buying
                        ? spendable.data
                          ? `${amountText(have)} ${pay.label}`
                          : spendable.isError
                            ? 'Unavailable'
                            : pending
                        : formatShares(holding.data?.ui ?? 0)
                    }
                  />
                  {buying && payWith === 'sol' ? null : (
                    <LineItem
                      label="Wallet SOL for the fee"
                      value={spendable.data ? `${sol.toFixed(4)} SOL` : spendable.isError ? 'Unavailable' : pending}
                    />
                  )}
                </>
              ) : null}
            </View>
            {note ? (
              <Text
                className={cn(
                  'text-xs leading-4',
                  note.level === 'thin' ? 'font-semibold text-amber-800 dark:text-amber-300' : copy.soft,
                )}
              >
                {note.level === 'thin' ? 'Warning. ' : ''}
                {note.text}
              </Text>
            ) : null}

            <Perforation />

            <View>
              <LineItem
                emphasis
                label={buying ? 'You pay' : 'You receive (estimate)'}
                value={
                  buying
                    ? cost === null
                      ? quoteFailed
                        ? formatUsd(usd, 2)
                        : pending
                      : `${amountText(cost)} ${pay.label}`
                    : proceeds === null
                      ? quoteFailed
                        ? 'No quote'
                        : pending
                      : `${proceeds.toFixed(2)} USDC`
                }
              />
              <Text className={cn('min-h-4 text-right text-xs', copy.soft)}>
                {[buying && payWith !== 'usdc' ? formatUsd(usd, 2) : null, local ? `about ${local}` : null]
                  .filter(Boolean)
                  .join(', ') || ' '}
              </Text>
            </View>
          </>
        )}

        {!account ? (
          <WalletUiConnectButton connect={wallet.connect}>
            {buying ? 'Connect wallet to buy' : 'Connect wallet to sell'}
          </WalletUiConnectButton>
        ) : sellState === 'ready' ? (
          <View className="gap-3">
            {blocker ? (
              <Notice
                action={
                  spendable.isError && !spendable.data ? (
                    <Cta
                      icon="refresh"
                      loading={spendable.isFetching}
                      onPress={() => void spendable.refetch()}
                      variant="ghost"
                    >
                      Check balance again
                    </Cta>
                  ) : undefined
                }
                tone="warn"
              >
                {blocker}
              </Notice>
            ) : null}
            <Cta
              disabled={waiting !== null || blocker !== null || busy !== null}
              icon={buying ? 'bag-handle-outline' : 'cash-outline'}
              loading={busy === 'send'}
              onPress={() => void run('send')}
            >
              {busy === 'send'
                ? 'Waiting for wallet'
                : waiting
                  ? waiting
                  : buying
                    ? `Buy ${formatUsd(usd, 2)} of ${symbol}`
                    : `Sell ${percent}% of ${symbol}`}
            </Cta>
            <Cta
              disabled={!quote.data || busy !== null}
              icon="create-outline"
              loading={busy === 'sign'}
              onPress={() => void run('sign')}
              variant="secondary"
            >
              {busy === 'sign' ? 'Waiting for wallet' : 'Sign only, do not send'}
            </Cta>
            <Text className={cn('text-xs leading-4', copy.soft)}>
              Sign only asks your wallet to sign this exact swap, then discards it. Nothing moves, so it works with an
              empty wallet.
            </Text>
          </View>
        ) : null}

        {result?.kind === 'sent' ? (
          <Pressable
            accessibilityHint="Opens the transaction on Solscan."
            accessibilityLabel={`${result.side === 'buy' ? 'Buy' : 'Sell'} sent. View on Solscan.`}
            accessibilityRole="link"
            className="min-h-11 active:opacity-70"
            onPress={() => void Linking.openURL(`https://solscan.io/tx/${result.signature}`)}
          >
            <Notice title={`${result.side === 'buy' ? 'Buy' : 'Sell'} sent. Tap to view on Solscan.`} tone="up">
              Signature {ellipsify(result.signature, 8)}. Solscan shows when the network confirms it.
            </Notice>
          </Pressable>
        ) : null}
        {result?.kind === 'signed' ? (
          <Notice title="Signed by your wallet" tone="up">
            The {result.side} swap was signed and discarded. Nothing was sent and nothing moved.
          </Notice>
        ) : null}
        {result?.kind === 'error' ? (
          <Notice title="Did not go through" tone="down">
            {result.message}
          </Notice>
        ) : null}

        <Perforation />
        <View
          accessibilityElementsHidden
          className="items-center gap-1"
          importantForAccessibility="no-hide-descendants"
        >
          <BarcodeRule color={mutedColor} height={24} seed={stock.mint} width={Math.min(width - 96, 320)} />
          <Money className={cn('text-xs', copy.soft)}>{ellipsify(stock.mint, 6)}</Money>
        </View>
        <Text className={cn('text-xs leading-4', copy.soft)}>
          Swaps are routed by Jupiter. Tokenized stocks are not offered to US persons and are not shares held in your
          name. Not financial advice.
        </Text>
      </Paper>
      <ReceiptEdge color={isDark ? ink.paperDark : ink.paper} width={width - 32} />
    </View>
  )
}
