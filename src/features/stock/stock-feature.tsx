import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { Card } from 'heroui-native/card'
import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatFiat, formatPct, formatUsd, timeAgo } from '@/features/aisle/format'
import { useChart, useFiatRate, useStock, useTrades } from '@/features/aisle/queries'
import { useCurrency } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { Sparkline } from '@/features/aisle/ui/sparkline'
import { addAlert, enableAlerts, removeAlert, useAlerts } from '@/features/alerts/alerts'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { formatError } from '@/features/wallet/util/format-error'
import { StockFeatureBuy } from './stock-feature-buy'

const RANGES = ['1d', '7d', '30d'] as const
const UP = '#16A34A'
const DOWN = '#EF4444'

export function StockFeature({ id }: { id: string }) {
  const stock = useStock(id)

  if (stock.isLoading) {
    return (
      <ShellUiPage centered>
        <ActivityIndicator />
      </ShellUiPage>
    )
  }
  if (!stock.data) {
    return (
      <ShellUiPage>
        <Text className="font-semibold text-red-600">Could not load this stock</Text>
        <Text className="text-neutral-600 dark:text-neutral-300">{formatError(stock.error)}</Text>
        <Pressable accessibilityRole="button" onPress={() => void stock.refetch()}>
          <Text className="font-semibold text-[#12B76A]">Try again</Text>
        </Pressable>
      </ShellUiPage>
    )
  }

  const data = stock.data
  return (
    <ShellUiPage contentContainerClassName="pb-8">
      <Header stock={data} />
      <Chart stock={data} />
      <Gap stock={data} />
      <Pool stock={data} />
      <StockFeatureBuy stock={data} />
      <Alerts stock={data} />
      <Trades id={data.id} />
      <Attribution />
    </ShellUiPage>
  )
}

function Header({ stock }: { stock: StockDetail }) {
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const up = (stock.change24h ?? 0) >= 0
  const local = currency === 'usd' ? null : formatFiat(stock.price, currency, rate.data)

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-3">
        {stock.image ? (
          <Image
            accessibilityIgnoresInvertColors
            className="h-12 w-12 rounded-full bg-neutral-200"
            source={{ uri: stock.image }}
          />
        ) : null}
        <View className="flex-1">
          <Text className="text-2xl font-extrabold text-neutral-900 dark:text-white">{stock.name}</Text>
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            {stock.symbol.toUpperCase()} · token {stock.tokenSymbol ?? '—'}
            {stock.issuer ? ` by ${stock.issuer}` : ''}
          </Text>
        </View>
      </View>
      <View className="flex-row items-end gap-3">
        <Text className="text-4xl font-extrabold text-neutral-900 dark:text-white">{formatUsd(stock.price, 2)}</Text>
        <Text className={up ? 'pb-1 text-lg font-semibold text-green-600' : 'pb-1 text-lg font-semibold text-red-500'}>
          {formatPct(stock.change24h)}
        </Text>
      </View>
      {local ? <Text className="text-sm text-neutral-500 dark:text-neutral-400">≈ {local} per share</Text> : null}
    </View>
  )
}

function Chart({ stock }: { stock: StockDetail }) {
  const { width } = useWindowDimensions()
  const [range, setRange] = useState<(typeof RANGES)[number]>('7d')
  const chart = useChart(stock.id, range)
  const fromPool = chart.data?.points.map((point) => point.c) ?? []
  // The aggregate 7-day line is the fallback when the pool has no candles for the range.
  const values = fromPool.length > 1 ? fromPool : (stock.sparkline7d ?? [])
  const up = values.length > 1 ? values[values.length - 1] >= values[0] : true

  return (
    <View className="gap-2">
      {chart.isLoading ? (
        <View className="h-40 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <Sparkline color={up ? UP : DOWN} fill height={160} values={values} width={width - 32} />
      )}
      <View className="flex-row gap-2">
        {RANGES.map((option) => (
          <Pressable
            accessibilityLabel={`Chart range ${option}`}
            accessibilityRole="button"
            accessibilityState={{ selected: range === option }}
            className={
              range === option
                ? 'rounded-full bg-neutral-900 px-4 py-2 dark:bg-white'
                : 'rounded-full border border-neutral-300 px-4 py-2 dark:border-neutral-700'
            }
            key={option}
            onPress={() => setRange(option)}
          >
            <Text
              className={
                range === option ? 'font-semibold text-white dark:text-black' : 'text-neutral-600 dark:text-neutral-300'
              }
            >
              {option.toUpperCase()}
            </Text>
          </Pressable>
        ))}
        <View className="flex-1 items-end justify-center">
          <Text className="text-xs text-neutral-500 dark:text-neutral-400">
            24h {formatUsd(stock.low24h, 2)} – {formatUsd(stock.high24h, 2)}
          </Text>
        </View>
      </View>
    </View>
  )
}

function Gap({ stock }: { stock: StockDetail }) {
  if (stock.gapPct === null || !stock.pool) return null
  const gap = stock.gapPct
  const wide = Math.abs(gap) >= 1
  return (
    <Card className="gap-2 p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons color={wide ? '#D97706' : '#12B76A'} name="git-compare-outline" size={20} />
        <Card.Title className="flex-1 text-lg font-bold">Token against the asset</Card.Title>
        <Text className={wide ? 'text-lg font-bold text-amber-600' : 'text-lg font-bold text-green-600'}>
          {formatPct(gap)}
        </Text>
      </View>
      <Text className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
        This token trades at {formatUsd(stock.pool.priceUsd, 2)} in its Solana pool. CoinGecko’s price for the asset
        across all tokenized markets is {formatUsd(stock.price, 2)}.{' '}
        {wide
          ? gap > 0
            ? 'You would pay more than the asset is worth elsewhere. Common when US markets are closed.'
            : 'It is cheaper here than elsewhere. Check liquidity before assuming it is a bargain.'
          : 'The two agree closely.'}
      </Text>
    </Card>
  )
}

function Pool({ stock }: { stock: StockDetail }) {
  const pool = stock.pool
  if (!pool) {
    return (
      <Card className="p-4">
        <Text className="text-sm text-neutral-600 dark:text-neutral-300">
          No Solana pool found for this token yet, so there is no liquidity to trade against.
        </Text>
      </Card>
    )
  }
  const buys = pool.buys24h ?? 0
  const sells = pool.sells24h ?? 0
  const total = buys + sells
  return (
    <Card className="gap-3 p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons color="#12B76A" name="water-outline" size={20} />
        <Card.Title className="flex-1 text-lg font-bold">Liquidity</Card.Title>
        <Text className="text-xs text-neutral-500 dark:text-neutral-400">
          {pool.name ?? 'Pool'}
          {pool.dex ? ` · ${pool.dex}` : ''}
        </Text>
      </View>
      <View className="flex-row">
        <Stat label="In the pool" value={formatUsd(pool.liquidityUsd)} />
        <Stat label="Traded 24h" value={formatUsd(pool.volume24hUsd)} />
        <Stat label="Market cap" value={formatUsd(stock.marketCap)} />
      </View>
      {total > 0 ? (
        <View className="gap-1">
          <View className="h-2 flex-row overflow-hidden rounded-full bg-red-400">
            <View className="bg-green-500" style={{ width: `${(buys / total) * 100}%` }} />
          </View>
          <Text className="text-xs text-neutral-500 dark:text-neutral-400">
            {buys} buys · {sells} sells in the last 24 hours
          </Text>
        </View>
      ) : null}
    </Card>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-xs text-neutral-500 dark:text-neutral-400">{label}</Text>
      <Text className="text-base font-bold text-neutral-900 dark:text-white">{value}</Text>
    </View>
  )
}

function Alerts({ stock }: { stock: StockDetail }) {
  const [alerts] = useAlerts()
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const mine = alerts.filter((alert) => alert.stockId === stock.id)
  const target = Number(text.replace(',', '.'))
  const valid = Number.isFinite(target) && target > 0 && stock.price !== null

  async function add() {
    if (!valid || stock.price === null) return
    if (!(await enableAlerts())) {
      setMessage('Notifications are off for Aisle. Turn them on in Android settings to get alerts.')
      return
    }
    addAlert({
      kind: target >= stock.price ? 'above' : 'below',
      price: target,
      stockId: stock.id,
      symbol: stock.symbol,
    })
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    setText('')
    setMessage(null)
  }

  return (
    <Card className="gap-3 p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons color="#12B76A" name="notifications-outline" size={20} />
        <Card.Title className="flex-1 text-lg font-bold">Price alert</Card.Title>
      </View>
      <View className="flex-row gap-2">
        <TextInput
          accessibilityLabel="Alert price in dollars"
          className="h-12 flex-1 rounded-xl border border-neutral-300 px-3 text-base text-neutral-900 dark:border-neutral-700 dark:text-white"
          keyboardType="decimal-pad"
          onChangeText={setText}
          placeholder={stock.price ? `e.g. ${(stock.price * 0.95).toFixed(2)}` : 'Price in $'}
          placeholderTextColor="#9CA3AF"
          value={text}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !valid }}
          className={
            valid
              ? 'h-12 justify-center rounded-xl bg-[#12B76A] px-4'
              : 'h-12 justify-center rounded-xl bg-neutral-300 px-4 dark:bg-neutral-800'
          }
          disabled={!valid}
          onPress={() => void add()}
        >
          <Text className="font-semibold text-white">Notify me</Text>
        </Pressable>
      </View>
      {message ? <Text className="text-xs text-amber-600 dark:text-amber-400">{message}</Text> : null}
      {mine.map((alert) => (
        <View className="flex-row items-center gap-2" key={alert.id}>
          <Ionicons
            color={alert.firedAt ? '#9CA3AF' : '#12B76A'}
            name={alert.kind === 'above' ? 'trending-up' : 'trending-down'}
            size={18}
          />
          <Text className="flex-1 text-sm text-neutral-700 dark:text-neutral-200">
            {alert.kind === 'above' ? 'At or above' : 'At or below'} {formatUsd(alert.price, 2)}
            {alert.firedAt ? ` · sent ${timeAgo(alert.firedAt / 1000)}` : ''}
          </Text>
          <Pressable
            accessibilityLabel="Remove alert"
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center"
            onPress={() => removeAlert(alert.id)}
          >
            <Ionicons color="#9CA3AF" name="close" size={18} />
          </Pressable>
        </View>
      ))}
      <Text className="text-xs text-neutral-500 dark:text-neutral-400">
        Checked every minute while Aisle is open and about every 15 minutes in the background.
      </Text>
    </Card>
  )
}

function Trades({ id }: { id: string }) {
  const trades = useTrades(id)
  if (!trades.data?.length) return null
  return (
    <Card className="gap-2 p-4">
      <Card.Title className="text-lg font-bold">Latest trades</Card.Title>
      {trades.data.slice(0, 8).map((trade) => (
        <Pressable
          accessibilityRole="link"
          className="flex-row items-center gap-2 py-1"
          key={`${trade.tx}-${trade.t}-${trade.usd}`}
          onPress={() => void Linking.openURL(`https://solscan.io/tx/${trade.tx}`)}
        >
          <Text
            className={trade.side === 'buy' ? 'w-10 font-semibold text-green-600' : 'w-10 font-semibold text-red-500'}
          >
            {trade.side === 'buy' ? 'Buy' : 'Sell'}
          </Text>
          <Text className="flex-1 text-sm text-neutral-800 dark:text-neutral-100">{formatUsd(trade.usd, 2)}</Text>
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">at {formatUsd(trade.priceUsd, 2)}</Text>
          <Text className="w-16 text-right text-xs text-neutral-500 dark:text-neutral-400">{timeAgo(trade.t)}</Text>
        </Pressable>
      ))}
    </Card>
  )
}
