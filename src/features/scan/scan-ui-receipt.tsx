import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, Image, Text, View } from 'react-native'

import type { BrandMatch, ScanResult, Stock } from '@/features/aisle/api'
import { formatUsd } from '@/features/aisle/format'
import {
  Cta,
  Delta,
  ink,
  Label,
  LineItem,
  Money,
  Paper,
  Perforation,
  Skeleton,
  Tag,
  TokenAvatar,
  useIsDark,
} from '@/features/aisle/ui/kit'

type Product = NonNullable<ScanResult['product']>

export type ScanState =
  | { kind: 'idle' }
  | { kind: 'loading'; label: string }
  | { barcode: string | null; kind: 'found'; match: BrandMatch; product: ScanResult['product'] }
  | { kind: 'unlisted'; product: ScanResult['product']; query: string }
  | { kind: 'error'; message: string }

// The answer to a scan, as a glass card that slides out of the scanner: what the product is, who makes
// it, what that company's stock costs right now, and one thing to do next.
export function ScanUiReceipt({
  onBrowse,
  onReset,
  onSeeStock,
  state,
  stock,
  stocksLoading,
}: {
  onBrowse: () => void
  onReset: () => void
  onSeeStock: () => void
  state: Exclude<ScanState, { kind: 'idle' }>
  // The listed stock for a found match; undefined while prices load or when no Solana token exists.
  stock: Stock | undefined
  stocksLoading: boolean
}) {
  return (
    <View accessibilityLiveRegion="polite">
      <Paper className="rounded-t-none border-t-0" flush>
        {state.kind === 'loading' ? <Loading label={state.label} /> : null}
        {state.kind === 'found' ? (
          <Found onReset={onReset} onSeeStock={onSeeStock} state={state} stock={stock} stocksLoading={stocksLoading} />
        ) : null}
        {state.kind === 'unlisted' ? <Unlisted onBrowse={onBrowse} onReset={onReset} state={state} /> : null}
        {state.kind === 'error' ? <Failed message={state.message} onReset={onReset} /> : null}
      </Paper>
    </View>
  )
}

function Found({
  onReset,
  onSeeStock,
  state,
  stock,
  stocksLoading,
}: {
  onReset: () => void
  onSeeStock: () => void
  state: Extract<ScanState, { kind: 'found' }>
  stock: Stock | undefined
  stocksLoading: boolean
}) {
  const { barcode, match, product } = state
  return (
    <>
      <View className="gap-3 p-5">
        {product ? <ProductRow barcode={barcode} product={product} /> : null}
        <LineItem label="Brand" value={match.brand} />
      </View>
      <Perforation className="mx-5" />
      <View className="gap-1.5 px-5 pb-4 pt-5">
        <Label>Made by</Label>
        <Text className="text-[28px] font-extrabold leading-9 tracking-tight text-neutral-900 dark:text-white">
          {match.company}
        </Text>
      </View>
      <View className="gap-3 px-5 pb-5">
        {stock ? (
          <QuoteTile stock={stock} />
        ) : stocksLoading ? (
          <View className="flex-row items-center gap-3 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-4 w-20" />
            <View className="flex-1" />
            <Skeleton className="h-7 w-24" />
          </View>
        ) : (
          <Text className="font-sans text-sm leading-5 text-neutral-600 dark:text-neutral-300">
            This company has a tokenized stock, but no Solana token is listed for it right now.
          </Text>
        )}
        {match.confidence === 'medium' ? (
          <Tag icon="alert-circle" tone="warn">
            Name match only. Check the label.
          </Tag>
        ) : null}
        {stock || stocksLoading ? (
          <Cta loading={!stock} onPress={onSeeStock}>
            See the stock
          </Cta>
        ) : null}
        <Cta onPress={onReset} variant="ghost">
          Scan again
        </Cta>
      </View>
    </>
  )
}

function Unlisted({
  onBrowse,
  onReset,
  state,
}: {
  onBrowse: () => void
  onReset: () => void
  state: Extract<ScanState, { kind: 'unlisted' }>
}) {
  const { product, query } = state
  return (
    <>
      <View className="gap-3 p-5">
        {product ? <ProductRow barcode={query} product={product} /> : <LineItem label="You searched" value={query} />}
      </View>
      <Perforation className="mx-5" />
      <View className="gap-2 p-5">
        <Label>{product ? 'Made by' : 'Result'}</Label>
        <Text className="text-2xl font-bold leading-8 tracking-tight text-neutral-900 dark:text-white">
          {product ? (product.owner ?? product.brands ?? 'Unknown maker') : 'No match'}
        </Text>
        <Tag icon="remove-circle-outline">No tokenized stock</Tag>
        <Text className="font-sans text-sm leading-5 text-neutral-600 dark:text-neutral-300">
          {product
            ? 'No tokenized stock on Solana matches this maker yet.'
            : 'No product or listed company found for this. Try the brand name on the label.'}
        </Text>
      </View>
      <View className="gap-1 px-5 pb-4">
        <Cta onPress={onBrowse} variant="secondary">
          Browse all stocks
        </Cta>
        <Cta onPress={onReset} variant="ghost">
          Scan again
        </Cta>
      </View>
    </>
  )
}

function Failed({ message, onReset }: { message: string; onReset: () => void }) {
  return (
    <>
      <View className="gap-2 p-5">
        <Tag icon="cloud-offline-outline" tone="down">
          Lookup failed
        </Tag>
        <Text className="text-xl font-bold text-neutral-900 dark:text-white">Could not look that up</Text>
        <Text className="font-sans text-sm leading-5 text-neutral-600 dark:text-neutral-300">{message}</Text>
      </View>
      <View className="px-5 pb-5">
        <Cta icon="refresh" onPress={onReset} variant="secondary">
          Try again
        </Cta>
      </View>
    </>
  )
}

// Same blocks and heights as a found card, so it does not jump when the answer lands.
function Loading({ label }: { label: string }) {
  return (
    <>
      <View className="gap-3 p-5">
        <View className="flex-row items-center gap-2">
          <ActivityIndicator color={ink.brand} size="small" />
          <Text className="flex-1 text-sm font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
            {label}
          </Text>
        </View>
        <Skeleton className="h-4 w-full" />
      </View>
      <Perforation className="mx-5" />
      <View className="gap-2 px-5 pb-4 pt-5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-9 w-52" />
      </View>
      <View className="gap-3 px-5 pb-5">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-13 w-full rounded-2xl" />
      </View>
    </>
  )
}

function ProductRow({ barcode, product }: { barcode: string | null; product: Product }) {
  return (
    <View className="flex-row items-center gap-3">
      {product.image ? (
        <Image
          accessibilityIgnoresInvertColors
          accessibilityLabel={product.name ?? 'Product photo'}
          className="h-14 w-14 rounded-2xl border border-black/5 bg-white dark:border-white/10"
          resizeMode="contain"
          source={{ uri: product.image }}
        />
      ) : (
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-black/5 dark:bg-white/10">
          <Ionicons color={ink.muted} name="cube-outline" size={24} />
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold leading-5 text-neutral-900 dark:text-white" numberOfLines={2}>
          {product.name ?? 'Unnamed product'}
        </Text>
        {barcode ? (
          <Money className="text-xs text-neutral-600 dark:text-neutral-400" numberOfLines={1}>
            {barcode}
          </Money>
        ) : null}
      </View>
    </View>
  )
}

// The maker's stock as a lit tile: token, where it trades, and the price that matters, big.
function QuoteTile({ stock }: { stock: Stock }) {
  const dark = useIsDark()
  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl border border-emerald-600/15 p-4 dark:border-emerald-300/15"
      style={{
        backgroundImage: dark
          ? 'linear-gradient(135deg, rgba(52,211,153,0.16), rgba(16,185,129,0.04))'
          : 'linear-gradient(135deg, rgba(110,231,183,0.35), rgba(16,185,129,0.06))',
        boxShadow: dark ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : 'inset 0 1px 0 rgba(255,255,255,0.8)',
      }}
    >
      <TokenAvatar image={stock.image} size={44} symbol={stock.symbol} />
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
          {stock.tokenSymbol ?? stock.symbol.toUpperCase()}
        </Text>
        <View className="flex-row items-center gap-1">
          <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ink.brand }} />
          <Text className="font-sans text-xs text-neutral-600 dark:text-neutral-400">on Solana</Text>
        </View>
      </View>
      <View className="items-end gap-0.5">
        <Money className="text-2xl font-bold tracking-tight">{formatUsd(stock.price, 2)}</Money>
        <View className="flex-row items-center gap-1.5">
          <Delta value={stock.change24h} />
          <Text className="font-sans text-xs text-neutral-600 dark:text-neutral-400">24h</Text>
        </View>
      </View>
    </View>
  )
}
