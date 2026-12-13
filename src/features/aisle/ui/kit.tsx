// Aisle's UI kit. The look is a shop receipt: paper cards, dashed tear lines, itemised rows and
// monospaced money. Screens build from these pieces so the whole app reads as one thing.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import { cn } from 'heroui-native/utils'

import { formatPct } from '@/features/aisle/format'

export const ink = {
  brand: '#12B76A',
  brandDeep: '#0B1F14',
  down: '#EF4444',
  muted: '#8A938C',
  paper: '#F5F5F0',
  up: '#16A34A',
  warn: '#D97706',
} as const

export type Tone = 'brand' | 'down' | 'neutral' | 'up' | 'warn'

const toneText: Record<Tone, string> = {
  brand: 'text-[#0E9F5B] dark:text-[#34D399]',
  down: 'text-red-600 dark:text-red-400',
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
        'rounded-3xl border border-black/5 bg-[#F5F5F0] dark:border-white/10 dark:bg-[#10261A]',
        flush ? '' : 'gap-3 p-4',
        className,
      )}
    >
      {children}
    </View>
  )
}

// The dashed tear line of a receipt.
export function Perforation({ className }: { className?: string }) {
  return <View className={cn('border-b border-dashed border-black/20 dark:border-white/20', className)} />
}

// Small capital label above a value or a section.
export function Label({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <Text
      className={cn(
        'text-[11px] font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400',
        className,
      )}
    >
      {children}
    </Text>
  )
}

// Money and other figures: monospaced with fixed-width digits so columns line up.
export function Money({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <Text
      className={cn('font-mono text-neutral-900 dark:text-white', className)}
      style={{ fontVariant: ['tabular-nums'] }}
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
      <Text className={cn('text-xs font-semibold', toneText[tone])}>{children}</Text>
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
    variant === 'primary' ? 'text-white' : variant === 'secondary' ? 'text-neutral-900 dark:text-white' : toneText.brand
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: off }}
      className={cn(
        'min-h-13 flex-row items-center justify-center gap-2 rounded-2xl px-5 py-3.5 active:opacity-80',
        variant === 'primary' && 'bg-[#12B76A]',
        variant === 'secondary' && 'border border-black/15 dark:border-white/20',
        off && 'opacity-45',
        className,
      )}
      disabled={off}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : ink.brand} />
      ) : icon ? (
        <Ionicons color={variant === 'primary' ? '#FFFFFF' : ink.brand} name={icon} size={18} />
      ) : null}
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
                selected ? 'text-neutral-900 dark:text-white' : 'text-neutral-500 dark:text-neutral-400',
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

export function TokenAvatar({ image, size = 40, symbol }: { image: string | null; size?: number; symbol: string }) {
  if (image) {
    return (
      <Image
        accessibilityIgnoresInvertColors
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
      <Text className="font-bold text-neutral-700 dark:text-neutral-200">{symbol.slice(0, 2).toUpperCase()}</Text>
    </View>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <View className={cn('rounded-xl bg-black/10 dark:bg-white/10', className)} />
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
      <Ionicons color={ink.muted} name={icon} size={40} />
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
