import Ionicons from '@expo/vector-icons/Ionicons'
import type { Account } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { Card } from 'heroui-native/card'
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native'

import { formatFiat, formatPct, formatShares, formatUsd } from '@/features/aisle/format'
import { useFiatRate, useHoldings } from '@/features/aisle/queries'
import { useCurrency } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { formatError } from '@/features/wallet/util/format-error'

export function BasketFeatureHoldings({ account }: { account: Account }) {
  const router = useRouter()
  const holdings = useHoldings(account.address)
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const total = holdings.data?.totalUsd ?? 0
  const local = currency === 'usd' ? null : formatFiat(total, currency, rate.data)

  return (
    <Card className="gap-3 p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons color="#12B76A" name="basket-outline" size={22} />
        <Card.Title className="flex-1 text-xl font-bold">Your basket</Card.Title>
        <Pressable
          accessibilityLabel="Refresh basket"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center"
          onPress={() => void holdings.refetch()}
        >
          <Ionicons color="#12B76A" name={holdings.isFetching ? 'sync-outline' : 'refresh-outline'} size={20} />
        </Pressable>
      </View>

      {holdings.isLoading ? (
        <ActivityIndicator />
      ) : holdings.isError && !holdings.data ? (
        <Text className="text-sm text-red-600 dark:text-red-400">{formatError(holdings.error)}</Text>
      ) : (
        <>
          <View>
            <Text className="text-3xl font-extrabold text-neutral-900 dark:text-white">{formatUsd(total, 2)}</Text>
            <Text className="text-sm text-neutral-500 dark:text-neutral-400">
              {local ? `≈ ${local} · ` : ''}in tokenized stocks
            </Text>
          </View>
          {holdings.data?.holdings.length === 0 ? (
            <Text className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              No tokenized stocks in this wallet yet. Scan something you bought today and own a piece of who made it.
            </Text>
          ) : null}
          {holdings.data?.holdings.map((holding) => (
            <Pressable
              accessibilityRole="button"
              className="flex-row items-center gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-900"
              key={holding.mint}
              onPress={() => router.push(`/market/${holding.id}`)}
            >
              {holding.image ? (
                <Image
                  accessibilityIgnoresInvertColors
                  className="h-9 w-9 rounded-full bg-neutral-200"
                  source={{ uri: holding.image }}
                />
              ) : null}
              <View className="flex-1">
                <Text className="font-semibold text-neutral-900 dark:text-white">{holding.name}</Text>
                <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                  {formatShares(holding.amount)} shares · {formatUsd(holding.price, 2)}
                </Text>
              </View>
              <View className="items-end">
                <Text className="font-semibold text-neutral-900 dark:text-white">{formatUsd(holding.valueUsd, 2)}</Text>
                <Text className={(holding.change24h ?? 0) >= 0 ? 'text-xs text-green-600' : 'text-xs text-red-500'}>
                  {formatPct(holding.change24h)}
                </Text>
              </View>
            </Pressable>
          ))}
        </>
      )}
      <Attribution />
    </Card>
  )
}
