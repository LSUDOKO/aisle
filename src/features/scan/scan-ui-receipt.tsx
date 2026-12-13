import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, Image, Text, View } from 'react-native'

import type { BrandMatch, ScanResult, Stock } from '@/features/aisle/api'
import { formatUsd } from '@/features/aisle/format'
import {
  BarcodeRule,
  Cta,
  Delta,
  ink,
  Label,
  LineItem,
  Money,
  Paper,
  Perforation,
  ReceiptEdge,
  Skeleton,
  Tag,
  TokenAvatar,
} from '@/features/aisle/ui/kit'

type Product = NonNullable<ScanResult['product']>

export type ScanState =
  | { kind: 'idle' }
  | { kind: 'loading'; label: string }
  | { barcode: string | null; kind: 'found'; match: BrandMatch; product: ScanResult['product'] }
  | { kind: 'unlisted'; product: ScanResult['product']; query: string }
  | { kind: 'error'; message: string }

// The answer to a scan, printed as a receipt: what the product is, who makes it, what that
// company's stock costs right now, a tear line, and one thing to do next.
export function ScanUiReceipt({
  dark,
  onBrowse,
  onReset,
  onSeeStock,
  state,
  stock,
  stocksLoading,
  width,
}: {
  dark: boolean
  onBrowse: () => void
  onReset: () => void
  onSeeStock: () => void
  state: Exclude<ScanState, { kind: 'idle' }>
  // The listed stock for a found match; undefined while prices load or when no Solana token exists.
  stock: Stock | undefined
  stocksLoading: boolean
  width: number
}) {
  return (
    <View accessibilityLiveRegion="polite">
      <Paper className="rounded-none border-y-0" flush>
        {state.kind === 'loading' ? <Loading label={state.label} /> : null}
        {state.kind === 'found' ? (
          <Found onReset={onReset} onSeeStock={onSeeStock} state={state} stock={stock} stocksLoading={stocksLoading} />
        ) : null}
        {state.kind === 'unlisted' ? <Unlisted onBrowse={onBrowse} onReset={onReset} state={state} /> : null}
        {state.kind === 'error' ? <Failed message={state.message} onReset={onReset} /> : null}
        {state.kind === 'found' ? (
          <View className="items-center pb-4">
            <BarcodeRule height={22} seed={state.match.stockId} width={width - 32} />
          </View>
        ) : null}
      </Paper>
      <ReceiptEdge
        color={dark ? ink.paperDark : ink.paper}
        stroke={dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)'}
        width={width}
      />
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
      <View className="gap-3 p-4">
        {product ? <ProductRow barcode={barcode} product={product} /> : null}
        <LineItem label="Brand" value={match.brand} />
      </View>
      <Perforation />
      <View className="gap-1 p-4">
        <Label>Made by</Label>
        <Text className="text-[26px] font-bold leading-8 text-neutral-900 dark:text-white">{match.company}</Text>
      </View>
      <Perforation />
      <View className="gap-3 p-4">
        {stock ? (
          <View className="flex-row items-center gap-3">
            <TokenAvatar image={stock.image} size={44} symbol={stock.symbol} />
            <View className="flex-1">
              <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
                {stock.tokenSymbol ?? stock.symbol.toUpperCase()}
              </Text>
              <Text className="text-xs text-neutral-600 dark:text-neutral-400">on Solana</Text>
            </View>
            <View className="items-end">
              <Money className="text-xl font-bold">{formatUsd(stock.price, 2)}</Money>
              <View className="flex-row items-center gap-1.5">
                <Delta value={stock.change24h} />
                <Text className="text-xs text-neutral-600 dark:text-neutral-400">24h</Text>
              </View>
            </View>
          </View>
        ) : stocksLoading ? (
          <View className="flex-row items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-4 w-20" />
            <View className="flex-1" />
            <Skeleton className="h-6 w-24" />
          </View>
        ) : (
          <Text className="text-sm leading-5 text-neutral-600 dark:text-neutral-300">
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
      <View className="gap-3 p-4">
        {product ? <ProductRow barcode={query} product={product} /> : <LineItem label="You searched" value={query} />}
      </View>
      <Perforation />
      <View className="gap-2 p-4">
        <Label>{product ? 'Made by' : 'Result'}</Label>
        <Text className="text-2xl font-bold leading-8 text-neutral-900 dark:text-white">
          {product ? (product.owner ?? product.brands ?? 'Unknown maker') : 'No match'}
        </Text>
        <Tag icon="remove-circle-outline">No tokenized stock</Tag>
        <Text className="text-sm leading-5 text-neutral-600 dark:text-neutral-300">
          {product
            ? 'No tokenized stock on Solana matches this maker yet.'
            : 'No product or listed company found for this. Try the brand name on the label.'}
        </Text>
      </View>
      <Perforation />
      <View className="gap-1 p-4">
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
      <View className="gap-2 p-4">
        <Tag icon="cloud-offline-outline" tone="down">
          Lookup failed
        </Tag>
        <Text className="text-xl font-bold text-neutral-900 dark:text-white">Could not look that up</Text>
        <Text className="text-sm leading-5 text-neutral-600 dark:text-neutral-300">{message}</Text>
      </View>
      <Perforation />
      <View className="p-4">
        <Cta icon="refresh" onPress={onReset} variant="secondary">
          Try again
        </Cta>
      </View>
    </>
  )
}

// Same blocks and heights as a found receipt, so the paper does not jump when the answer lands.
function Loading({ label }: { label: string }) {
  return (
    <>
      <View className="gap-3 p-4">
        <View className="flex-row items-center gap-2">
          <ActivityIndicator color={ink.brand} size="small" />
          <Text className="flex-1 text-sm font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
            {label}
          </Text>
        </View>
        <Skeleton className="h-4 w-full" />
      </View>
      <Perforation />
      <View className="gap-2 p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-8 w-52" />
      </View>
      <Perforation />
      <View className="gap-3 p-4">
        <Skeleton className="h-11 w-full" />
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
          className="h-14 w-14 rounded-xl border border-black/10 bg-white"
          resizeMode="contain"
          source={{ uri: product.image }}
        />
      ) : (
        <View className="h-14 w-14 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10">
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
