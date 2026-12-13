import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, Text, TextInput, View } from 'react-native'

import type { Stock } from '@/features/aisle/api'
import { formatPct, formatUsd } from '@/features/aisle/format'
import { useStocks } from '@/features/aisle/queries'
import { Attribution } from '@/features/aisle/ui/attribution'
import { checkAlerts } from '@/features/alerts/alerts'
import { formatError } from '@/features/wallet/util/format-error'

export function MarketFeature() {
  const router = useRouter()
  const stocks = useStocks()
  const [query, setQuery] = useState('')

  // Every fresh price list is also checked against the user's alerts while the app is open.
  useEffect(() => {
    if (stocks.data) void checkAlerts(stocks.data).catch(() => undefined)
  }, [stocks.data])

  const needle = query.trim().toLowerCase()
  const rows = (stocks.data ?? []).filter(
    (stock) =>
      !needle ||
      stock.name.toLowerCase().includes(needle) ||
      stock.symbol.toLowerCase().includes(needle) ||
      (stock.tokenSymbol ?? '').toLowerCase().includes(needle),
  )

  return (
    <View className="flex-1 bg-white dark:bg-black">
      <View className="px-4 pb-2">
        <TextInput
          accessibilityLabel="Search tokenized stocks"
          autoCapitalize="none"
          autoCorrect={false}
          className="h-12 rounded-xl border border-neutral-300 px-3 text-base text-neutral-900 dark:border-neutral-700 dark:text-white"
          onChangeText={setQuery}
          placeholder="Search company or ticker"
          placeholderTextColor="#9CA3AF"
          value={query}
        />
      </View>
      {stocks.isLoading ? (
        <ActivityIndicator className="mt-10" />
      ) : stocks.isError && !stocks.data ? (
        <View className="gap-2 p-4">
          <Text className="font-semibold text-red-600">Could not load stocks</Text>
          <Text className="text-neutral-600 dark:text-neutral-300">{formatError(stocks.error)}</Text>
          <Pressable accessibilityRole="button" onPress={() => void stocks.refetch()}>
            <Text className="font-semibold text-[#12B76A]">Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 16 }}
          data={rows}
          keyExtractor={(stock) => stock.id}
          ListEmptyComponent={
            <Text className="py-8 text-center text-neutral-500 dark:text-neutral-400">
              No tokenized stock on Solana matches “{query}”.
            </Text>
          }
          ListFooterComponent={<Attribution />}
          refreshControl={<RefreshControl onRefresh={() => void stocks.refetch()} refreshing={stocks.isRefetching} />}
          renderItem={({ item }) => <StockRow onPress={() => router.push(`/market/${item.id}`)} stock={item} />}
        />
      )}
    </View>
  )
}

function StockRow({ onPress, stock }: { onPress: () => void; stock: Stock }) {
  const up = (stock.change24h ?? 0) >= 0
  return (
    <Pressable
      accessibilityLabel={`${stock.name}, ${formatUsd(stock.price, 2)}, ${formatPct(stock.change24h)} today`}
      accessibilityRole="button"
      className="flex-row items-center gap-3 border-b border-neutral-100 py-3 dark:border-neutral-900"
      onPress={onPress}
    >
      {stock.image ? (
        <Image
          accessibilityIgnoresInvertColors
          className="h-10 w-10 rounded-full bg-neutral-200"
          source={{ uri: stock.image }}
        />
      ) : (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-800">
          <Text className="font-bold text-neutral-700 dark:text-neutral-200">
            {stock.symbol.slice(0, 2).toUpperCase()}
          </Text>
        </View>
      )}
      <View className="flex-1">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
          {stock.name}
        </Text>
        <Text className="text-xs text-neutral-500 dark:text-neutral-400">
          {stock.tokenSymbol ?? stock.symbol.toUpperCase()} · vol {formatUsd(stock.volume24h)}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white">{formatUsd(stock.price, 2)}</Text>
        <Text className={up ? 'text-sm font-medium text-green-600' : 'text-sm font-medium text-red-500'}>
          {formatPct(stock.change24h)}
        </Text>
      </View>
    </Pressable>
  )
}
