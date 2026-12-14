// Aisle's UI kit. The look is liquid glass over deep emerald: frosted translucent cards with a hairline edge
// and a lit top rim, an emerald-to-mint gradient for the one call to action, Sora for display type and
// figures, Manrope for body copy. Screens build from these pieces so the whole app reads as one thing.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import {
  useEffect,
  useState,
  type ComponentProps,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
  type Ref,
} from 'react'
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
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { cn } from 'heroui-native/utils'
import { useUniwind } from 'uniwind'

import { formatPct } from '@/features/aisle/format'

export const ink = {
  brand: '#10B981',
  // Brand green bright enough to carry text and icons on the dark canvas.
  brandBright: '#34D399',
  // Text and glyphs that sit on the brand gradient.
  brandDeep: '#022C22',
  canvasDark: '#04130E',
  canvasLight: '#F3F7F5',
  down: '#F43F5E',
  mint: '#6EE7B7',
  muted: '#8EA39A',
  // Kept for callers that still pass a card colour; the receipt shims below ignore it now.
  paper: '#FFFFFF',
  paperDark: '#0C1F19',
  up: '#10B981',
  warn: '#F59E0B',
} as const

// The brand gradient: mint into emerald. Deep ink on it holds 5.9:1 at its darkest stop.
export const brandGradient = `linear-gradient(135deg, ${ink.mint} 0%, ${ink.brandBright} 45%, ${ink.brand} 100%)`

export type Tone = 'brand' | 'down' | 'neutral' | 'up' | 'warn'

// Text colours are picked to hold 4.5:1 on the glass cards in both themes.
const toneText: Record<Tone, string> = {
  brand: 'text-emerald-700 dark:text-emerald-300',
  down: 'text-rose-700 dark:text-rose-400',
  neutral: 'text-neutral-700 dark:text-neutral-200',
  up: 'text-emerald-700 dark:text-emerald-400',
  warn: 'text-amber-700 dark:text-amber-400',
}

const toneFill: Record<Tone, string> = {
  brand: 'bg-emerald-500/15',
  down: 'bg-rose-500/15',
  neutral: 'bg-black/5 dark:bg-white/10',
  up: 'bg-emerald-500/15',
  warn: 'bg-amber-500/15',
}

export function useIsDark() {
  return useUniwind().theme === 'dark'
}

// The page behind everything: a still canvas with soft emerald light pooled low on the screen. The top
// stays the plain canvas colour so it meets the navigation header without a seam. `hero` adds light at
// the top too, for screens that draw their own header.
export function Backdrop({ hero }: { hero?: boolean }) {
  const dark = useIsDark()
  const glow = dark ? 'rgba(16,185,129,0.16)' : 'rgba(110,231,183,0.38)'
  const glow2 = dark ? 'rgba(110,231,183,0.07)' : 'rgba(16,185,129,0.10)'
  const layers = [
    hero ? `radial-gradient(ellipse 90% 45% at 85% 0%, ${glow}, transparent)` : null,
    `radial-gradient(ellipse 80% 40% at 100% 55%, ${glow2}, transparent)`,
    `radial-gradient(ellipse 90% 45% at 0% 100%, ${glow}, transparent)`,
    dark
      ? `linear-gradient(180deg, ${ink.canvasDark}, #020B08)`
      : `linear-gradient(180deg, ${ink.canvasLight}, #E7F1EC)`,
  ].filter(Boolean)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ backgroundImage: layers.join(', '), bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
    />
  )
}

// The frosted fill and hairline edge every glass surface shares.
export const glass = 'border border-black/5 bg-white/80 dark:border-white/10 dark:bg-white/5'

// The lit top rim that makes a translucent card read as glass.
export function useGlassRim() {
  return useIsDark() ? 'inset 0 1px 0 rgba(255,255,255,0.08)' : 'inset 0 1px 0 rgba(255,255,255,0.9)'
}

// A glass card. `flush` drops the padding for lists that draw their own rows.
export function Paper({ children, className, flush }: PropsWithChildren<{ className?: string; flush?: boolean }>) {
  const boxShadow = useGlassRim()
  return (
    <View className={cn('rounded-3xl', glass, flush ? '' : 'gap-3 p-5', className)} style={{ boxShadow }}>
      {children}
    </View>
  )
}

// A hairline divider between the parts of a card. (The name is from the receipt look it replaced.)
export function Perforation({ className }: { className?: string }) {
  return <View className={cn('h-px bg-black/5 dark:bg-white/10', className)} />
}

// Small capital label above a value or a section.
export function Label({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <Text
      className={cn(
        'text-[11px] font-semibold uppercase tracking-[1.4px] text-neutral-600 dark:text-neutral-400',
        className,
      )}
    >
      {children}
    </Text>
  )
}

// Each weight is its own family (see src/global.css). The weight class in `className` picks it, and the
// inline style wins over the family that class would set. Heavy figures are Sora, light ones Manrope.
function figureFamily(className = '') {
  if (/\bfont-(extrabold|black)\b/.test(className)) return 'Sora_800ExtraBold'
  if (/\bfont-bold\b/.test(className)) return 'Sora_700Bold'
  if (/\bfont-semibold\b/.test(className)) return 'Sora_600SemiBold'
  if (/\bfont-medium\b/.test(className)) return 'Manrope_600SemiBold'
  return 'Manrope_500Medium'
}

// Money and other figures, with fixed-width digits so columns line up.
export function Money({
  children,
  className,
  numberOfLines,
}: PropsWithChildren<{ className?: string; numberOfLines?: number }>) {
  return (
    <Text
      className={cn('text-neutral-900 dark:text-white', className)}
      numberOfLines={numberOfLines}
      style={{ fontFamily: figureFamily(className), fontVariant: ['tabular-nums'] }}
    >
      {children}
    </Text>
  )
}

// One row of a breakdown: what it is on the left, the figure on the right.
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
    <View className="min-h-8 flex-row items-center justify-between gap-3">
      <Text
        className={cn(
          'flex-shrink',
          emphasis
            ? 'text-base font-bold text-neutral-900 dark:text-white'
            : 'font-sans text-sm text-neutral-600 dark:text-neutral-300',
        )}
      >
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Money
          className={cn('text-sm font-medium', emphasis && 'text-base font-bold', tone !== 'neutral' && toneText[tone])}
        >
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
// `pill` sets it in a tinted capsule, for lists and quotes.
export function Delta({
  className,
  pill,
  value,
}: {
  className?: string
  pill?: boolean
  value: number | null | undefined
}) {
  const known = value !== null && value !== undefined && Number.isFinite(value)
  const up = (value ?? 0) >= 0
  return (
    <View
      className={cn(
        'flex-row items-center gap-0.5',
        pill && 'rounded-full px-2 py-0.5',
        pill && (known ? (up ? toneFill.up : toneFill.down) : toneFill.neutral),
      )}
    >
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

// The one button. Primary is the gradient call to action; there should be one per screen.
// Its label is deep ink, not white: white on this green is under 2.5:1.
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
  const dark = useIsDark()
  const rim = useGlassRim()
  const off = disabled || loading
  const label =
    variant === 'primary'
      ? 'text-[#022C22]'
      : variant === 'secondary'
        ? 'text-neutral-900 dark:text-white'
        : toneText.brand
  const glyph =
    variant === 'primary'
      ? ink.brandDeep
      : variant === 'secondary'
        ? dark
          ? '#FFFFFF'
          : '#0F1C17'
        : dark
          ? ink.brandBright
          : '#047857'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: off }}
      className={cn(
        'min-h-13 flex-row items-center justify-center gap-2 rounded-2xl px-5 py-3.5 active:opacity-80',
        variant === 'secondary' && glass,
        off && 'opacity-45',
        className,
      )}
      disabled={off}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      style={
        variant === 'primary'
          ? {
              backgroundImage: brandGradient,
              boxShadow: dark
                ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 24px rgba(16,185,129,0.25)'
                : 'inset 0 1px 0 rgba(255,255,255,0.55), 0 8px 20px rgba(5,150,105,0.20)',
            }
          : variant === 'secondary'
            ? { boxShadow: rim }
            : undefined
      }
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
  const dark = useIsDark()
  return (
    <View
      accessibilityLabel={label}
      className="flex-row rounded-2xl border border-black/5 bg-black/5 p-1 dark:border-white/5 dark:bg-white/5"
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={cn(
              'min-h-11 flex-1 items-center justify-center rounded-xl px-3',
              selected && 'bg-white dark:bg-white/10',
            )}
            key={option.value}
            onPress={() => {
              void Haptics.selectionAsync()
              onChange(option.value)
            }}
            style={
              selected
                ? {
                    boxShadow: dark ? 'inset 0 1px 0 rgba(255,255,255,0.10)' : '0 1px 3px rgba(6,78,59,0.12)',
                  }
                : undefined
            }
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
// `onInk` is for chips on the dark scanner panel, which is dark in both themes.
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
  const lit = selected && !onInk
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      className={cn(
        'h-9 flex-row items-center gap-1.5 rounded-full border px-4 active:opacity-70',
        onInk
          ? 'border-white/15 bg-white/10'
          : lit
            ? 'border-transparent'
            : 'border-black/5 bg-white/80 dark:border-white/10 dark:bg-white/5',
      )}
      // The pill is 36dp tall; the slop brings the touch target to 44dp.
      hitSlop={{ bottom: 4, top: 4 }}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      style={lit ? { backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' } : undefined}
    >
      {icon ? <Ionicons color={onInk ? '#ECFDF5' : lit ? ink.brandDeep : ink.muted} name={icon} size={14} /> : null}
      <Text
        className={cn(
          'text-sm font-semibold',
          onInk ? 'text-[#ECFDF5]' : lit ? 'text-[#022C22]' : 'text-neutral-700 dark:text-neutral-200',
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
  inputRef,
  onChangeText,
  onInk,
  onSubmit,
  placeholder,
  value,
}: {
  accessibilityLabel: string
  className?: string
  inputRef?: Ref<ComponentRef<typeof TextInput>>
  onChangeText: (text: string) => void
  onInk?: boolean
  onSubmit?: () => void
  placeholder: string
  value: string
}) {
  const soft = onInk ? '#A7C4B8' : ink.muted
  return (
    <View
      className={cn(
        'h-12 flex-row items-center rounded-2xl pl-3.5',
        onInk ? 'border border-white/15 bg-white/10' : glass,
        className,
      )}
    >
      <Ionicons color={soft} name="search" size={18} />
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
        ref={inputRef}
        placeholderTextColorClassName={onInk ? 'accent-[#A7C4B8]' : 'accent-neutral-500 dark:accent-neutral-400'}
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
          <Ionicons color={soft} name="close-circle" size={18} />
        </Pressable>
      ) : null}
    </View>
  )
}

export function TokenAvatar({ image, size = 40, symbol }: { image: string | null; size?: number; symbol: string }) {
  const [failed, setFailed] = useState(false)
  const dark = useIsDark()
  if (image && !failed) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        onError={() => setFailed(true)}
        source={{ uri: image }}
        style={{
          backgroundColor: '#FFFFFF',
          borderColor: dark ? 'rgba(255,255,255,0.14)' : 'rgba(6,78,59,0.10)',
          borderRadius: size / 2,
          borderWidth: 1,
          height: size,
          width: size,
        }}
      />
    )
  }
  return (
    <View
      className="items-center justify-center border border-emerald-900/10 bg-emerald-500/15 dark:border-white/10"
      style={{ borderRadius: size / 2, height: size, width: size }}
    >
      <Text
        className="font-bold text-emerald-800 dark:text-emerald-200"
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
  return <Animated.View className={cn('rounded-xl bg-black/5 dark:bg-white/10', className)} style={pulse} />
}

// A round glass well holding an icon, lit with the brand green.
export function IconWell({ icon, size = 64 }: { icon: IconName; size?: number }) {
  const dark = useIsDark()
  return (
    <View
      className="items-center justify-center border border-emerald-600/15 dark:border-emerald-300/15"
      style={{
        backgroundImage: dark
          ? 'linear-gradient(160deg, rgba(52,211,153,0.22), rgba(16,185,129,0.05))'
          : 'linear-gradient(160deg, rgba(110,231,183,0.45), rgba(16,185,129,0.10))',
        borderRadius: size / 2,
        boxShadow: dark ? 'inset 0 1px 0 rgba(255,255,255,0.12)' : 'inset 0 1px 0 rgba(255,255,255,0.8)',
        height: size,
        width: size,
      }}
    >
      <Ionicons color={dark ? ink.brandBright : '#047857'} name={icon} size={Math.round(size * 0.45)} />
    </View>
  )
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
      <IconWell icon={icon} />
      <Text className="text-center text-lg font-bold text-neutral-900 dark:text-white">{title}</Text>
      <Text className="text-center font-sans text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
        {body}
      </Text>
      {action}
    </View>
  )
}

// The Aisle mark: an upward price tag that is also an "A"; the tag hole is the letter's counter.
// Same outline as assets/aisle-icon.svg. `tile` sets it on the rounded app-icon tile.
const MARK =
  'M45.98,15.05 Q50,7 54.02,15.05 L88.32,83.63 Q91,89 85,89 L71,89 Q67,89 64.98,85.55 L53.03,65.18 Q50,60 46.97,65.18 L35.02,85.55 Q33,89 29,89 L15,89 Q9,89 11.68,83.63 Z M59,41 A9,9 0 1 0 41,41 A9,9 0 1 0 59,41 Z'

export function LogoMark({ size = 40, tile = true }: { size?: number; tile?: boolean }) {
  return (
    <Svg
      accessibilityElementsHidden
      height={size}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 100 100"
      width={size}
    >
      <Defs>
        <LinearGradient id="tile" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor="#0B5D45" />
          <Stop offset="0.55" stopColor="#064E3B" />
          <Stop offset="1" stopColor="#022C22" />
        </LinearGradient>
        <LinearGradient id="glyph" x1="0" x2="0.35" y1="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#D1FAE5" />
          <Stop offset="1" stopColor={ink.mint} />
        </LinearGradient>
      </Defs>
      {tile ? (
        <>
          <Rect fill="url(#tile)" height={100} rx={22.5} width={100} />
          <Rect fill="none" height={99} rx={22} stroke="#FFFFFF" strokeOpacity={0.14} width={99} x={0.5} y={0.5} />
          <Path d={MARK} fill="url(#glyph)" fillRule="evenodd" transform="translate(17 17.66) scale(0.66)" />
        </>
      ) : (
        <Path d={MARK} fill="url(#glyph)" fillRule="evenodd" />
      )}
    </Svg>
  )
}

// Kept for screens that still draw a barcode strip: now a short brand-gradient accent instead.
export function BarcodeRule({ width }: { color?: string; height?: number; seed: string; width: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ backgroundImage: brandGradient, borderRadius: 2, height: 3, opacity: 0.7, width: Math.min(48, width) }}
    />
  )
}

// Closes a <Paper> given a square bottom (`rounded-b-none border-b-0`): a rounded glass foot with the same
// fill and edge, so the card ends cleanly. The torn-receipt props are still accepted and ignored.
export function ReceiptEdge({ width }: { color: string; stroke?: string; tooth?: number; width: number }) {
  return (
    <View
      accessibilityElementsHidden
      className={cn(glass, 'h-4 rounded-b-3xl border-t-0')}
      importantForAccessibility="no-hide-descendants"
      style={{ width }}
    />
  )
}
