import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter, type Href } from 'expo-router'
import { cn } from 'heroui-native/utils'
import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { Stock } from '@/features/aisle/api'
import { formatFiat, formatPct, formatUsd } from '@/features/aisle/format'
import { useFiatRate, useHoldings, useStocks } from '@/features/aisle/queries'
import { SHELF_KEY, useCurrency, useStored, type ShelfItem } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import {
  Backdrop,
  Cta,
  Delta,
  EmptyState,
  glass,
  ink,
  Label,
  LogoMark,
  Money,
  Paper,
  Segmented,
  Skeleton,
  Tag,
  TokenAvatar,
  useGlassRim,
  useIsDark,
} from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ScanUiShelf } from '@/features/scan/scan-ui-shelf'
import { CardTitle, copy, Notice } from '@/features/stock/ui/pieces'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'
import { BarcodeArt } from '@/features/welcome/welcome-ui-art'

const SCAN_HREF = '/scan' as Href
const MOVERS = 6
const MOVER_SIDES = [
  { label: 'Gainers', value: 'up' },
  { label: 'Losers', value: 'down' },
] as const

function greeting(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// The first tab: a way into scanning, the basket at a glance, today's movers and the latest scans.
export function HomeFeature() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const stocks = useStocks()
  const [shelf] = useStored<ShelfItem[]>(SHELF_KEY, [])
  const stockFor = (id: string): Stock | undefined => stocks.data?.find((stock) => stock.id === id)

  return (
    <View className="flex-1">
      <Backdrop hero />
      <ScrollView
        contentContainerClassName="gap-6 px-4 pb-8"
        contentContainerStyle={{ paddingTop: insets.top + 12 }}
        showsVerticalScrollIndicator={false}
      >
        <Header />
        <Hero
          onScan={() => router.navigate(SCAN_HREF)}
          onType={() => router.navigate(`/scan?type=${Date.now()}` as Href)}
        />
        <BasketCard onOpen={() => router.navigate('/basket')} />
        <Movers onOpen={(id) => router.push(`/market/${id}`)} onSeeAll={() => router.navigate('/market')} />
        <ScanUiShelf
          action={
            shelf.length > 0 ? <SectionLink label="Scan more" onPress={() => router.navigate(SCAN_HREF)} /> : null
          }
          empty={
            <EmptyState
              action={
                <Cta icon="barcode-outline" onPress={() => router.navigate(SCAN_HREF)} variant="secondary">
                  Scan a product
                </Cta>
              }
              body="Products you scan land here, with today's price for the company behind each one."
              icon="time-outline"
              title="Nothing scanned yet"
            />
          }
          items={shelf}
          limit={3}
          onOpen={(id) => router.push(`/market/${id}`)}
          stockFor={stockFor}
          stocksLoading={stocks.isLoading}
          title="Recently scanned"
        />
        <Attribution fetchedAt={stocks.dataUpdatedAt ? new Date(stocks.dataUpdatedAt).toISOString() : undefined} />
      </ScrollView>
    </View>
  )
}

function Header() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const devnet = cluster.id === 'solana:devnet'
  const mainnet = cluster.id === 'solana:mainnet'
  return (
    <View className="flex-row items-center gap-3">
      <LogoMark size={44} />
      <View className="flex-1">
        <Text className={cn('text-sm', copy.soft)}>{greeting()}</Text>
        <Text
          accessibilityRole="header"
          className={cn('text-[26px] font-extrabold leading-8 tracking-tight', copy.strong)}
        >
          Aisle
        </Text>
      </View>
      <Pressable
        accessibilityHint="Opens the cluster settings."
        accessibilityLabel={`Network: ${cluster.label}`}
        accessibilityRole="button"
        className="min-h-11 justify-center active:opacity-70"
        onPress={() => router.push('/settings/cluster')}
      >
        <Tag icon={devnet ? 'flask-outline' : 'radio-outline'} tone={devnet ? 'warn' : mainnet ? 'brand' : 'neutral'}>
          {devnet ? 'Devnet' : cluster.label}
        </Tag>
      </Pressable>
    </View>
  )
}

// The way in: one gradient call to scan, and a quieter one for typing a brand.
function Hero({ onScan, onType }: { onScan: () => void; onType: () => void }) {
  const rim = useGlassRim()
  const dark = useIsDark()
  return (
    <View
      className={cn('gap-4 overflow-hidden rounded-[28px] p-5', glass)}
      style={{
        backgroundImage: `radial-gradient(ellipse 70% 80% at 100% 0%, ${dark ? 'rgba(52,211,153,0.20)' : 'rgba(110,231,183,0.45)'}, transparent)`,
        boxShadow: `${rim}, 0 16px 36px rgba(6,78,59,${dark ? 0.3 : 0.1})`,
      }}
    >
      <View className="flex-row items-start gap-4">
        <View className="flex-1 gap-2">
          <Label className="text-emerald-700 dark:text-emerald-300">Start here</Label>
          <Text className={cn('text-2xl font-extrabold leading-8 tracking-tight', copy.strong)}>
            What did you buy today?
          </Text>
        </View>
        <View className="pt-1" style={{ transform: [{ rotate: '-6deg' }] }}>
          <BarcodeArt height={52} unit={1.6} />
        </View>
      </View>
      <Text className={cn('text-sm leading-relaxed', copy.body)}>
        Scan its barcode to see the listed company behind it, then own a piece of it on Solana.
      </Text>
      <View className="gap-2.5">
        <Cta icon="barcode-outline" onPress={onScan}>
          Scan a product
        </Cta>
        <Cta icon="search-outline" onPress={onType} variant="secondary">
          Type a brand
        </Cta>
      </View>
    </View>
  )
}

function SectionLink({ label, onPress }: { label: string; onPress: () => void }) {
  const dark = useIsDark()
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-11 flex-row items-center gap-0.5 pl-3 active:opacity-60"
      onPress={onPress}
    >
      <Text className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{label}</Text>
      <Ionicons color={dark ? ink.brandBright : '#047857'} name="chevron-forward" size={15} />
    </Pressable>
  )
}

// The basket at a glance: its value and gain when a wallet is connected, a way to connect when not.
function BasketCard({ onOpen }: { onOpen: () => void }) {
  const wallet = useMobileWallet()
  const { account } = wallet
  const holdings = useHoldings(account?.address)
  const [currency] = useCurrency()
  const rate = useFiatRate(currency)
  const data = holdings.data
  const count = data?.holdings.length ?? 0
  const local = currency === 'usd' ? null : formatFiat(data?.totalUsd, currency, rate.data)

  if (!account) {
    return (
      <Paper>
        <CardTitle icon="basket-outline">Your basket</CardTitle>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>
          Connect a Solana wallet to see what you own and what it is worth. Aisle never holds your keys or your funds.
        </Text>
        <WalletUiConnectButton connect={wallet.connect}>Connect wallet</WalletUiConnectButton>
        <Text className={cn('text-center text-xs leading-4', copy.soft)}>
          Works with Seed Vault on Seeker and any Mobile Wallet Adapter wallet.
        </Text>
      </Paper>
    )
  }

  return (
    <Paper>
      <CardTitle icon="basket-outline" right={<SectionLink label="View basket" onPress={onOpen} />}>
        Your basket
      </CardTitle>
      {holdings.isLoading ? (
        <View accessibilityLabel="Loading your basket" accessible className="gap-2">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-52" />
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
        <View className="gap-1">
          <Money className="text-4xl font-extrabold">{formatUsd(data.totalUsd, 2)}</Money>
          <Text className={cn('text-sm', copy.soft)}>
            {local ? `About ${local}, in ` : 'In '}
            {count === 1 ? '1 tokenized stock' : `${count} tokenized stocks`}
          </Text>
          {typeof data.pnlUsd === 'number' ? (
            <Money
              className={cn(
                'pt-1 text-sm font-medium',
                data.pnlUsd >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400',
              )}
            >
              {data.pnlUsd >= 0 ? 'Up' : 'Down'} {formatUsd(Math.abs(data.pnlUsd), 2)} on what you paid
            </Money>
          ) : null}
          {count === 0 ? (
            <Text className={cn('pt-1 text-sm leading-relaxed', copy.body)}>
              Nothing in it yet. Scan a product to find a company to own.
            </Text>
          ) : null}
        </View>
      )}
    </Paper>
  )
}

// Today's biggest moves in the CoinGecko list, as cards you can swipe through.
function Movers({ onOpen, onSeeAll }: { onOpen: (id: string) => void; onSeeAll: () => void }) {
  const stocks = useStocks()
  const [side, setSide] = useState<'down' | 'up'>('up')
  // A copy, so sorting never reorders the shared stock list the Market tab renders.
  const priced = (stocks.data ?? []).filter((stock) => stock.change24h !== null && Number.isFinite(stock.change24h))
  const movers = (
    side === 'up' ? priced.filter((stock) => stock.change24h! > 0) : priced.filter((stock) => stock.change24h! < 0)
  )
    .sort((a, b) => (side === 'up' ? b.change24h! - a.change24h! : a.change24h! - b.change24h!))
    .slice(0, MOVERS)

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className={cn('text-xl font-bold tracking-tight', copy.strong)}>
          Market movers
        </Text>
        <SectionLink label="See all" onPress={onSeeAll} />
      </View>
      <Segmented label="Market movers" onChange={setSide} options={MOVER_SIDES} value={side} />
      {stocks.isLoading ? (
        <MoverRail>
          {[0, 1, 2].map((key) => (
            <View className={cn('w-40 gap-3 rounded-3xl p-4', glass)} key={key}>
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-24" />
            </View>
          ))}
        </MoverRail>
      ) : !stocks.data ? (
        <Notice
          action={
            <Cta icon="refresh" loading={stocks.isFetching} onPress={() => void stocks.refetch()} variant="secondary">
              Try again
            </Cta>
          }
          title="Could not load prices"
          tone="down"
        >
          {formatError(stocks.error)}
        </Notice>
      ) : movers.length === 0 ? (
        <Paper>
          <Text className={cn('text-sm leading-relaxed', copy.body)}>
            {side === 'up'
              ? 'No stock in the list is up over the last 24 hours.'
              : 'No stock in the list is down over the last 24 hours.'}
          </Text>
        </Paper>
      ) : (
        <MoverRail>
          {movers.map((stock) => (
            <MoverCard key={stock.id} onPress={() => onOpen(stock.id)} stock={stock} />
          ))}
        </MoverRail>
      )}
    </View>
  )
}

function MoverRail({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      className="-mx-4"
      contentContainerClassName="gap-3 px-4 py-1"
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

function MoverCard({ onPress, stock }: { onPress: () => void; stock: Stock }) {
  const rim = useGlassRim()
  const ticker = stock.tokenSymbol ?? stock.symbol.toUpperCase()
  return (
    <Pressable
      accessibilityHint="Opens the stock page."
      accessibilityLabel={`${stock.name}, ${ticker}, ${formatUsd(stock.price, 2)}, ${formatPct(stock.change24h)} in 24 hours`}
      accessibilityRole="button"
      className={cn('w-40 gap-3 rounded-3xl p-4 active:opacity-70', glass)}
      onPress={onPress}
      style={{ boxShadow: rim }}
    >
      <View className="flex-row items-center justify-between">
        <TokenAvatar image={stock.image} size={36} symbol={stock.symbol} />
        <Delta className="text-xs" pill value={stock.change24h} />
      </View>
      <View className="gap-0.5">
        <Text className={cn('text-base font-bold', copy.strong)} numberOfLines={1}>
          {ticker}
        </Text>
        <Text className={cn('text-xs', copy.soft)} numberOfLines={1}>
          {stock.name}
        </Text>
      </View>
      <Money className="text-lg font-bold">{formatUsd(stock.price, 2)}</Money>
    </Pressable>
  )
}
