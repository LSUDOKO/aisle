import { address } from '@solana/kit'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { cn } from 'heroui-native/utils'
import { useState } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'

import { api, type StockDetail } from '@/features/aisle/api'
import { formatShares, formatUsd } from '@/features/aisle/format'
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

import { percentOfRaw, SELL_PERCENTS, signatureToString, type SellPercent } from './buy'
import {
  decodeTransaction,
  DEVNET_DECIMALS,
  getDevnetSol,
  getDevnetTokenRaw,
  recordDevnetTrade,
  requestDevnetSol,
  solscanTx,
} from './devnet'
import { CardTitle, Choice, copy, Notice } from './ui/pieces'

const AMOUNTS = [5, 10, 25, 100]
const SIDES = [
  { label: 'Buy', value: 'buy' },
  { label: 'Sell', value: 'sell' },
] as const
// Leaves room for the fee and the token account rent on a first buy.
const FEE_RESERVE_SOL = 0.003

type Side = (typeof SIDES)[number]['value']
type Result = { kind: 'error'; message: string } | { kind: 'sent'; side: Side; signature: string }

const pending = <Skeleton className="h-4 w-20" />

// Devnet trade card: the same receipt and the same one-signature flow as mainnet, with devnet SOL and a devnet
// stock token the Aisle treasury mints at the CoinGecko price. Real transactions, no real money.
export function StockFeatureDevnetTrade({ stock }: { stock: StockDetail }) {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const queryClient = useQueryClient()
  const { isDark, mutedColor } = useTheme()
  const { width } = useWindowDimensions()
  const [side, setSide] = useState<Side>('buy')
  const [usd, setUsd] = useState(10)
  const [percent, setPercent] = useState<SellPercent>(50)
  const [busy, setBusy] = useState<'send' | 'airdrop' | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [airdrop, setAirdrop] = useState<string | null>(null)
  const { account } = wallet
  const symbol = `${stock.symbol.toUpperCase()}.dev`
  const buying = side === 'buy'

  const info = useQuery({ queryFn: api.devnet, queryKey: ['devnet-info'], staleTime: 10 * 60_000 })
  const mint = info.data?.stocks.find((s) => s.id === stock.id)?.mint ?? null
  const sol = useQuery({
    enabled: Boolean(account),
    queryFn: () => getDevnetSol(account!.address),
    queryKey: ['devnet-sol', account?.address],
    refetchInterval: 15_000,
  })
  const holding = useQuery({
    enabled: Boolean(account && mint),
    queryFn: () => getDevnetTokenRaw(account!.address, mint!),
    queryKey: ['devnet-holding', account?.address, mint],
    refetchInterval: 15_000,
  })

  const sellRaw = holding.data ? percentOfRaw(holding.data.toString(), percent) : 0n
  const quote = useQuery({
    enabled: Boolean(mint) && (buying || sellRaw > 0n),
    queryFn: () =>
      api.devnetQuote(
        buying ? { side: 'buy', stock: stock.id, usd } : { amount: sellRaw.toString(), side: 'sell', stock: stock.id },
      ),
    queryKey: ['devnet-quote', stock.id, side, buying ? usd : sellRaw.toString()],
    refetchInterval: 20_000,
    retry: 1,
  })

  const scale = 10 ** DEVNET_DECIMALS
  const shares = quote.data ? Number(quote.data.amountRaw) / scale : null
  const lamportsSol = quote.data ? Number(quote.data.lamports) / 1e9 : null
  const held = holding.data === undefined ? null : Number(holding.data) / scale
  const solHave = sol.data ?? 0

  const blocker = !mint
    ? info.isError
      ? 'Could not reach the Aisle server for devnet trading.'
      : info.data
        ? `${stock.name} has no devnet token yet.`
        : null
    : info.data && !info.data.ready
      ? 'Devnet trading is not switched on on the Aisle server yet.'
      : !account || sol.data === undefined
        ? null
        : buying
          ? lamportsSol !== null && solHave < lamportsSol + FEE_RESERVE_SOL
            ? `This order needs ${(lamportsSol + FEE_RESERVE_SOL).toFixed(4)} devnet SOL with the fee. The wallet has ${solHave.toFixed(4)}. Get free devnet SOL below.`
            : null
          : holding.data === 0n
            ? `This wallet holds no ${symbol} yet. Buy some first.`
            : solHave < 0.00001
              ? 'The wallet needs a little devnet SOL for the network fee. Get free devnet SOL below.'
              : null

  function refresh() {
    for (const key of ['holdings', 'devnet-sol', 'devnet-holding']) {
      void queryClient.invalidateQueries({ queryKey: [key] })
    }
  }

  async function getSol() {
    if (!account) return
    setBusy('airdrop')
    setAirdrop(null)
    try {
      await requestDevnetSol(account.address)
      setAirdrop('1 devnet SOL is on its way. It shows here in a few seconds.')
      setTimeout(refresh, 4000)
    } catch {
      setAirdrop('The devnet faucet is busy. Opening faucet.solana.com, where you can paste your address.')
      void Linking.openURL('https://faucet.solana.com')
    } finally {
      setBusy(null)
    }
  }

  async function send() {
    if (!account || !quote.data) return
    setBusy('send')
    setResult(null)
    try {
      const {
        context: { slot },
        value: { blockhash, lastValidBlockHeight },
      } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
      // The server prices the trade again at this moment and signs its half as the treasury.
      const trade = await api.devnetTrade({
        ...(buying ? { usd } : { amount: sellRaw.toString() }),
        blockhash,
        lastValidBlockHeight: lastValidBlockHeight.toString(),
        owner: account.address,
        side,
        stock: stock.id,
      })
      const signature = signatureToString(
        await wallet.signAndSendTransaction(decodeTransaction(trade.transaction), slot),
      )
      recordDevnetTrade(account.address, stock.id, side, BigInt(trade.amountRaw), trade.usd)
      setResult({ kind: 'sent', side, signature })
      refresh()
      setTimeout(refresh, 8000)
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
        <Notice title="Devnet demo" tone="warn">
          Real Solana devnet transactions with free test SOL, priced live from CoinGecko. Switch to Mainnet in Settings
          to trade real tokenized stocks.
        </Notice>
        <Segmented
          label="Trade side"
          onChange={(next) => {
            setSide(next)
            setResult(null)
          }}
          options={SIDES}
          value={side}
        />

        {buying ? (
          <View className="gap-2">
            <Label>Amount, paid in devnet SOL</Label>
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

        <View>
          <LineItem
            label="Price (CoinGecko)"
            value={quote.data ? formatUsd(quote.data.priceUsd, 2) : formatUsd(stock.price, 2)}
          />
          <LineItem
            label={buying ? `${symbol} you get` : `${symbol} you sell`}
            value={shares === null ? (buying || sellRaw > 0n ? pending : '0') : formatShares(shares)}
          />
          {account ? (
            <>
              <LineItem label={`Wallet ${symbol}`} value={held === null ? pending : formatShares(held)} />
              <LineItem
                label="Wallet devnet SOL"
                value={sol.data === undefined ? pending : `${solHave.toFixed(4)} SOL`}
              />
            </>
          ) : null}
        </View>
        <Perforation />
        <View>
          <LineItem
            emphasis
            label={buying ? 'You pay' : 'You receive'}
            value={lamportsSol === null ? (quote.isError ? 'No quote' : pending) : `${lamportsSol.toFixed(5)} SOL`}
          />
          <Text className={cn('min-h-4 text-right text-xs', copy.soft)}>
            {quote.data ? `${formatUsd(quote.data.usd, 2)} at ${formatUsd(quote.data.solUsd, 2)} per SOL` : ' '}
          </Text>
        </View>
        {quote.isError && !quote.data ? (
          <Notice title="No price right now" tone="down">
            {formatError(quote.error)}
          </Notice>
        ) : null}

        {!account ? (
          <WalletUiConnectButton connect={wallet.connect}>
            {buying ? 'Connect wallet to buy' : 'Connect wallet to sell'}
          </WalletUiConnectButton>
        ) : (
          <View className="gap-3">
            {blocker ? <Notice tone="warn">{blocker}</Notice> : null}
            <Cta
              disabled={!quote.data || blocker !== null || busy !== null}
              icon={buying ? 'bag-handle-outline' : 'cash-outline'}
              loading={busy === 'send'}
              onPress={() => void send()}
            >
              {busy === 'send'
                ? 'Waiting for wallet'
                : buying
                  ? `Buy ${formatUsd(usd, 2)} of ${symbol}`
                  : `Sell ${percent}% of ${symbol}`}
            </Cta>
            <Cta
              disabled={busy !== null}
              icon="water-outline"
              loading={busy === 'airdrop'}
              onPress={() => void getSol()}
              variant="secondary"
            >
              Get free devnet SOL
            </Cta>
            {airdrop ? <Text className={cn('text-xs leading-4', copy.soft)}>{airdrop}</Text> : null}
          </View>
        )}

        {result?.kind === 'sent' ? (
          <Pressable
            accessibilityHint="Opens the transaction on Solscan."
            accessibilityLabel={`${result.side === 'buy' ? 'Buy' : 'Sell'} sent. View on Solscan.`}
            accessibilityRole="link"
            className="min-h-11 active:opacity-70"
            onPress={() => void Linking.openURL(solscanTx(result.signature, cluster.id))}
          >
            <Notice title={`${result.side === 'buy' ? 'Bought' : 'Sold'} on devnet. Tap to view on Solscan.`} tone="up">
              Signature {ellipsify(result.signature, 8)}. Your basket updates when the network confirms it.
            </Notice>
          </Pressable>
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
          <BarcodeRule color={mutedColor} height={24} seed={mint ?? stock.id} width={Math.min(width - 96, 320)} />
          {mint ? <Money className={cn('text-xs', copy.soft)}>{ellipsify(address(mint), 6)}</Money> : null}
        </View>
        <Text className={cn('text-xs leading-4', copy.soft)}>
          Devnet tokens have no value. They stand in for the tokenized stock so the whole flow can be shown safely.
        </Text>
      </Paper>
      <ReceiptEdge color={isDark ? ink.paperDark : ink.paper} width={width - 32} />
    </View>
  )
}
