import Ionicons from '@expo/vector-icons/Ionicons'
import { useCameraPermissions, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import * as Linking from 'expo-linking'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { Dimensions, Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import Animated, { Easing, useReducedMotion, withTiming, type EntryAnimationsValues } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { api, type Stock } from '@/features/aisle/api'
import { useStocks } from '@/features/aisle/queries'
import { addToShelf, SHELF_KEY, useStored, type ShelfItem } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { Backdrop, brandGradient, Chip, ink, LogoMark, SearchField } from '@/features/aisle/ui/kit'
import { ScanUiReceipt, type ScanState } from '@/features/scan/scan-ui-receipt'
import { ScanUiScanner, type ScannerMode } from '@/features/scan/scan-ui-scanner'
import { ScanUiShelf } from '@/features/scan/scan-ui-shelf'
import { formatError } from '@/features/wallet/util/format-error'

const BARCODE = /^\d{8,14}$/
const SOLANA_ADDRESS = /[1-9A-HJ-NP-Za-km-z]{32,44}/

// Brands whose makers are listed, for trying the app with no barcode in reach (an emulator has none).
const EXAMPLES = ['Coca-Cola', 'Gillette', 'iPhone', 'Nike', 'Doritos', 'Pampers']

// The screen is locked to portrait, so the camera's height can be fixed once. It must not follow the
// window, which shrinks when the keyboard opens.
const CAMERA_HEIGHT = Math.round(Math.min(340, Math.max(260, Dimensions.get('screen').height * 0.36)))
// The result card is narrower than the panel it comes out of.
const RECEIPT_INSET = 20
// How much of the scanner panel stays in view above a result card.
const PANEL_PEEK = 112
// The scanner panel is deep emerald in both themes. Its gradient starts at the header's colour, so the
// fixed header and the scrolling panel read as one surface.
const PANEL = '#062A20'
const PANEL_GRADIENT =
  'radial-gradient(ellipse 70% 60% at 100% 100%, rgba(52,211,153,0.20), transparent), linear-gradient(180deg, #062A20, #04261C)'

// The result card slides down out of the scanner panel. Its wrapper clips it, so it appears at the
// panel's bottom edge. With reduced motion on, the timing resolves at once.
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
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  // Home's "Type a brand" opens this tab with a fresh `type` param: put the cursor in the field.
  const { type } = useLocalSearchParams<{ type?: string }>()

  useEffect(() => {
    if (!type) return
    const timer = setTimeout(() => input.current?.focus(), 300)
    return () => clearTimeout(timer)
  }, [type])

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

  return (
    <View className="flex-1">
      <Backdrop hero />
      {/* The top of this screen is the deep emerald scanner panel in both themes, so the status bar is always light here. */}
      {focused ? <StatusBar style="light" /> : null}

      <View
        className="flex-row items-center gap-3 px-5 pb-4"
        style={{ backgroundColor: PANEL, paddingTop: insets.top + 12 }}
      >
        <LogoMark size={40} />
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-[26px] font-bold leading-8 tracking-tight text-[#ECFDF5]">
            Aisle
          </Text>
          <Text className="font-sans text-[13px] leading-5 text-[#A7C4B8]">Scan what you buy. Own who makes it.</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        ref={scroll}
        showsVerticalScrollIndicator={false}
      >
        <View
          className="rounded-b-[32px] border-b border-white/10 pb-5"
          onLayout={(event) => {
            panelHeight.current = event.nativeEvent.layout.height
          }}
          style={{ backgroundImage: PANEL_GRADIENT }}
        >
          <View className="mx-4 overflow-hidden rounded-[28px] border border-white/10">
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
          </View>

          <View className="flex-row gap-2 px-4 pt-4">
            <SearchField
              accessibilityLabel="Brand name or barcode number"
              className="flex-1"
              inputRef={input}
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
                  ? 'h-12 w-12 items-center justify-center rounded-2xl active:opacity-80'
                  : 'h-12 w-12 items-center justify-center rounded-2xl opacity-40'
              }
              disabled={!text.trim()}
              onPress={() => void lookup(text)}
              style={{ backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' }}
            >
              <Ionicons color={ink.brandDeep} name="arrow-forward" size={22} />
            </Pressable>
          </View>

          <Text className="px-5 pb-2 pt-4 font-sans text-xs text-[#A7C4B8]">
            No barcode in reach? Try one of these.
          </Text>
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
                onBrowse={() => router.push('/market')}
                onReset={reset}
                onSeeStock={() => {
                  if (state.kind === 'found') router.push(`/market/${state.match.stockId}`)
                }}
                state={state}
                stock={found}
                stocksLoading={stocks.isLoading}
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
