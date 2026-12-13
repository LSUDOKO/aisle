import Ionicons from '@expo/vector-icons/Ionicons'
import { useCameraPermissions, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { useFocusEffect, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useRef, useState, type ComponentRef } from 'react'
import { Dimensions, Keyboard, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useReducedMotion, withTiming, type EntryAnimationsValues } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { api, type Stock } from '@/features/aisle/api'
import { useStocks } from '@/features/aisle/queries'
import { addToShelf, SHELF_KEY, useStored, type ShelfItem } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { BarcodeRule, Chip, ink, SearchField } from '@/features/aisle/ui/kit'
import { ScanUiReceipt, type ScanState } from '@/features/scan/scan-ui-receipt'
import { ScanUiScanner, type ScannerMode } from '@/features/scan/scan-ui-scanner'
import { ScanUiShelf } from '@/features/scan/scan-ui-shelf'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { formatError } from '@/features/wallet/util/format-error'

const BARCODE = /^\d{8,14}$/
const SOLANA_ADDRESS = /[1-9A-HJ-NP-Za-km-z]{32,44}/

// Brands whose makers are listed, for trying the app with no barcode in reach (an emulator has none).
const EXAMPLES = ['Coca-Cola', 'Gillette', 'iPhone', 'Nike', 'Doritos', 'Pampers']

// The screen is locked to portrait, so the camera's height can be fixed once. It must not follow the
// window, which shrinks when the keyboard opens.
const CAMERA_HEIGHT = Math.round(Math.min(340, Math.max(260, Dimensions.get('screen').height * 0.36)))
// The receipt is narrower than the panel it comes out of.
const RECEIPT_INSET = 24
// How much of the scanner panel stays in view above a printed receipt.
const PANEL_PEEK = 112

// The receipt slides down out of the scanner panel like paper leaving a till. Its wrapper clips it,
// so it appears at the panel's bottom edge. With reduced motion on, the timing resolves at once.
function printOut(values: EntryAnimationsValues) {
  'worklet'
  return {
    animations: {
      transform: [{ translateY: withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }) }],
    },
    initialValues: { transform: [{ translateY: -values.targetHeight }] },
  }
}

export function ScanFeature() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isDark } = useTheme()
  const { width } = useWindowDimensions()
  const still = useReducedMotion()
  const [permission, requestPermission] = useCameraPermissions()
  const [focused, setFocused] = useState(false)
  const [torch, setTorch] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState<ScanState>({ kind: 'idle' })
  // Goes up with every lookup, so each one prints a fresh receipt.
  const [ticket, setTicket] = useState(0)
  // The camera stops once a result is on the receipt and stays off until "Scan again".
  const [paused, setPaused] = useState(false)
  const [shelf] = useStored<ShelfItem[]>(SHELF_KEY, [])
  const stocks = useStocks()
  const lock = useRef(false)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const panelHeight = useRef(0)

  // The camera only runs while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      return () => setFocused(false)
    }, []),
  )

  const stockFor = (id: string): Stock | undefined => stocks.data?.find((stock) => stock.id === id)

  function show(result: ScanState) {
    setState(result)
    setPaused(true)
  }

  async function lookup(raw: string) {
    const value = raw.trim()
    if (!value || lock.current) return
    lock.current = true
    Keyboard.dismiss()
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      // A QR code with a token address: open that stock straight away.
      const mint = BARCODE.test(value) ? null : value.match(SOLANA_ADDRESS)?.[0]
      const byMint = mint ? stocks.data?.find((stock) => stock.mint === mint) : undefined
      if (byMint) {
        setState({ kind: 'idle' })
        setPaused(false)
        router.push(`/market/${byMint.id}`)
        return
      }

      setTicket((current) => current + 1)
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
          show({ barcode: value, kind: 'found', match: result.match, product: result.product })
        } else {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
          show({ kind: 'unlisted', product: result.product, query: value })
        }
      } else {
        const { match } = await api.match(value)
        if (match) {
          addToShelf({ at: Date.now(), barcode: null, company: match.company, product: value, stockId: match.stockId })
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          show({ barcode: null, kind: 'found', match, product: null })
        } else {
          show({ kind: 'unlisted', product: null, query: value })
        }
      }
    } catch (error) {
      show({ kind: 'error', message: formatError(error) })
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

  function reset() {
    setState({ kind: 'idle' })
    setPaused(false)
    scroll.current?.scrollTo({ animated: !still, y: 0 })
  }

  // Bring the receipt into view, keeping the foot of the scanner panel above it.
  function showReceipt() {
    scroll.current?.scrollTo({ animated: !still, y: Math.max(0, panelHeight.current - PANEL_PEEK) })
  }

  const found = state.kind === 'found' ? stockFor(state.match.stockId) : undefined
  const mode: ScannerMode = !permission
    ? 'pending'
    : !permission.granted
      ? permission.canAskAgain
        ? 'ask'
        : 'blocked'
      : focused && !paused
        ? 'live'
        : 'paused'
  const receiptWidth = width - RECEIPT_INSET * 2

  return (
    <View className="flex-1 bg-white dark:bg-[#0B1F14]">
      {/* The top of this screen is the dark scanner panel in both themes, so the status bar is always light here. */}
      {focused ? <StatusBar style="light" /> : null}

      <View
        className="flex-row items-end justify-between bg-[#0B1F14] px-4 pb-3 dark:bg-[#07160E]"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-[26px] font-bold leading-8 text-[#F5F5F0]">
            Aisle
          </Text>
          <Text className="text-[13px] leading-5 text-[#B8C2BB]">Scan what you buy. Own who makes it.</Text>
        </View>
        <View className="pb-1 opacity-50">
          <BarcodeRule color={ink.paper} height={22} seed="aisle" width={56} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        ref={scroll}
        showsVerticalScrollIndicator={false}
      >
        <View
          className="rounded-b-[28px] bg-[#0B1F14] pb-4 dark:bg-[#07160E]"
          onLayout={(event) => {
            panelHeight.current = event.nativeEvent.layout.height
          }}
        >
          <ScanUiScanner
            height={CAMERA_HEIGHT}
            locked={state.kind === 'loading'}
            mode={mode}
            onAllow={() => void requestPermission()}
            onBarcode={onBarcode}
            onOpenSettings={() => void Linking.openSettings()}
            onResume={reset}
            onToggleTorch={() => setTorch((value) => !value)}
            torch={torch}
          />

          <View className="flex-row gap-2 px-4 pt-4">
            <SearchField
              accessibilityLabel="Brand name or barcode number"
              className="flex-1"
              onChangeText={setText}
              onInk
              onSubmit={() => void lookup(text)}
              placeholder="Type a brand or barcode"
              value={text}
            />
            <Pressable
              accessibilityLabel="Find"
              accessibilityRole="button"
              accessibilityState={{ disabled: !text.trim() }}
              className={
                text.trim()
                  ? 'h-12 w-12 items-center justify-center rounded-2xl bg-[#12B76A] active:opacity-80'
                  : 'h-12 w-12 items-center justify-center rounded-2xl bg-[#12B76A] opacity-40'
              }
              disabled={!text.trim()}
              onPress={() => void lookup(text)}
            >
              <Ionicons color={ink.brandDeep} name="arrow-forward" size={22} />
            </Pressable>
          </View>

          <Text className="px-4 pb-2 pt-3 text-xs text-[#B8C2BB]">No barcode in reach? Try one of these.</Text>
          <ScrollView
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
          >
            {EXAMPLES.map((brand) => (
              <Chip
                accessibilityLabel={`Look up ${brand}`}
                key={brand}
                onInk
                onPress={() => {
                  setText(brand)
                  void lookup(brand)
                }}
              >
                {brand}
              </Chip>
            ))}
          </ScrollView>
        </View>

        {state.kind !== 'idle' ? (
          <View className="overflow-hidden" onLayout={showReceipt} style={{ marginHorizontal: RECEIPT_INSET }}>
            <Animated.View entering={printOut} key={ticket}>
              <ScanUiReceipt
                dark={isDark}
                onBrowse={() => router.push('/market')}
                onReset={reset}
                onSeeStock={() => {
                  if (state.kind === 'found') router.push(`/market/${state.match.stockId}`)
                }}
                state={state}
                stock={found}
                stocksLoading={stocks.isLoading}
                width={receiptWidth}
              />
            </Animated.View>
          </View>
        ) : null}

        <View className="gap-6 px-4 pt-6">
          <ScanUiShelf
            items={shelf}
            onOpen={(stockId) => router.push(`/market/${stockId}`)}
            stockFor={stockFor}
            stocksLoading={stocks.isLoading}
          />
          <Attribution />
        </View>
      </ScrollView>
    </View>
  )
}
