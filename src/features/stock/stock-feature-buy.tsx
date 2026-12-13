import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatShares, formatUsd, liquidityNote } from '@/features/aisle/format'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'
import {
  buildSwapTransaction,
  canAfford,
  getSpendable,
  getTokenDecimals,
  PAY_TOKENS,
  quoteBuy,
  signatureToString,
  type PayWith,
} from './buy'

const AMOUNTS = [5, 10, 25, 100]

type Result = { kind: 'sent'; signature: string } | { kind: 'signed' } | { kind: 'error'; message: string }

export function StockFeatureBuy({ stock }: { stock: StockDetail }) {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const queryClient = useQueryClient()
  const [usd, setUsd] = useState(10)
  const [payWith, setPayWith] = useState<PayWith>('usdc')
  const [busy, setBusy] = useState<'send' | 'sign' | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const { account } = wallet
  const onMainnet = cluster.id === 'solana:mainnet'

  const quote = useQuery({
    queryFn: () => quoteBuy({ mint: stock.mint, payWith, usd }),
    queryKey: ['quote', stock.mint, payWith, usd],
    refetchInterval: 20_000,
    retry: 1,
  })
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

  const shares = quote.data && decimals.data !== undefined ? Number(quote.data.outAmount) / 10 ** decimals.data : null
  const impact = quote.data?.priceImpactPct ? Number(quote.data.priceImpactPct) * 100 : null
  const note = liquidityNote(usd, stock.pool?.liquidityUsd)
  const pay = PAY_TOKENS[payWith]
  // What the order costs in the token you pay with (for USDC that is the dollar amount itself).
  const cost = payWith === 'usdc' ? usd : quote.data ? Number(quote.data.inAmount) / 10 ** pay.decimals : null
  const hasFunds = spendable.data ? canAfford(spendable.data, payWith, cost) : false

  async function run(mode: 'send' | 'sign') {
    if (!account || !quote.data) return
    setBusy(mode)
    setResult(null)
    try {
      const transaction = await buildSwapTransaction(quote.data, account.address)
      if (mode === 'sign') {
        await wallet.signTransaction(transaction)
        setResult({ kind: 'signed' })
      } else {
        const {
          context: { slot },
        } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
        const signature = signatureToString(await wallet.signAndSendTransaction(transaction, slot))
        setResult({ kind: 'sent', signature })
        void queryClient.invalidateQueries({ queryKey: ['holdings'] })
        void queryClient.invalidateQueries({ queryKey: ['spendable'] })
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
    <Card className="gap-4 p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons color="#12B76A" name="bag-handle-outline" size={20} />
        <Card.Title className="flex-1 text-lg font-bold">
          Buy {stock.tokenSymbol ?? stock.symbol.toUpperCase()}
        </Card.Title>
        <View className="flex-row overflow-hidden rounded-lg border border-neutral-300 dark:border-neutral-700">
          {(['usdc', 'sol', 'skr'] as const).map((option) => (
            <Pressable
              accessibilityLabel={`Pay with ${option.toUpperCase()}`}
              accessibilityRole="button"
              accessibilityState={{ selected: payWith === option }}
              className={payWith === option ? 'bg-[#12B76A] px-3 py-1.5' : 'px-3 py-1.5'}
              key={option}
              onPress={() => setPayWith(option)}
            >
              <Text
                className={payWith === option ? 'font-semibold text-white' : 'text-neutral-600 dark:text-neutral-300'}
              >
                {option.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="flex-row gap-2">
        {AMOUNTS.map((amount) => (
          <Pressable
            accessibilityLabel={`Spend ${amount} dollars`}
            accessibilityRole="button"
            accessibilityState={{ selected: usd === amount }}
            className={
              usd === amount
                ? 'flex-1 items-center rounded-xl bg-neutral-900 py-3 dark:bg-white'
                : 'flex-1 items-center rounded-xl border border-neutral-300 py-3 dark:border-neutral-700'
            }
            key={amount}
            onPress={() => {
              void Haptics.selectionAsync()
              setUsd(amount)
            }}
          >
            <Text
              className={
                usd === amount
                  ? 'text-base font-bold text-white dark:text-black'
                  : 'text-base font-semibold text-neutral-800 dark:text-neutral-200'
              }
            >
              ${amount}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="gap-1 rounded-xl bg-neutral-100 p-3 dark:bg-neutral-900">
        {quote.isLoading ? (
          <ActivityIndicator />
        ) : quote.isError ? (
          <Text className="text-sm text-red-600 dark:text-red-400">No route right now: {formatError(quote.error)}</Text>
        ) : (
          <>
            <Row label="You get (estimate)" value={shares === null ? '…' : `${formatShares(shares)} shares`} />
            <Row
              label="You pay"
              value={
                payWith === 'usdc'
                  ? `${usd.toFixed(2)} USDC`
                  : cost === null
                    ? '…'
                    : `${cost.toFixed(payWith === 'sol' ? 4 : 2)} ${pay.label} (${formatUsd(usd)})`
              }
            />
            <Row label="Price impact" value={impact === null ? '—' : `${impact.toFixed(3)}%`} />
            <Row label="Max slippage" value="1%" />
          </>
        )}
        <Text
          className={
            note.level === 'thin'
              ? 'pt-1 text-xs font-semibold text-amber-600 dark:text-amber-400'
              : 'pt-1 text-xs text-neutral-500 dark:text-neutral-400'
          }
        >
          {note.text}
        </Text>
      </View>

      {!account ? (
        <WalletUiConnectButton connect={wallet.connect} size="lg">
          Connect wallet to buy
        </WalletUiConnectButton>
      ) : (
        <View className="gap-2">
          {spendable.data ? (
            <Text className="text-xs text-neutral-500 dark:text-neutral-400">
              Wallet: {spendable.data.usdc.toFixed(2)} USDC · {spendable.data.sol.toFixed(4)} SOL ·{' '}
              {spendable.data.skr.toFixed(0)} SKR
            </Text>
          ) : null}
          {!onMainnet ? (
            <Text className="text-xs text-amber-600 dark:text-amber-400">
              Tokenized stocks trade on mainnet. Switch the cluster to Mainnet in Settings to send; you can still sign.
            </Text>
          ) : null}
          <Button
            isDisabled={!quote.data || busy !== null || !hasFunds || !onMainnet}
            onPress={() => void run('send')}
            size="lg"
          >
            <Button.Label>
              {busy === 'send'
                ? 'Waiting for wallet…'
                : hasFunds
                  ? `Buy ${formatUsd(usd)} now`
                  : 'Not enough funds to send'}
            </Button.Label>
          </Button>
          <Button isDisabled={!quote.data || busy !== null} onPress={() => void run('sign')} variant="outline">
            <Button.Label>{busy === 'sign' ? 'Waiting for wallet…' : 'Sign only, do not send'}</Button.Label>
          </Button>
          <Text className="text-xs text-neutral-500 dark:text-neutral-400">
            Sign only asks your wallet to sign this exact swap and then discards it. Nothing moves, so it works with an
            empty wallet.
          </Text>
        </View>
      )}

      {result?.kind === 'sent' ? (
        <Pressable
          accessibilityRole="link"
          className="rounded-xl bg-green-100 p-3 dark:bg-green-950"
          onPress={() => void Linking.openURL(`https://solscan.io/tx/${result.signature}`)}
        >
          <Text className="font-semibold text-green-800 dark:text-green-300">Sent. Tap to view on Solscan.</Text>
          <Text className="text-xs text-green-800 dark:text-green-300" numberOfLines={1}>
            {result.signature}
          </Text>
        </Pressable>
      ) : null}
      {result?.kind === 'signed' ? (
        <View className="rounded-xl bg-green-100 p-3 dark:bg-green-950">
          <Text className="font-semibold text-green-800 dark:text-green-300">
            Signed by your wallet. Not sent, nothing moved.
          </Text>
        </View>
      ) : null}
      {result?.kind === 'error' ? (
        <View className="rounded-xl bg-red-100 p-3 dark:bg-red-950">
          <Text className="font-semibold text-red-800 dark:text-red-300">Did not go through</Text>
          <Text className="text-xs text-red-800 dark:text-red-300">{result.message}</Text>
        </View>
      ) : null}

      <Text className="text-xs text-neutral-500 dark:text-neutral-400">
        Swap routed by Jupiter. Tokenized stocks are not offered to US persons and are not shares held in your name. Not
        financial advice.
      </Text>
    </Card>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-sm text-neutral-500 dark:text-neutral-400">{label}</Text>
      <Text className="text-sm font-semibold text-neutral-900 dark:text-white">{value}</Text>
    </View>
  )
}
