import Ionicons from '@expo/vector-icons/Ionicons'
import { Fragment, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import type { Stock } from '@/features/aisle/api'
import { formatPct, formatUsd, timeAgo } from '@/features/aisle/format'
import type { ShelfItem } from '@/features/aisle/storage'
import { Delta, EmptyState, ink, Money, Paper, Perforation, Skeleton, TokenAvatar } from '@/features/aisle/ui/kit'

const SHOWN = 12

// Everything scanned so far, newest first, as the rows of one glass card. Home shows a shorter cut of it
// (`limit`, `title`, `action`, `empty`).
export function ScanUiShelf({
  action,
  empty,
  items,
  limit = SHOWN,
  onOpen,
  stockFor,
  stocksLoading,
  title = 'Your shelf',
}: {
  action?: ReactNode
  empty?: ReactNode
  items: ShelfItem[]
  limit?: number
  onOpen: (stockId: string) => void
  stockFor: (id: string) => Stock | undefined
  stocksLoading: boolean
  title?: string
}) {
  const shown = items.slice(0, limit)
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {title}
        </Text>
        {action ? (
          action
        ) : items.length > 0 ? (
          <Money className="text-xs text-neutral-600 dark:text-neutral-400">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </Money>
        ) : null}
      </View>
      <Paper flush>
        {shown.length === 0
          ? (empty ?? (
              <EmptyState
                body="Scan a product and it lands here with today's price for the company behind it."
                icon="receipt-outline"
                title="Nothing on your shelf yet"
              />
            ))
          : shown.map((item, index) => (
              <Fragment key={`${item.stockId}-${item.at}`}>
                {index > 0 ? <Perforation className="ml-[68px] mr-4" /> : null}
                <ShelfRow
                  item={item}
                  loading={stocksLoading}
                  onPress={() => onOpen(item.stockId)}
                  stock={stockFor(item.stockId)}
                />
              </Fragment>
            ))}
      </Paper>
    </View>
  )
}

function ShelfRow({
  item,
  loading,
  onPress,
  stock,
}: {
  item: ShelfItem
  loading: boolean
  onPress: () => void
  stock: Stock | undefined
}) {
  const title = item.product ?? item.company
  const when = timeAgo(item.at / 1000)
  const price = stock ? `${formatUsd(stock.price, 2)}, ${formatPct(stock.change24h)} in 24 hours` : 'price not listed'
  return (
    <Pressable
      accessibilityLabel={`${title}, made by ${item.company}, ${price}`}
      accessibilityRole="button"
      className="min-h-16 flex-row items-center gap-3 px-4 py-3 active:opacity-60"
      onPress={onPress}
    >
      {stock ? (
        <TokenAvatar image={stock.image} size={40} symbol={stock.symbol} />
      ) : (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
          <Ionicons color={ink.muted} name="pricetag-outline" size={18} />
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
          {title}
        </Text>
        <Text className="font-sans text-xs text-neutral-600 dark:text-neutral-400" numberOfLines={1}>
          {title === item.company ? when : `${item.company} · ${when}`}
        </Text>
      </View>
      {/* A fixed column, so a row does not shift when its price arrives. */}
      <View className="w-24 items-end gap-0.5">
        {stock ? (
          <>
            <Money className="text-base font-semibold">{formatUsd(stock.price, 2)}</Money>
            <Delta className="text-xs" pill value={stock.change24h} />
          </>
        ) : loading ? (
          <>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-12" />
          </>
        ) : (
          <Money className="text-base text-neutral-600 dark:text-neutral-400">{formatUsd(null)}</Money>
        )}
      </View>
      <Ionicons color={ink.muted} name="chevron-forward" size={16} />
    </Pressable>
  )
}
