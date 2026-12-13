// Aisle's UI kit. The look is a shop receipt: paper cards, dashed tear lines, itemised rows and
// monospaced money. Screens build from these pieces so the whole app reads as one thing.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useEffect, useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react'
import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Path, Rect } from 'react-native-svg'
import { cn } from 'heroui-native/utils'

import { formatPct } from '@/features/aisle/format'

export const ink = {
  brand: '#12B76A',
  brandDeep: '#0B1F14',
  down: '#EF4444',
  muted: '#8A938C',
  paper: '#F5F5F0',
  // The paper card's colour in the dark theme, for drawn shapes that must match a <Paper>.
  paperDark: '#10261A',
  up: '#16A34A',
  warn: '#D97706',
} as const

export type Tone = 'brand' | 'down' | 'neutral' | 'up' | 'warn'

// Text colours are picked to hold 4.5:1 on paper in both themes.
const toneText: Record<Tone, string> = {
  brand: 'text-[#0A6B3D] dark:text-[#34D399]',
  down: 'text-red-700 dark:text-red-400',
  neutral: 'text-neutral-700 dark:text-neutral-200',
  up: 'text-green-700 dark:text-green-400',
  warn: 'text-amber-700 dark:text-amber-400',
}

const toneFill: Record<Tone, string> = {
  brand: 'bg-[#12B76A]/15',
  down: 'bg-red-500/15',
  neutral: 'bg-neutral-500/15',
  up: 'bg-green-500/15',
  warn: 'bg-amber-500/15',
}

// A paper card. `flush` drops the padding for lists that draw their own rows.
export function Paper({ children, className, flush }: PropsWithChildren<{ className?: string; flush?: boolean }>) {
  return (
    <View
      className={cn(
        'rounded-3xl border border-black/10 bg-[#F5F5F0] dark:border-white/10 dark:bg-[#10261A]',
        flush ? '' : 'gap-3 p-4',
        className,
      )}
    >
      {children}
    </View>
  )
}

// The dashed tear line of a receipt. Android only draws dashes when all four borders match, so the
// line is the top edge of a fully bordered strip, with the rest clipped away.
export function Perforation({ className }: { className?: string }) {
  return (
    <View className={cn('h-px overflow-hidden', className)}>
      <View className="h-1 border border-dashed border-black/25 dark:border-white/25" />
    </View>
  )
}

// Small capital label above a value or a section.
export function Label({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <Text
      className={cn(
        'text-xs font-semibold uppercase tracking-widest text-neutral-600 dark:text-neutral-400',
        className,
      )}
    >
      {children}
    </Text>
  )
}

// Each weight of the mono face is its own family (see src/global.css). The weight class in
// `className` picks it, and the inline style wins over the family that class would set.
function monoFamily(className = '') {
  if (/\bfont-(bold|extrabold|black)\b/.test(className)) return 'JetBrainsMono_700Bold'
  if (/\bfont-(medium|semibold)\b/.test(className)) return 'JetBrainsMono_500Medium'
  return 'JetBrainsMono_400Regular'
}

// Money and other figures: monospaced with fixed-width digits so columns line up.
export function Money({
  children,
  className,
  numberOfLines,
}: PropsWithChildren<{ className?: string; numberOfLines?: number }>) {
  return (
    <Text
      className={cn('font-mono text-neutral-900 dark:text-white', className)}
      numberOfLines={numberOfLines}
      style={{ fontFamily: monoFamily(className), fontVariant: ['tabular-nums'] }}
    >
      {children}
    </Text>
  )
}

// One itemised receipt row: what it is on the left, the figure on the right.
export function LineItem({
  emphasis,
  label,
  tone = 'neutral',
  value,
}: {
  emphasis?: boolean
  label: string
  tone?: Tone
  value: ReactNode
}) {
  return (
    <View className="min-h-7 flex-row items-center justify-between gap-3">
      <Text
        className={cn(
          'flex-shrink text-sm text-neutral-600 dark:text-neutral-300',
          emphasis && 'text-base font-bold text-neutral-900 dark:text-white',
        )}
      >
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Money className={cn('text-sm', emphasis && 'text-base font-bold', tone !== 'neutral' && toneText[tone])}>
          {value}
        </Money>
      ) : (
        value
      )}
    </View>
  )
}

export function Tag({ children, icon, tone = 'neutral' }: PropsWithChildren<{ icon?: IconName; tone?: Tone }>) {
  return (
    <View className={cn('flex-row items-center gap-1 self-start rounded-full px-2.5 py-1', toneFill[tone])}>
      {icon ? <Ionicons color={toneColor(tone)} name={icon} size={12} /> : null}
      <Text className={cn('flex-shrink text-xs font-semibold', toneText[tone])}>{children}</Text>
    </View>
  )
}

// Percent change with direction. Colour is never the only signal: the arrow and sign carry it too.
export function Delta({ className, value }: { className?: string; value: number | null | undefined }) {
  const known = value !== null && value !== undefined && Number.isFinite(value)
  const up = (value ?? 0) >= 0
  return (
    <View className="flex-row items-center gap-0.5">
      {known ? <Ionicons color={up ? ink.up : ink.down} name={up ? 'caret-up' : 'caret-down'} size={11} /> : null}
      <Money className={cn('text-sm font-semibold', known ? (up ? toneText.up : toneText.down) : '', className)}>
        {formatPct(value)}
      </Money>
    </View>
  )
}

export type IconName = ComponentProps<typeof Ionicons>['name']

export function toneColor(tone: Tone) {
  return tone === 'neutral' ? ink.muted : ink[tone]
}

// The one button. Primary is the green call to action; there should be one per screen.
// Its label is brand ink, not white: white on this green is only 2.6:1.
export function Cta({
  children,
  className,
  disabled,
  icon,
  loading,
  onPress,
  variant = 'primary',
}: PropsWithChildren<{
  className?: string
  disabled?: boolean
  icon?: IconName
  loading?: boolean
  onPress: () => void
  variant?: 'ghost' | 'primary' | 'secondary'
}>) {
  const off = disabled || loading
  const label =
    variant === 'primary'
      ? 'text-[#0B1F14]'
      : variant === 'secondary'
        ? 'text-neutral-900 dark:text-white'
        : toneText.brand
  const glyph = variant === 'primary' ? ink.brandDeep : ink.brand
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: off }}
      className={cn(
        'min-h-13 flex-row items-center justify-center gap-2 rounded-2xl px-5 py-3.5 active:opacity-80',
        variant === 'primary' && 'bg-[#12B76A]',
        variant === 'secondary' && 'border border-black/20 dark:border-white/25',
        off && 'opacity-45',
        className,
      )}
      disabled={off}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
    >
      {loading ? <ActivityIndicator color={glyph} /> : icon ? <Ionicons color={glyph} name={icon} size={18} /> : null}
      <Text className={cn('text-base font-bold', label)}>{children}</Text>
    </Pressable>
  )
}

export function Segmented<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string
  onChange: (value: T) => void
  options: readonly { label: string; value: T }[]
  value: T
}) {
  return (
    <View accessibilityLabel={label} className="flex-row rounded-2xl bg-black/5 p-1 dark:bg-white/10">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={cn(
              'min-h-11 flex-1 items-center justify-center rounded-xl px-3',
              selected && 'bg-white dark:bg-[#1B3A29]',
            )}
            key={option.value}
            onPress={() => {
              void Haptics.selectionAsync()
              onChange(option.value)
            }}
          >
            <Text
              className={cn(
                'text-sm font-semibold',
                selected ? 'text-neutral-900 dark:text-white' : 'text-neutral-600 dark:text-neutral-400',
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// A pill you can tap. With `selected` it is a filter that shows its state; without, a shortcut.
// `onInk` is for chips that sit on the deep green scanner panel, which is dark in both themes.
export function Chip({
  accessibilityLabel,
  children,
  icon,
  onInk,
  onPress,
  selected,
}: PropsWithChildren<{
  accessibilityLabel?: string
  icon?: IconName
  onInk?: boolean
  onPress: () => void
  selected?: boolean
}>) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      className={cn(
        'h-9 flex-row items-center gap-1.5 rounded-full border px-3.5 active:opacity-70',
        onInk
          ? 'border-white/30'
          : selected
            ? 'border-[#0B1F14] bg-[#0B1F14] dark:border-[#F5F5F0] dark:bg-[#F5F5F0]'
            : 'border-black/20 dark:border-white/25',
      )}
      // The pill is 36dp tall; the slop brings the touch target to 44dp.
      hitSlop={{ bottom: 4, top: 4 }}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
    >
      {icon ? <Ionicons color={onInk ? ink.paper : ink.muted} name={icon} size={14} /> : null}
      <Text
        className={cn(
          'text-sm font-semibold',
          onInk
            ? 'text-[#F5F5F0]'
            : selected
              ? 'text-[#F5F5F0] dark:text-[#0B1F14]'
              : 'text-neutral-700 dark:text-neutral-200',
        )}
      >
        {children}
      </Text>
    </Pressable>
  )
}

// A text field for looking something up: search icon, the input, and a clear button once there is text.
export function SearchField({
  accessibilityLabel,
  className,
  onChangeText,
  onInk,
  onSubmit,
  placeholder,
  value,
}: {
  accessibilityLabel: string
  className?: string
  onChangeText: (text: string) => void
  onInk?: boolean
  onSubmit?: () => void
  placeholder: string
  value: string
}) {
  return (
    <View
      className={cn(
        'h-12 flex-row items-center rounded-2xl pl-3.5',
        onInk ? 'bg-white/10' : 'bg-black/5 dark:bg-white/10',
        className,
      )}
    >
      <Ionicons color={onInk ? '#B8C2BB' : ink.muted} name="search" size={18} />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        className={cn(
          'h-12 flex-1 px-2.5 text-base font-medium',
          onInk ? 'text-white' : 'text-neutral-900 dark:text-white',
        )}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColorClassName={onInk ? 'accent-[#B8C2BB]' : 'accent-neutral-500 dark:accent-neutral-400'}
        returnKeyType="search"
        value={value}
      />
      {value ? (
        <Pressable
          accessibilityLabel="Clear"
          accessibilityRole="button"
          className="h-12 w-11 items-center justify-center active:opacity-60"
          onPress={() => onChangeText('')}
        >
          <Ionicons color={onInk ? '#B8C2BB' : ink.muted} name="close-circle" size={18} />
        </Pressable>
      ) : null}
    </View>
  )
}

export function TokenAvatar({ image, size = 40, symbol }: { image: string | null; size?: number; symbol: string }) {
  const [failed, setFailed] = useState(false)
  if (image && !failed) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        onError={() => setFailed(true)}
        source={{ uri: image }}
        style={{ backgroundColor: '#E5E5E0', borderRadius: size / 2, height: size, width: size }}
      />
    )
  }
  return (
    <View
      className="items-center justify-center bg-black/10 dark:bg-white/15"
      style={{ borderRadius: size / 2, height: size, width: size }}
    >
      <Text
        className="font-bold text-neutral-700 dark:text-neutral-200"
        style={{ fontSize: Math.max(12, size * 0.35) }}
      >
        {symbol.slice(0, 2).toUpperCase()}
      </Text>
    </View>
  )
}

// A placeholder block. It breathes while loading, and holds still when the system asks for less motion.
export function Skeleton({ className }: { className?: string }) {
  const still = useReducedMotion()
  const opacity = useSharedValue(1)

  useEffect(() => {
    if (still) return
    opacity.set(withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true))
    return () => cancelAnimation(opacity)
  }, [opacity, still])

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }))
  return <Animated.View className={cn('rounded-xl bg-black/10 dark:bg-white/10', className)} style={pulse} />
}

export function EmptyState({
  action,
  body,
  icon,
  title,
}: {
  action?: ReactNode
  body: string
  icon: IconName
  title: string
}) {
  return (
    <View className="items-center gap-3 px-6 py-10">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
        <Ionicons color={ink.muted} name={icon} size={30} />
      </View>
      <Text className="text-center text-lg font-bold text-neutral-900 dark:text-white">{title}</Text>
      <Text className="text-center text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{body}</Text>
      {action}
    </View>
  )
}

// Decorative barcode strip, drawn from a seed so each stock gets its own.
export function BarcodeRule({
  color = ink.muted,
  height = 28,
  seed,
  width,
}: {
  color?: string
  height?: number
  seed: string
  width: number
}) {
  const bars: { w: number; x: number }[] = []
  let x = 0
  let state = [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)
  while (x < width) {
    state = (state * 1664525 + 1013904223) >>> 0
    const w = 1 + (state % 4)
    state = (state * 1664525 + 1013904223) >>> 0
    const gap = 1 + (state % 3)
    if (x + w <= width) bars.push({ w, x })
    x += w + gap
  }
  return (
    <Svg accessibilityElementsHidden height={height} importantForAccessibility="no-hide-descendants" width={width}>
      {bars.map((bar) => (
        <Rect fill={color} height={height} key={bar.x} width={bar.w} x={bar.x} y={0} />
      ))}
    </Svg>
  )
}

// The torn bottom edge of a receipt: a row of teeth in the paper's colour. Put it right under a
// <Paper> with a square bottom, and pass the same colour and width as that paper. `stroke` outlines
// the teeth, for paper that is close to the page colour.
export function ReceiptEdge({
  color,
  stroke,
  tooth = 7,
  width,
}: {
  color: string
  stroke?: string
  tooth?: number
  width: number
}) {
  const count = Math.max(1, Math.round(width / (tooth * 2)))
  const step = width / count
  let d = 'M0,0'
  for (let i = 0; i < count; i++) d += ` L${((i + 0.5) * step).toFixed(1)},${tooth} L${((i + 1) * step).toFixed(1)},0`
  return (
    <Svg accessibilityElementsHidden height={tooth + 1} importantForAccessibility="no-hide-descendants" width={width}>
      <Path d={`${d} Z`} fill={color} />
      {stroke ? <Path d={d} fill="none" stroke={stroke} strokeWidth={1} /> : null}
    </Svg>
  )
}
