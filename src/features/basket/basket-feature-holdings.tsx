import type { Account } from '@wallet-ui/react-native-kit'
import { useRouter, type Href } from 'expo-router'
import { cn } from 'heroui-native/utils'
import { Fragment } from 'react'
import { Pressable, Text, View } from 'react-native'

import type { Holding } from '@/features/aisle/api'
import { formatFiat, formatPct, formatShares, formatUsd } from '@/features/aisle/format'
import { useFiatRate, useHoldings } from '@/features/aisle/queries'
import { useCurrency } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import {
  Cta,
  Delta,
  EmptyState,
  Label,
  Money,
  Paper,
  Perforation,
  Skeleton,
  TokenAvatar,
} from '@/features/aisle/ui/kit'
import { copy, IconButton, Notice } from '@/features/stock/ui/pieces'
import { formatError } from '@/features/wallet/util/format-error'

export function BasketFeatureHoldings({ account }: { account: Account }) {
  const router = useRouter()
  const holdings = useHoldings(account.address)
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const data = holdings.data
  const rows = data?.holdings ?? []
  const local = currency === 'usd' ? null : formatFiat(data?.totalUsd, currency, rate.data)

  return (
    <Paper>
      <View className="flex-row items-center">
        <Label className="flex-1">Basket value</Label>
        <IconButton
          busy={holdings.isFetching}
          icon="refresh-outline"
          label="Refresh basket"
          onPress={() => void holdings.refetch()}
        />
      </View>

      {holdings.isLoading ? (
        <View accessibilityLabel="Loading your basket" accessible className="gap-3">
          <Skeleton className="h-10 w-44" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </View>
      ) : !data ? (
        <Notice
          action={
            <Cta
              icon="refresh"
              loading={holdings.isFetching}
              onPress={() => void holdings.refetch()}
              variant="secondary"
            >
              Try again
            </Cta>
          }
          title="Could not load your basket"
          tone="down"
        >
          {formatError(holdings.error)}
        </Notice>
      ) : (
        <>
          <View>
            <Money className="text-4xl font-extrabold">{formatUsd(data.totalUsd, 2)}</Money>
            <Text className={cn('min-h-5 text-sm', copy.soft)}>
              {local ? `About ${local}, in ` : 'In '}
              {rows.length === 1 ? '1 tokenized stock' : `${rows.length} tokenized stocks`}
            </Text>
          </View>
          {typeof data.pnlUsd === 'number' ? <Pnl className="text-sm" usd={data.pnlUsd} /> : null}
          {holdings.isError ? (
            <Notice tone="warn">These are the last values Aisle received. The latest refresh failed.</Notice>
          ) : null}
          <Perforation />
          {rows.length === 0 ? (
            <EmptyState
              action={
                <Cta icon="barcode-outline" onPress={() => router.navigate('/scan' as Href)}>
                  Scan a product
                </Cta>
              }
              body="Scan something you bought today and own a piece of the company that made it."
              icon="basket-outline"
              title="Nothing in the basket yet"
            />
          ) : (
            <View className="gap-1">
              {rows.map((holding, index) => (
                <Fragment key={holding.mint}>
                  {index > 0 ? <Perforation /> : null}
                  <HoldingRow holding={holding} onPress={() => router.push(`/market/${holding.id}`)} />
                </Fragment>
              ))}
            </View>
          )}
        </>
      )}
      <Attribution />
    </Paper>
  )
}

// Gain or loss against the wallet's average buy price. The word carries the direction, not the colour alone.
function Pnl({ className, pct, usd }: { className: string; pct?: number | null; usd: number }) {
  const up = usd >= 0
  return (
    <Money
      className={cn(className, up ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}
    >
      {up ? 'Up' : 'Down'} {formatUsd(Math.abs(usd), 2)}
      {typeof pct === 'number' ? ` (${formatPct(pct)})` : ''} on what you paid
    </Money>
  )
}

function HoldingRow({ holding, onPress }: { holding: Holding; onPress: () => void }) {
  return (
    <Pressable
      accessibilityHint="Opens the stock page."
      accessibilityLabel={`${holding.name}, ${formatShares(holding.amount)} shares worth ${formatUsd(holding.valueUsd, 2)}, ${formatPct(holding.change24h)} in 24 hours`}
      accessibilityRole="button"
      className="min-h-14 flex-row items-center gap-3 py-1 active:opacity-60"
      onPress={onPress}
    >
      <TokenAvatar image={holding.image} symbol={holding.symbol} />
      <View className="flex-1 gap-0.5">
        <Text className={cn('text-base font-semibold', copy.strong)} numberOfLines={1}>
          {holding.name}
        </Text>
        <Money className={cn('text-xs', copy.soft)}>
          {formatShares(holding.amount)} at {formatUsd(holding.tokenPriceUsd ?? holding.price, 2)}
        </Money>
        {typeof holding.pnlUsd === 'number' ? (
          <Pnl className="text-xs" pct={holding.pnlPct} usd={holding.pnlUsd} />
        ) : null}
      </View>
      <View className="items-end gap-0.5">
        <Money className="text-base font-semibold">{formatUsd(holding.valueUsd, 2)}</Money>
        <Delta className="text-xs" value={holding.change24h} />
      </View>
    </Pressable>
  )
}
