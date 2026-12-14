import Ionicons from '@expo/vector-icons/Ionicons'
import * as Linking from 'expo-linking'
import { cn } from 'heroui-native/utils'
import { Pressable, Text, View } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatPct, formatUsd, timeAgo } from '@/features/aisle/format'
import { useTrades } from '@/features/aisle/queries'
import { Cta, ink, LineItem, Money, Paper, Perforation, Skeleton, Tag } from '@/features/aisle/ui/kit'
import { formatError } from '@/features/wallet/util/format-error'
import { CardTitle, copy, Notice } from './pieces'

// Is the token priced like the asset it tracks? One sentence first, then the two prices and the gap.
export function GapCard({ stock }: { stock: StockDetail }) {
  if (stock.poolStale) {
    return (
      <Paper>
        <CardTitle icon="git-compare-outline">Token against the asset</CardTitle>
        <Notice title="No reliable pool price" tone="warn">
          The Solana pool for this token is too small or too quiet for its price to mean much, so Aisle does not compare
          it with the asset. A trade here could fill far from the price above.
        </Notice>
      </Paper>
    )
  }
  if (stock.gapPct === null || !stock.pool) return null
  const gap = stock.gapPct
  const wide = Math.abs(gap) >= 1
  const size = `${Math.abs(gap).toFixed(2)}%`
  const verdict = !wide
    ? 'This token trades within 1% of the price of the same asset across all tokenized markets. You pay about the going rate.'
    : gap > 0
      ? `Buying here costs ${size} more than the same asset across all tokenized markets. That is common while US markets are closed.`
      : `It is ${size} cheaper here than across all tokenized markets. Check the pool size below before calling it a bargain.`

  return (
    <Paper>
      <CardTitle
        icon="git-compare-outline"
        right={
          <View>
            <Tag icon={wide ? 'alert-circle' : 'checkmark-circle'} tone={wide ? 'warn' : 'up'}>
              {wide ? 'Wide gap' : 'In line'}
            </Tag>
          </View>
        }
      >
        Token against the asset
      </CardTitle>
      <Text className={cn('text-sm leading-relaxed', copy.body)}>{verdict}</Text>
      <Perforation />
      <View>
        <LineItem label="This token, in its Solana pool" value={formatUsd(stock.pool.priceUsd, 2)} />
        <LineItem label="The asset, on CoinGecko" value={formatUsd(stock.price, 2)} />
      </View>
      <Perforation />
      <LineItem emphasis label="Gap" tone={wide ? 'warn' : 'up'} value={formatPct(gap)} />
    </Paper>
  )
}

export function PoolCard({ stock }: { stock: StockDetail }) {
  const pool = stock.pool
  if (!pool) {
    return (
      <Paper>
        <CardTitle icon="water-outline">Liquidity</CardTitle>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>
          No Solana pool found for this token yet, so there is nothing to trade against.
        </Text>
        <LineItem label="Market cap" value={formatUsd(stock.marketCap)} />
      </Paper>
    )
  }
  const buys = pool.buys24h ?? 0
  const sells = pool.sells24h ?? 0
  const total = buys + sells

  return (
    <Paper>
      <CardTitle icon="water-outline">Liquidity</CardTitle>
      <Text className={cn('text-sm', copy.soft)}>
        {pool.name ?? 'Pool'}
        {pool.dex ? ` on ${pool.dex}` : ''}
      </Text>
      <View>
        <LineItem label="In the pool" value={formatUsd(pool.liquidityUsd)} />
        <LineItem label="Traded in 24 hours" value={formatUsd(pool.volume24hUsd)} />
        <LineItem label="Market cap" value={formatUsd(stock.marketCap)} />
      </View>
      <Perforation />
      {total > 0 ? (
        <View
          accessibilityLabel={`${buys} buys against ${sells} sells in the last 24 hours`}
          accessible
          className="gap-2"
        >
          <View className="flex-row justify-between">
            <View className="flex-row items-center gap-1">
              <Ionicons color={ink.up} name="arrow-up-circle" size={14} />
              <Money className="text-sm font-semibold">{buys}</Money>
              <Text className={cn('text-sm', copy.body)}>buys</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Text className={cn('text-sm', copy.body)}>sells</Text>
              <Money className="text-sm font-semibold">{sells}</Money>
              <Ionicons color={ink.down} name="arrow-down-circle" size={14} />
            </View>
          </View>
          <View className="h-2 flex-row gap-0.5">
            <View className="rounded-full" style={{ backgroundColor: ink.up, flex: buys }} />
            <View className="rounded-full" style={{ backgroundColor: ink.down, flex: sells }} />
          </View>
          <Text className={cn('text-xs', copy.soft)}>Buys against sells in the last 24 hours.</Text>
        </View>
      ) : (
        <Text className={cn('text-sm', copy.soft)}>No trades in this pool in the last 24 hours.</Text>
      )}
    </Paper>
  )
}

export function TradesCard({ id }: { id: string }) {
  const trades = useTrades(id)
  const rows = trades.data?.slice(0, 8) ?? []

  return (
    <Paper>
      <CardTitle icon="swap-vertical-outline">Latest trades</CardTitle>
      {trades.isLoading ? (
        <View className="gap-2">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton className="h-9" key={row} />
          ))}
        </View>
      ) : !trades.data ? (
        <>
          <Text className={cn('text-sm leading-relaxed', copy.body)}>
            Could not load trades. {formatError(trades.error)}
          </Text>
          <Cta icon="refresh" loading={trades.isFetching} onPress={() => void trades.refetch()} variant="secondary">
            Try again
          </Cta>
        </>
      ) : rows.length === 0 ? (
        <Text className={cn('text-sm', copy.soft)}>No trades in this pool yet.</Text>
      ) : (
        <View>
          {rows.map((trade) => {
            const buy = trade.side === 'buy'
            return (
              <Pressable
                accessibilityHint="Opens the transaction on Solscan."
                accessibilityLabel={`${buy ? 'Buy' : 'Sell'} of ${formatUsd(trade.usd, 2)} at ${formatUsd(trade.priceUsd, 2)}, ${timeAgo(trade.t)}`}
                accessibilityRole="link"
                className="min-h-11 flex-row items-center gap-2 active:opacity-60"
                key={`${trade.tx}-${trade.t}-${trade.usd}`}
                onPress={() => void Linking.openURL(`https://solscan.io/tx/${trade.tx}`)}
              >
                <View className="w-14 flex-row items-center gap-1">
                  <Ionicons color={buy ? ink.up : ink.down} name={buy ? 'arrow-up' : 'arrow-down'} size={14} />
                  <Text
                    className={cn(
                      'text-sm font-semibold',
                      buy ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400',
                    )}
                  >
                    {buy ? 'Buy' : 'Sell'}
                  </Text>
                </View>
                <Money className="flex-1 text-sm font-semibold">{formatUsd(trade.usd, 2)}</Money>
                <Money className={cn('text-xs', copy.soft)}>at {formatUsd(trade.priceUsd, 2)}</Money>
                <Text className={cn('w-14 text-right text-xs', copy.soft)}>{timeAgo(trade.t)}</Text>
              </Pressable>
            )
          })}
        </View>
      )}
    </Paper>
  )
}
