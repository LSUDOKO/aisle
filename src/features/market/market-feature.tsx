import { useRouter } from 'expo-router'
import { cn } from 'heroui-native/utils'
import { useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import type { Stock } from '@/features/aisle/api'
import { formatPct, formatUsd } from '@/features/aisle/format'
import { useStocks } from '@/features/aisle/queries'
import { Attribution } from '@/features/aisle/ui/attribution'
import {
  Backdrop,
  Chip,
  Cta,
  Delta,
  EmptyState,
  glass,
  ink,
  Label,
  Money,
  SearchField,
  Skeleton,
  Tag,
  TokenAvatar,
  useGlassRim,
} from '@/features/aisle/ui/kit'
import { checkAlerts } from '@/features/alerts/alerts'
import { MARKET_SORTS, marketRows, type MarketSort } from '@/features/market/market-sort'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { formatError } from '@/features/wallet/util/format-error'

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6]

export function MarketFeature() {
  const router = useRouter()
  const { backgroundColor } = useTheme()
  const stocks = useStocks()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<MarketSort>('cap')

  // Every fresh price list is also checked against the user's alerts while the app is open.
  useEffect(() => {
    if (stocks.data) void checkAlerts(stocks.data).catch(() => undefined)
  }, [stocks.data])

  const rows = marketRows(stocks.data ?? [], query, sort)
  const failed = stocks.isError && !stocks.data

  return (
    <View className="flex-1">
      <Backdrop />
      <View className="gap-3 pb-3 pt-1">
        <SearchField
          accessibilityLabel="Search tokenized stocks"
          className="mx-4"
          onChangeText={setQuery}
          placeholder="Search company or ticker"
          value={query}
        />
        <ScrollView
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
        >
          {MARKET_SORTS.map((option) => (
            <Chip
              accessibilityLabel={`${option.label}: ${option.hint}`}
              key={option.value}
              onPress={() => setSort(option.value)}
              selected={sort === option.value}
            >
              {option.label}
            </Chip>
          ))}
        </ScrollView>
      </View>

      {stocks.isLoading ? (
        <View accessibilityLabel="Loading stocks" className="gap-2 px-4">
          <Skeleton className="mb-1 h-4 w-48" />
          {SKELETON_ROWS.map((row) => (
            <SkeletonRow key={row} />
          ))}
        </View>
      ) : failed ? (
        <EmptyState
          action={<Cta onPress={() => void stocks.refetch()}>Try again</Cta>}
          body={formatError(stocks.error)}
          icon="cloud-offline-outline"
          title="Could not load stocks"
        />
      ) : (
        <FlatList
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24, paddingHorizontal: 16 }}
          data={rows}
          ItemSeparatorComponent={RowGap}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          keyExtractor={(stock) => stock.id}
          ListEmptyComponent={
            query.trim() ? (
              <EmptyState
                action={
                  <Cta onPress={() => setQuery('')} variant="ghost">
                    Clear search
                  </Cta>
                }
                body="Try a company name, or a ticker such as AAPL."
                icon="search-outline"
                title={`No match for “${query.trim()}”`}
              />
            ) : (
              <EmptyState
                action={
                  sort === 'cap' ? undefined : (
                    <Cta onPress={() => setSort('cap')} variant="ghost">
                      Show all stocks
                    </Cta>
                  )
                }
                body={
                  sort === 'gainers'
                    ? 'No stock is up over the last 24 hours.'
                    : sort === 'losers'
                      ? 'No stock is down over the last 24 hours.'
                      : 'No tokenized stocks are listed right now. Pull down to check again.'
                }
                icon="storefront-outline"
                title="Nothing to show"
              />
            )
          }
          ListFooterComponent={
            <Attribution fetchedAt={stocks.dataUpdatedAt ? new Date(stocks.dataUpdatedAt).toISOString() : undefined} />
          }
          ListFooterComponentStyle={{ marginTop: 'auto' }}
          ListHeaderComponent={
            <View className="gap-2 pb-2">
              {stocks.isError ? (
                <Tag icon="cloud-offline-outline" tone="warn">
                  Offline. These are the last prices loaded.
                </Tag>
              ) : null}
              <View className="flex-row items-center justify-between">
                <Label>
                  {rows.length} {rows.length === 1 ? 'stock' : 'stocks'} on Solana
                </Label>
                <Label>Price, 24h</Label>
              </View>
            </View>
          }
          refreshControl={
            <RefreshControl
              colors={[ink.brand]}
              onRefresh={() => void stocks.refetch()}
              progressBackgroundColor={backgroundColor}
              refreshing={stocks.isRefetching}
              tintColor={ink.brand}
            />
          }
          renderItem={({ item }) => (
            <StockRow onPress={() => router.push(`/market/${item.id}`)} sort={sort} stock={item} />
          )}
        />
      )}
    </View>
  )
}

function RowGap() {
  return <View className="h-2" />
}

// One stock as a glass row card: logo, name and ticker, then price and the 24h move in a tinted pill.
function StockRow({ onPress, sort, stock }: { onPress: () => void; sort: MarketSort; stock: Stock }) {
  const rim = useGlassRim()
  const ticker = stock.tokenSymbol ?? stock.symbol.toUpperCase()
  // The second figure follows the sort: volume when ranking by trading, size otherwise.
  const metric =
    sort === 'traded' || stock.marketCap === null
      ? `Vol ${formatUsd(stock.volume24h)}`
      : `Cap ${formatUsd(stock.marketCap)}`
  return (
    <Pressable
      accessibilityLabel={`${stock.name}, ${ticker}, ${formatUsd(stock.price, 2)}, ${formatPct(stock.change24h)} in 24 hours`}
      accessibilityRole="button"
      className={cn('min-h-[72px] flex-row items-center gap-3 rounded-2xl px-4 py-3 active:opacity-70', glass)}
      onPress={onPress}
      style={{ boxShadow: rim }}
    >
      <TokenAvatar image={stock.image} size={42} symbol={stock.symbol} />
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
          {stock.name}
        </Text>
        <View className="flex-row items-center gap-2">
          <View className="rounded-md bg-black/5 px-1.5 py-0.5 dark:bg-white/10">
            <Money className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-200">{ticker}</Money>
          </View>
          <Money className="flex-1 text-xs text-neutral-600 dark:text-neutral-400" numberOfLines={1}>
            {metric}
          </Money>
        </View>
      </View>
      <View className="items-end gap-1">
        <Money className="text-base font-semibold">{formatUsd(stock.price, 2)}</Money>
        <Delta className="text-xs" pill value={stock.change24h} />
      </View>
    </Pressable>
  )
}

// The same boxes as a StockRow, so the list does not move when prices arrive.
function SkeletonRow() {
  return (
    <View className={cn('min-h-[72px] flex-row items-center gap-3 rounded-2xl px-4 py-3', glass)}>
      <Skeleton className="h-[42px] w-[42px] rounded-full" />
      <View className="flex-1 gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-24" />
      </View>
      <View className="items-end gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-14" />
      </View>
    </View>
  )
}
