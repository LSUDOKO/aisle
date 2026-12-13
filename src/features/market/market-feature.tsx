import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import type { Stock } from '@/features/aisle/api'
import { formatPct, formatUsd } from '@/features/aisle/format'
import { useStocks } from '@/features/aisle/queries'
import { Attribution } from '@/features/aisle/ui/attribution'
import {
  Chip,
  Cta,
  Delta,
  EmptyState,
  ink,
  Label,
  Money,
  Perforation,
  SearchField,
  Skeleton,
  Tag,
  TokenAvatar,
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
    <View className="flex-1 bg-white dark:bg-[#0B1F14]">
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
        <View accessibilityLabel="Loading stocks" className="px-4">
          <Skeleton className="mb-2 h-4 w-48" />
          {SKELETON_ROWS.map((row) => (
            <View key={row}>
              {row > 0 ? <Perforation /> : null}
              <SkeletonRow />
            </View>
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
          ItemSeparatorComponent={Perforation}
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
            <View className="gap-2 pb-1">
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

function StockRow({ onPress, sort, stock }: { onPress: () => void; sort: MarketSort; stock: Stock }) {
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
      className="min-h-[68px] flex-row items-center gap-3 py-3 active:opacity-60"
      onPress={onPress}
    >
      <TokenAvatar image={stock.image} symbol={stock.symbol} />
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
          {stock.name}
        </Text>
        <View className="flex-row items-center gap-2">
          <Money className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{ticker}</Money>
          <Money className="flex-1 text-xs text-neutral-600 dark:text-neutral-400" numberOfLines={1}>
            {metric}
          </Money>
        </View>
      </View>
      <View className="items-end gap-0.5">
        <Money className="text-base font-medium">{formatUsd(stock.price, 2)}</Money>
        <Delta value={stock.change24h} />
      </View>
    </Pressable>
  )
}

// The same boxes as a StockRow, so the list does not move when prices arrive.
function SkeletonRow() {
  return (
    <View className="min-h-[68px] flex-row items-center gap-3 py-3">
      <Skeleton className="h-10 w-10 rounded-full" />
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
