import Ionicons from '@expo/vector-icons/Ionicons'
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { useFocusEffect, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useCallback, useRef, useState } from 'react'
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { api, type BrandMatch, type ScanResult, type Stock } from '@/features/aisle/api'
import { formatPct, formatUsd, timeAgo } from '@/features/aisle/format'
import { useStocks } from '@/features/aisle/queries'
import { addToShelf, SHELF_KEY, useStored, type ShelfItem } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { formatError } from '@/features/wallet/util/format-error'

type State =
  | { kind: 'idle' }
  | { kind: 'loading'; label: string }
  | { kind: 'found'; match: BrandMatch; product: ScanResult['product'] }
  | { kind: 'unlisted'; product: ScanResult['product']; query: string }
  | { kind: 'error'; message: string }

const BARCODE = /^\d{8,14}$/
const SOLANA_ADDRESS = /[1-9A-HJ-NP-Za-km-z]{32,44}/

export function ScanFeature() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [permission, requestPermission] = useCameraPermissions()
  const [focused, setFocused] = useState(false)
  const [torch, setTorch] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [shelf] = useStored<ShelfItem[]>(SHELF_KEY, [])
  const stocks = useStocks()
  const lock = useRef(false)

  // The camera only runs while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      return () => setFocused(false)
    }, []),
  )

  const stockFor = (id: string): Stock | undefined => stocks.data?.find((stock) => stock.id === id)

  async function lookup(raw: string) {
    const value = raw.trim()
    if (!value || lock.current) return
    lock.current = true
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      // A QR code with a token address: open that stock straight away.
      const mint = BARCODE.test(value) ? null : value.match(SOLANA_ADDRESS)?.[0]
      const byMint = mint ? stocks.data?.find((stock) => stock.mint === mint) : undefined
      if (byMint) {
        setState({ kind: 'idle' })
        router.push(`/market/${byMint.id}`)
        return
      }

      setState({ kind: 'loading', label: BARCODE.test(value) ? `Looking up ${value}…` : `Looking up “${value}”…` })
      if (BARCODE.test(value)) {
        const result = await api.scan(value)
        if (result.match) {
          addToShelf({
            at: Date.now(),
            barcode: value,
            company: result.match.company,
            product: result.product?.name ?? null,
            stockId: result.match.stockId,
          })
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          setState({ kind: 'found', match: result.match, product: result.product })
        } else {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
          setState({ kind: 'unlisted', product: result.product, query: value })
        }
      } else {
        const { match } = await api.match(value)
        if (match) {
          addToShelf({ at: Date.now(), barcode: null, company: match.company, product: value, stockId: match.stockId })
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          setState({ kind: 'found', match, product: null })
        } else {
          setState({ kind: 'unlisted', product: null, query: value })
        }
      }
    } catch (error) {
      setState({ kind: 'error', message: formatError(error) })
    } finally {
      // Hold the lock briefly so one barcode in view does not fire twice.
      setTimeout(() => {
        lock.current = false
      }, 1200)
    }
  }

  function onBarcode(result: BarcodeScanningResult) {
    // One result at a time: the camera reads again only after "Scan again" clears the card.
    if (state.kind !== 'idle') return
    void lookup(result.data)
  }

  const found = state.kind === 'found' ? stockFor(state.match.stockId) : undefined

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-black"
      contentContainerStyle={{ paddingBottom: 24, paddingTop: insets.top + 8 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-4 px-4">
        <View>
          <Text className="text-3xl font-extrabold text-neutral-900 dark:text-white">Aisle</Text>
          <Text className="text-base text-neutral-500 dark:text-neutral-400">Scan what you buy. Own who makes it.</Text>
        </View>

        <View className="h-72 overflow-hidden rounded-3xl bg-neutral-900">
          {permission?.granted && focused ? (
            <CameraView
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
              enableTorch={torch}
              facing="back"
              onBarcodeScanned={onBarcode}
              style={{ flex: 1 }}
            />
          ) : (
            <View className="flex-1 items-center justify-center gap-3 p-6">
              <Ionicons color="#A3A3A3" name="barcode-outline" size={48} />
              <Text className="text-center text-neutral-300">
                {permission?.granted
                  ? 'Camera paused'
                  : 'Aisle uses the camera only to read product barcodes. Nothing is recorded or uploaded.'}
              </Text>
              {permission && !permission.granted ? (
                <Button onPress={() => void requestPermission()}>
                  <Button.Label>Allow camera</Button.Label>
                </Button>
              ) : null}
            </View>
          )}
          {permission?.granted && focused ? (
            <>
              <View
                className="absolute left-8 right-8 top-1/2 h-0.5 bg-[#12B76A]"
                pointerEvents="none"
                style={{ opacity: 0.9 }}
              />
              <Pressable
                accessibilityLabel={torch ? 'Turn torch off' : 'Turn torch on'}
                accessibilityRole="button"
                className="absolute right-3 top-3 h-11 w-11 items-center justify-center rounded-full bg-black/50"
                onPress={() => setTorch((value) => !value)}
              >
                <Ionicons color="#FFFFFF" name={torch ? 'flashlight' : 'flashlight-outline'} size={20} />
              </Pressable>
              <Text className="absolute bottom-3 left-0 right-0 text-center text-xs text-white/80">
                Point at a product barcode
              </Text>
            </>
          ) : null}
        </View>

        <View className="flex-row gap-2">
          <TextInput
            accessibilityLabel="Brand name or barcode number"
            autoCapitalize="none"
            autoCorrect={false}
            className="h-12 flex-1 rounded-xl border border-neutral-300 px-3 text-base text-neutral-900 dark:border-neutral-700 dark:text-white"
            onChangeText={setText}
            onSubmitEditing={() => void lookup(text)}
            placeholder="Or type a brand or barcode"
            placeholderTextColor="#9CA3AF"
            returnKeyType="search"
            value={text}
          />
          <Button isDisabled={!text.trim()} onPress={() => void lookup(text)}>
            <Button.Label>Find</Button.Label>
          </Button>
        </View>

        {state.kind === 'loading' ? (
          <View className="flex-row items-center gap-3 rounded-2xl bg-neutral-100 p-4 dark:bg-neutral-900">
            <ActivityIndicator />
            <Text className="text-neutral-700 dark:text-neutral-200">{state.label}</Text>
          </View>
        ) : null}

        {state.kind === 'found' ? (
          <View className="gap-3 rounded-2xl border-2 border-[#12B76A] p-4">
            <View className="flex-row items-center gap-3">
              {state.product?.image ? (
                <Image
                  accessibilityIgnoresInvertColors
                  className="h-16 w-16 rounded-xl bg-white"
                  resizeMode="contain"
                  source={{ uri: state.product.image }}
                />
              ) : null}
              <View className="flex-1">
                {state.product?.name ? (
                  <Text className="text-base font-semibold text-neutral-900 dark:text-white" numberOfLines={2}>
                    {state.product.name}
                  </Text>
                ) : null}
                <Text className="text-sm text-neutral-500 dark:text-neutral-400">“{state.match.brand}” is made by</Text>
                <Text className="text-xl font-extrabold text-neutral-900 dark:text-white">{state.match.company}</Text>
              </View>
            </View>
            {found ? (
              <View className="flex-row items-end justify-between">
                <View>
                  <Text className="text-xs uppercase text-neutral-500 dark:text-neutral-400">
                    {found.tokenSymbol ?? found.symbol} on Solana
                  </Text>
                  <Text className="text-2xl font-bold text-neutral-900 dark:text-white">
                    {formatUsd(found.price, 2)}
                  </Text>
                </View>
                <Text
                  className={
                    (found.change24h ?? 0) >= 0
                      ? 'text-base font-semibold text-green-600'
                      : 'text-base font-semibold text-red-500'
                  }
                >
                  {formatPct(found.change24h)} today
                </Text>
              </View>
            ) : (
              <Text className="text-sm text-neutral-500 dark:text-neutral-400">
                This company has a tokenized stock, but no Solana token is listed for it right now.
              </Text>
            )}
            {state.match.confidence === 'medium' ? (
              <Text className="text-xs text-amber-600 dark:text-amber-400">
                Matched from the product name only. Check the label before you buy.
              </Text>
            ) : null}
            <View className="flex-row gap-2">
              {found ? (
                <Button className="flex-1" onPress={() => router.push(`/market/${state.match.stockId}`)}>
                  <Button.Label>See the stock</Button.Label>
                </Button>
              ) : null}
              <Button onPress={() => setState({ kind: 'idle' })} variant="outline">
                <Button.Label>Scan again</Button.Label>
              </Button>
            </View>
          </View>
        ) : null}

        {state.kind === 'unlisted' ? (
          <View className="gap-2 rounded-2xl bg-neutral-100 p-4 dark:bg-neutral-900">
            <Text className="text-base font-semibold text-neutral-900 dark:text-white">
              {state.product?.name ?? state.query}
            </Text>
            <Text className="text-sm text-neutral-600 dark:text-neutral-300">
              {state.product
                ? `Made by ${state.product.owner ?? state.product.brands ?? 'an unknown maker'}. No tokenized stock on Solana matches this maker yet.`
                : 'No product or listed company found for this. Try the brand name on the label.'}
            </Text>
            <View className="flex-row gap-2">
              <Button onPress={() => router.push('/market')} variant="outline">
                <Button.Label>Browse all stocks</Button.Label>
              </Button>
              <Button onPress={() => setState({ kind: 'idle' })} variant="ghost">
                <Button.Label>Scan again</Button.Label>
              </Button>
            </View>
          </View>
        ) : null}

        {state.kind === 'error' ? (
          <View className="gap-2 rounded-2xl bg-red-100 p-4 dark:bg-red-950">
            <Text className="font-semibold text-red-800 dark:text-red-300">Lookup failed</Text>
            <Text className="text-sm text-red-800 dark:text-red-300">{state.message}</Text>
            <Button onPress={() => setState({ kind: 'idle' })} variant="outline">
              <Button.Label>Try again</Button.Label>
            </Button>
          </View>
        ) : null}

        <View className="gap-2">
          <Text className="text-lg font-bold text-neutral-900 dark:text-white">Your shelf</Text>
          {shelf.length === 0 ? (
            <Text className="text-sm text-neutral-500 dark:text-neutral-400">
              Things you scan land here with today’s price for the company behind them. Try a Coca-Cola can, a pack of
              Gillette blades or the box of your phone.
            </Text>
          ) : (
            shelf.slice(0, 12).map((item) => {
              const stock = stockFor(item.stockId)
              return (
                <Pressable
                  accessibilityRole="button"
                  className="flex-row items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
                  key={`${item.stockId}-${item.at}`}
                  onPress={() => router.push(`/market/${item.stockId}`)}
                >
                  <View className="flex-1">
                    <Text className="font-semibold text-neutral-900 dark:text-white" numberOfLines={1}>
                      {item.product ?? item.company}
                    </Text>
                    <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                      {item.company} · {timeAgo(item.at / 1000)}
                    </Text>
                  </View>
                  {stock ? (
                    <View className="items-end">
                      <Text className="font-semibold text-neutral-900 dark:text-white">
                        {formatUsd(stock.price, 2)}
                      </Text>
                      <Text className={(stock.change24h ?? 0) >= 0 ? 'text-xs text-green-600' : 'text-xs text-red-500'}>
                        {formatPct(stock.change24h)}
                      </Text>
                    </View>
                  ) : null}
                  <Ionicons color="#9CA3AF" name="chevron-forward" size={16} />
                </Pressable>
              )
            })
          )}
        </View>
        <Attribution />
      </View>
    </ScrollView>
  )
}
