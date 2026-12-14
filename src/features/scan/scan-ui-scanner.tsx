import Ionicons from '@expo/vector-icons/Ionicons'
import { CameraView, type BarcodeScanningResult } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

import { brandGradient, ink, type IconName } from '@/features/aisle/ui/kit'

// What the camera area is showing.
//   live     reading barcodes
//   paused   permission is fine, but a result is on screen or the tab is in the background
//   ask      permission not asked yet, or declined once and askable again
//   blocked  permission declined for good; only the system settings can change it
//   pending  the permission state has not loaded yet
export type ScannerMode = 'ask' | 'blocked' | 'live' | 'paused' | 'pending'

const FRAME_HEIGHT = 132
const SIDE = 32
const BRACKET = 26
// A soft mint glow under the sweeping line.
const SWEEP = { boxShadow: '0 0 12px rgba(52,211,153,0.8)' }

export function ScanUiScanner({
  height,
  locked,
  mode,
  onAllow,
  onBarcode,
  onOpenSettings,
  onResume,
  onToggleTorch,
  torch,
}: {
  height: number
  // A code has been read and is being looked up: the frame turns green and the line stops.
  locked: boolean
  mode: ScannerMode
  onAllow: () => void
  onBarcode: (result: BarcodeScanningResult) => void
  onOpenSettings: () => void
  onResume: () => void
  onToggleTorch: () => void
  torch: boolean
}) {
  return (
    <View className="overflow-hidden bg-black" style={{ height }}>
      {mode === 'live' ? (
        <>
          <CameraView
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
            enableTorch={torch}
            facing="back"
            onBarcodeScanned={onBarcode}
            style={StyleSheet.absoluteFill}
          />
          <Viewfinder locked={locked} />
          <Pressable
            accessibilityLabel="Torch"
            accessibilityRole="switch"
            accessibilityState={{ checked: torch }}
            className={
              torch
                ? 'absolute right-3 top-3 h-11 w-11 items-center justify-center rounded-full'
                : 'absolute right-3 top-3 h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45'
            }
            style={torch ? { backgroundImage: brandGradient } : undefined}
            onPress={() => {
              void Haptics.selectionAsync()
              onToggleTorch()
            }}
          >
            <Ionicons
              color={torch ? ink.brandDeep : '#FFFFFF'}
              name={torch ? 'flashlight' : 'flashlight-outline'}
              size={20}
            />
          </Pressable>
          <View className="pointer-events-none absolute bottom-3 left-0 right-0 items-center">
            <View className="flex-row items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3.5 py-1.5">
              <View
                className={locked ? 'h-1.5 w-1.5 rounded-full bg-[#34D399]' : 'h-1.5 w-1.5 rounded-full bg-white/70'}
              />
              <Text className="text-[13px] font-medium text-white">
                {locked ? 'Got it. Looking it up' : 'Line up the barcode inside the frame'}
              </Text>
            </View>
          </View>
        </>
      ) : mode === 'ask' ? (
        <Message
          action="Allow camera"
          body="Aisle uses the camera only to read product barcodes. Nothing is recorded or uploaded."
          icon="camera-outline"
          onPress={onAllow}
          title="Turn on the camera to scan"
        />
      ) : mode === 'blocked' ? (
        <Message
          action="Open settings"
          body="Allow the camera for Aisle in Settings, or type a brand name below."
          icon="videocam-off-outline"
          onPress={onOpenSettings}
          title="Camera access is off"
        />
      ) : mode === 'paused' ? (
        <Message
          action="Scan again"
          body="The camera is off while a result is open."
          icon="pause-circle-outline"
          onPress={onResume}
          title="Scanner paused"
        />
      ) : null}
    </View>
  )
}

// Dimmed surround, four corner brackets and a sweeping line: the part of the picture that gets read.
function Viewfinder({ locked }: { locked: boolean }) {
  const still = useReducedMotion()
  const sweep = useSharedValue(0)
  const moving = !still && !locked

  useEffect(() => {
    if (!moving) return
    sweep.set(0)
    sweep.set(withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.quad) }), -1, true))
    return () => cancelAnimation(sweep)
  }, [moving, sweep])

  const line = useAnimatedStyle(() => ({
    transform: [{ translateY: 10 + sweep.get() * (FRAME_HEIGHT - 22) }],
  }))
  const color = locked ? ink.brandBright : '#ECFDF5'

  return (
    <View
      accessibilityElementsHidden
      className="pointer-events-none"
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <View className="flex-1 bg-black/45" />
      <View className="flex-row" style={{ height: FRAME_HEIGHT }}>
        <View className="bg-black/45" style={{ width: SIDE }} />
        <View className="flex-1">
          <Bracket color={color} corner="tl" />
          <Bracket color={color} corner="tr" />
          <Bracket color={color} corner="bl" />
          <Bracket color={color} corner="br" />
          {locked ? null : moving ? (
            <Animated.View
              className="absolute left-3 right-3 top-0 h-0.5 rounded-full bg-[#34D399]"
              style={[line, SWEEP]}
            />
          ) : (
            <View
              className="absolute left-3 right-3 h-0.5 rounded-full bg-[#34D399]"
              style={[{ top: FRAME_HEIGHT / 2 - 1 }, SWEEP]}
            />
          )}
        </View>
        <View className="bg-black/45" style={{ width: SIDE }} />
      </View>
      <View className="flex-1 bg-black/45" />
    </View>
  )
}

function Bracket({ color, corner }: { color: string; corner: 'bl' | 'br' | 'tl' | 'tr' }) {
  const top = corner[0] === 't'
  const left = corner[1] === 'l'
  return (
    <View
      style={{
        borderColor: color,
        height: BRACKET,
        position: 'absolute',
        width: BRACKET,
        ...(top ? { borderTopWidth: 3, top: 0 } : { borderBottomWidth: 3, bottom: 0 }),
        ...(left ? { borderLeftWidth: 3, left: 0 } : { borderRightWidth: 3, right: 0 }),
        ...(top && left ? { borderTopLeftRadius: 10 } : null),
        ...(top && !left ? { borderTopRightRadius: 10 } : null),
        ...(!top && left ? { borderBottomLeftRadius: 10 } : null),
        ...(!top && !left ? { borderBottomRightRadius: 10 } : null),
      }}
    />
  )
}

// The camera area when it is not showing a picture. Always on the dark panel, so colours are fixed.
const MESSAGE_BG =
  'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(52,211,153,0.16), transparent), linear-gradient(180deg, #08352A, #041F17)'
function Message({
  action,
  body,
  icon,
  onPress,
  title,
}: {
  action: string
  body: string
  icon: IconName
  onPress: () => void
  title: string
}) {
  return (
    <View className="flex-1 items-center justify-center gap-2 px-8" style={{ backgroundImage: MESSAGE_BG }}>
      <View
        className="mb-1 h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/10"
        style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)' }}
      >
        <Ionicons color={ink.mint} name={icon} size={26} />
      </View>
      <Text className="text-center text-lg font-bold text-[#ECFDF5]">{title}</Text>
      <Text className="text-center font-sans text-sm leading-5 text-[#A7C4B8]">{body}</Text>
      <Pressable
        accessibilityRole="button"
        className="mt-2 min-h-11 items-center justify-center rounded-full px-6 active:opacity-80"
        onPress={() => {
          void Haptics.selectionAsync()
          onPress()
        }}
        style={{ backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' }}
      >
        <Text className="text-sm font-bold text-[#022C22]">{action}</Text>
      </Pressable>
    </View>
  )
}
