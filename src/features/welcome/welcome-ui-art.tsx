// The welcome pages' illustrations, drawn from views, icons and gradients. They show no figures on
// purpose: a made-up price would read as a real one.
import Ionicons from '@expo/vector-icons/Ionicons'
import { cn } from 'heroui-native/utils'
import { useEffect, type PropsWithChildren } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { brandGradient, glass, IconWell, ink, LogoMark, useGlassRim, useIsDark } from '@/features/aisle/ui/kit'

// Bar widths of a made-up EAN-style code, in units. Drawn black on white like a real label.
const BARS = [2, 1, 1, 3, 1, 2, 2, 1, 1, 1, 3, 2, 1, 1, 2, 3, 1, 1, 2, 1, 1, 2, 3, 1, 1, 2]

export function BarcodeArt({ height = 72, unit = 3 }: { height?: number; unit?: number }) {
  return (
    <View
      accessibilityElementsHidden
      className="flex-row items-stretch rounded-lg bg-white px-3 py-2.5"
      importantForAccessibility="no-hide-descendants"
      style={{ boxShadow: '0 6px 18px rgba(2,44,34,0.18)', height }}
    >
      {BARS.map((width, index) => (
        <View
          key={index}
          style={{ backgroundColor: index % 2 === 0 ? '#07110D' : 'transparent', width: width * unit }}
        />
      ))}
    </View>
  )
}

// A soft emerald pool of light behind each illustration.
function Stage({ children }: PropsWithChildren) {
  const dark = useIsDark()
  return (
    <View
      accessibilityElementsHidden
      className="h-[300px] w-full items-center justify-center"
      importantForAccessibility="no-hide-descendants"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 50%, ${dark ? 'rgba(16,185,129,0.22)' : 'rgba(110,231,183,0.45)'}, transparent 65%)`,
      }}
    >
      {children}
    </View>
  )
}

// A short placeholder line standing in for text inside an illustration.
function Line({ className }: { className?: string }) {
  return <View className={cn('h-2 rounded-full bg-black/10 dark:bg-white/15', className)} />
}

function Corner({ position }: { position: 'bl' | 'br' | 'tl' | 'tr' }) {
  const top = position[0] === 't'
  const left = position[1] === 'l'
  return (
    <View
      style={{
        borderColor: ink.brandBright,
        borderBottomLeftRadius: !top && left ? 18 : 0,
        borderBottomRightRadius: !top && !left ? 18 : 0,
        borderBottomWidth: top ? 0 : 4,
        borderLeftWidth: left ? 4 : 0,
        borderRightWidth: left ? 0 : 4,
        borderTopLeftRadius: top && left ? 18 : 0,
        borderTopRightRadius: top && !left ? 18 : 0,
        borderTopWidth: top ? 4 : 0,
        bottom: top ? undefined : 0,
        height: 40,
        left: left ? 0 : undefined,
        position: 'absolute',
        right: left ? undefined : 0,
        top: top ? 0 : undefined,
        width: 40,
      }}
    />
  )
}

const FINDER = 220

// Page one: a camera viewfinder locked onto a barcode, with the read line sweeping across it.
export function ScanArt() {
  const still = useReducedMotion()
  const sweep = useSharedValue(0)

  useEffect(() => {
    if (still) return
    sweep.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true))
    return () => cancelAnimation(sweep)
  }, [still, sweep])

  const line = useAnimatedStyle(() => ({ transform: [{ translateY: 56 + sweep.get() * 100 }] }))

  return (
    <Stage>
      <View
        className="items-center justify-center rounded-[36px] border border-white/10"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(52,211,153,0.22), transparent), linear-gradient(180deg, #08352A, #041F17)',
          boxShadow: '0 18px 40px rgba(2,44,34,0.35), inset 0 1px 0 rgba(255,255,255,0.10)',
          height: FINDER,
          width: FINDER,
        }}
      >
        <View style={{ height: FINDER - 44, width: FINDER - 44 }}>
          <Corner position="tl" />
          <Corner position="tr" />
          <Corner position="bl" />
          <Corner position="br" />
        </View>
        <View className="absolute">
          <BarcodeArt height={84} unit={3} />
        </View>
        <Animated.View
          className="absolute left-8 right-8 top-0 h-[3px] rounded-full"
          style={[{ backgroundColor: ink.mint, boxShadow: '0 0 12px rgba(110,231,183,0.9)' }, line]}
        />
      </View>
      <View
        className="absolute bottom-6 flex-row items-center gap-1.5 rounded-full px-3.5 py-2"
        style={{ backgroundImage: brandGradient, boxShadow: '0 8px 20px rgba(16,185,129,0.30)' }}
      >
        <Ionicons color={ink.brandDeep} name="checkmark-circle" size={16} />
        <Text className="text-xs font-bold text-[#022C22]">Barcode read</Text>
      </View>
    </Stage>
  )
}

// Page two: a product card linked down to the listed company behind it, with a live trend line.
export function MakerArt() {
  const rim = useGlassRim()
  const dark = useIsDark()
  return (
    <Stage>
      <View className="w-64 items-center">
        <View className={cn('w-52 flex-row items-center gap-3 rounded-2xl p-3', glass)} style={{ boxShadow: rim }}>
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-white">
            <Ionicons color="#0F1C17" name="cafe-outline" size={22} />
          </View>
          <View className="flex-1 gap-2">
            <Line className="w-24" />
            <Line className="w-16 opacity-70" />
          </View>
        </View>

        <View className="items-center py-1.5">
          <View className="h-5 w-0.5 rounded-full bg-emerald-500/50" />
          <Ionicons color={dark ? ink.brandBright : '#047857'} name="chevron-down" size={18} />
        </View>

        <View
          className={cn('w-64 gap-3 rounded-3xl p-4', glass)}
          style={{ boxShadow: `${rim}, 0 14px 30px rgba(6,78,59,${dark ? 0.35 : 0.12})` }}
        >
          <View className="flex-row items-center gap-3">
            <IconWell icon="business" size={40} />
            <View className="flex-1 gap-2">
              <Line className="w-28" />
              <Line className="w-14 opacity-70" />
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1">
              <View className="h-1.5 w-1.5 rounded-full bg-[#8DC63F]" />
              <Text className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">Live</Text>
            </View>
          </View>
          <Svg height={64} viewBox="0 0 220 64" width="100%">
            <Defs>
              <LinearGradient id="maker-fill" x1="0" x2="0" y1="0" y2="1">
                <Stop offset="0" stopColor={ink.brand} stopOpacity={0.35} />
                <Stop offset="1" stopColor={ink.brand} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path
              d="M0,50 C20,46 30,52 48,40 S78,30 96,34 S126,18 146,22 S180,10 200,8 L220,6 L220,64 L0,64 Z"
              fill="url(#maker-fill)"
            />
            <Path
              d="M0,50 C20,46 30,52 48,40 S78,30 96,34 S126,18 146,22 S180,10 200,8 L220,6"
              fill="none"
              stroke={dark ? ink.brandBright : ink.brand}
              strokeLinecap="round"
              strokeWidth={3}
            />
          </Svg>
          <View className="flex-row items-center gap-1.5">
            <View className="h-1.5 w-1.5 rounded-full bg-[#8DC63F]" />
            <Text className="font-sans text-[11px] text-neutral-600 dark:text-neutral-400">Priced by CoinGecko</Text>
          </View>
        </View>
      </View>
    </Stage>
  )
}

// Page three: a Seeker-style phone with the wallet's approve sheet up, one signature from done.
export function OwnArt() {
  return (
    <Stage>
      <View
        className="h-[260px] w-[196px] items-center gap-4 rounded-[36px] border border-white/10 px-4 pt-5"
        style={{
          backgroundImage: 'linear-gradient(180deg, #0A3A2D, #041F17)',
          boxShadow: '0 18px 40px rgba(2,44,34,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
        }}
      >
        <View className="h-1.5 w-12 rounded-full bg-white/15" />
        <LogoMark size={40} />
        <View className="w-full gap-3 rounded-3xl border border-white/10 bg-white/10 p-3.5">
          <View className="flex-row items-center gap-2.5">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/20">
              <Ionicons color={ink.mint} name="finger-print" size={20} />
            </View>
            <View className="flex-1 gap-1.5">
              <View className="h-2 w-20 rounded-full bg-white/30" />
              <View className="h-2 w-12 rounded-full bg-white/15" />
            </View>
          </View>
          <View
            className="h-10 items-center justify-center rounded-2xl"
            style={{ backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' }}
          >
            <Text className="text-sm font-bold text-[#022C22]">Approve</Text>
          </View>
        </View>
      </View>
      <View className="absolute right-6 top-10 flex-row items-center gap-1.5 rounded-full border border-white/10 bg-[#062A20] px-3 py-1.5">
        <Ionicons color={ink.mint} name="shield-checkmark" size={13} />
        <Text className="text-[11px] font-semibold text-[#ECFDF5]">Solana</Text>
      </View>
    </Stage>
  )
}
