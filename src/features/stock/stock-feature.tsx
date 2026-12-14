import { Stack } from 'expo-router/stack'
import { cn } from 'heroui-native/utils'
import { useRef, useState, type ComponentRef } from 'react'
import { ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatFiat, formatUsd } from '@/features/aisle/format'
import { useFiatRate, useStock } from '@/features/aisle/queries'
import { useCurrency } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { Cta, Delta, EmptyState, Money, Skeleton, Tag, TokenAvatar } from '@/features/aisle/ui/kit'
import { PriceAlertCard } from '@/features/alerts/ui/price-alert-card'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { formatError } from '@/features/wallet/util/format-error'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'

import { StockFeatureBuy } from './stock-feature-buy'
import { StockFeatureDevnetTrade } from './stock-feature-devnet-trade'
import { DEVNET } from './devnet'
import { copy, Notice } from './ui/pieces'
import { PriceChart } from './ui/price-chart'
import { GapCard, PoolCard, TradesCard } from './ui/stock-cards'

export function StockFeature({ id }: { id: string }) {
  const stock = useStock(id)

  if (stock.isLoading) {
    return (
      <ShellUiPage>
        <StockSkeleton />
      </ShellUiPage>
    )
  }
  if (!stock.data) {
    return (
      <ShellUiPage centered>
        <EmptyState
          action={
            <Cta icon="refresh" loading={stock.isFetching} onPress={() => void stock.refetch()}>
              Try again
            </Cta>
          }
          body={formatError(stock.error)}
          icon="cloud-offline-outline"
          title="Could not load this stock"
        />
      </ShellUiPage>
    )
  }

  return <StockPage fetchedAt={new Date(stock.dataUpdatedAt).toISOString()} stale={stock.isError} stock={stock.data} />
}

// Decision data first (price, chart, gap, liquidity), then the trade card, then alerts and trades.
// The bottom bar keeps the price and the way to the trade card in reach until the card is on screen.
function StockPage({ fetchedAt, stale, stock }: { fetchedAt: string; stale: boolean; stock: StockDetail }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const { cluster } = useAppCluster()
  const trade = useRef({ height: 0, y: 0 })
  const [tradeInView, setTradeInView] = useState(false)
  const symbol = stock.tokenSymbol ?? stock.symbol.toUpperCase()

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, layoutMeasurement } = event.nativeEvent
    const { height, y } = trade.current
    setTradeInView(contentOffset.y + layoutMeasurement.height > y + 160 && contentOffset.y < y + height - 80)
  }

  return (
    <View className="flex-1 bg-white dark:bg-[#0B1F14]">
      <Stack.Screen options={{ title: symbol }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-4 pb-8 pt-2"
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll}
        ref={scroll}
        scrollEventThrottle={64}
      >
        <Hero stock={stock} />
        {stale ? (
          <Notice tone="warn">These are the last prices Aisle received. The latest refresh failed.</Notice>
        ) : null}
        <PriceChart stock={stock} />
        <GapCard stock={stock} />
        <PoolCard stock={stock} />
        <View
          onLayout={(event) => {
            trade.current = { height: event.nativeEvent.layout.height, y: event.nativeEvent.layout.y }
          }}
        >
          {cluster.id === DEVNET ? <StockFeatureDevnetTrade stock={stock} /> : <StockFeatureBuy stock={stock} />}
        </View>
        <PriceAlertCard stock={stock} />
        <TradesCard id={stock.id} />
        <Attribution fetchedAt={fetchedAt} />
      </ScrollView>

      {tradeInView ? null : (
        <View className="flex-row items-center gap-3 border-t border-black/10 bg-white px-4 py-2 dark:border-white/15 dark:bg-[#0B1F14]">
          <View className="flex-1">
            <Text className={cn('text-xs font-semibold', copy.soft)} numberOfLines={1}>
              {symbol}
            </Text>
            <View className="flex-row items-center gap-2">
              <Money className="text-lg font-bold">{formatUsd(stock.price, 2)}</Money>
              <Delta value={stock.change24h} />
            </View>
          </View>
          <Cta
            className="px-6"
            icon="receipt-outline"
            onPress={() => scroll.current?.scrollTo({ animated: true, y: Math.max(0, trade.current.y - 8) })}
          >
            Buy or sell
          </Cta>
        </View>
      )}
    </View>
  )
}

function Hero({ stock }: { stock: StockDetail }) {
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const local = currency === 'usd' ? null : formatFiat(stock.price, currency, rate.data)
  const ticker = stock.symbol.toUpperCase()

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <TokenAvatar image={stock.image} size={52} symbol={stock.symbol} />
        <View className="flex-1 gap-0.5">
          <Text accessibilityRole="header" className={cn('text-2xl font-extrabold', copy.strong)} numberOfLines={2}>
            {stock.name}
          </Text>
          <Text className={cn('text-sm', copy.soft)}>
            {stock.tokenSymbol ?? ticker} token{stock.issuer ? `, issued by ${stock.issuer}` : ''}
          </Text>
        </View>
        <View>
          <Tag>{ticker}</Tag>
        </View>
      </View>
      <View>
        <View
          accessibilityLabel={`${formatUsd(stock.price, 2)} per share, ${stock.change24h === null ? 'change unknown' : `${stock.change24h >= 0 ? 'up' : 'down'} ${Math.abs(stock.change24h).toFixed(2)} percent`} in 24 hours`}
          accessible
          className="flex-row items-end gap-3"
        >
          <Money className="text-4xl font-extrabold">{formatUsd(stock.price, 2)}</Money>
          <View className="flex-row items-center gap-1.5 pb-1.5">
            <Delta className="text-base" value={stock.change24h} />
            <Text className={cn('text-sm', copy.soft)}>24h</Text>
          </View>
        </View>
        {/* The line is always there, so the page does not jump when the exchange rate arrives. */}
        <Text className={cn('min-h-5 text-sm', copy.soft)}>
          {currency === 'usd'
            ? 'Per share, in US dollars'
            : local
              ? `About ${local} per share`
              : rate.isError
                ? `No ${currency.toUpperCase()} rate right now`
                : ' '}
        </Text>
      </View>
    </View>
  )
}

function StockSkeleton() {
  return (
    <View accessibilityLabel="Loading stock" accessible className="gap-6">
      <View className="flex-row items-center gap-3">
        <Skeleton className="h-13 w-13 rounded-full" />
        <View className="flex-1 gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </View>
      </View>
      <View className="gap-2">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-4 w-36" />
      </View>
      <Skeleton className="h-40" />
      <Skeleton className="h-11" />
      <Skeleton className="h-44 rounded-3xl" />
      <Skeleton className="h-44 rounded-3xl" />
    </View>
  )
}
