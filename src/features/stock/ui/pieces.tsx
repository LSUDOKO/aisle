// Small pieces shared by the stock, basket, settings and tools screens.
// They sit on top of the kit (src/features/aisle/ui/kit.tsx) and add nothing the kit already has.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { cn } from 'heroui-native/utils'
import type { PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { brandGradient, ink, Money, toneColor, useIsDark, type IconName, type Tone } from '@/features/aisle/ui/kit'
import { useTheme } from '@/features/shell/data-access/use-theme'

// Text colours that pass AA on both the page and the glass cards, in both themes. `body` and `soft` also
// set the Manrope body face, so never combine them with a weight class (both set the family); `strong`
// is for headings and leaves the family to the weight class next to it.
export const copy = {
  body: 'font-sans text-neutral-700 dark:text-neutral-300',
  soft: 'font-sans text-neutral-600 dark:text-neutral-400',
  strong: 'text-neutral-900 dark:text-white',
}

export const inputClass =
  'min-h-12 rounded-2xl border border-black/10 bg-white/90 px-4 font-sans text-base text-neutral-900 dark:border-white/15 dark:bg-black/25 dark:text-white'
export const placeholderColor = '#6B8078'

// A card heading: the icon in a small lit well, then the title in Sora.
export function CardTitle({ children, icon, right }: PropsWithChildren<{ icon: IconName; right?: ReactNode }>) {
  const dark = useIsDark()
  return (
    <View className="flex-row items-center gap-2.5">
      <View
        className="h-8 w-8 items-center justify-center rounded-[10px] border border-emerald-600/15 dark:border-emerald-300/15"
        style={{
          backgroundImage: dark
            ? 'linear-gradient(160deg, rgba(52,211,153,0.22), rgba(16,185,129,0.05))'
            : 'linear-gradient(160deg, rgba(110,231,183,0.5), rgba(16,185,129,0.10))',
        }}
      >
        <Ionicons color={dark ? ink.brandBright : '#047857'} name={icon} size={17} />
      </View>
      <Text accessibilityRole="header" className={cn('flex-1 text-lg font-bold tracking-tight', copy.strong)}>
        {children}
      </Text>
      {right}
    </View>
  )
}

const noticeFill: Record<Tone, string> = {
  brand: 'border-emerald-500/20 bg-emerald-500/10',
  down: 'border-rose-500/20 bg-rose-500/10',
  neutral: 'border-black/5 bg-black/5 dark:border-white/10 dark:bg-white/5',
  up: 'border-emerald-500/20 bg-emerald-500/10',
  warn: 'border-amber-500/25 bg-amber-500/10',
}
const noticeTitle: Record<Tone, string> = {
  brand: 'text-emerald-800 dark:text-emerald-300',
  down: 'text-rose-700 dark:text-rose-300',
  neutral: copy.strong,
  up: 'text-emerald-800 dark:text-emerald-300',
  warn: 'text-amber-800 dark:text-amber-300',
}
const noticeIcon: Record<Tone, IconName> = {
  brand: 'information-circle',
  down: 'close-circle',
  neutral: 'information-circle',
  up: 'checkmark-circle',
  warn: 'alert-circle',
}

// An inline message: what happened and what to do about it. The icon and title carry the tone, not colour alone.
export function Notice({
  action,
  children,
  icon,
  selectable,
  title,
  tone = 'neutral',
}: PropsWithChildren<{ action?: ReactNode; icon?: IconName; selectable?: boolean; title?: string; tone?: Tone }>) {
  return (
    <View
      accessibilityLiveRegion={tone === 'neutral' ? 'none' : 'polite'}
      className={cn('gap-2 rounded-2xl border p-3.5', noticeFill[tone])}
    >
      <View className="flex-row gap-2">
        <Ionicons color={toneColor(tone)} name={icon ?? noticeIcon[tone]} size={18} style={{ marginTop: 1 }} />
        <View className="flex-1 gap-0.5">
          {title ? <Text className={cn('text-sm font-bold', noticeTitle[tone])}>{title}</Text> : null}
          {children ? (
            <Text className={cn('text-sm leading-5', copy.body)} selectable={selectable}>
              {children}
            </Text>
          ) : null}
        </View>
      </View>
      {action}
    </View>
  )
}

// A 44dp icon-only button. The label is required because there is no visible text.
export function IconButton({
  busy,
  disabled,
  icon,
  label,
  onPress,
}: {
  busy?: boolean
  disabled?: boolean
  icon: IconName
  label: string
  onPress: () => void
}) {
  const { mutedColor } = useTheme()
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      className="h-11 w-11 items-center justify-center rounded-full active:bg-black/10 dark:active:bg-white/15"
      disabled={disabled || busy}
      onPress={onPress}
    >
      {busy ? (
        <ActivityIndicator color={mutedColor} size="small" />
      ) : (
        <Ionicons color={mutedColor} name={icon} size={20} />
      )}
    </Pressable>
  )
}

// One of a few figures to pick from: amounts, percentages, alert levels. Selected lights up in the brand gradient.
// The kit's Chip is the pill for text filters; this one is a 44dp block for mono figures with a second line.
export function Choice({
  accessibilityLabel,
  className,
  icon,
  label,
  onPress,
  selected,
  sub,
}: {
  accessibilityLabel: string
  className?: string
  icon?: IconName
  label: string
  onPress: () => void
  selected: boolean
  sub?: string
}) {
  const { isDark } = useTheme()
  const offInk = isDark ? '#D3DDD8' : '#3A4A43'
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        'min-h-11 items-center justify-center rounded-2xl border px-3 py-1.5 active:opacity-70',
        selected ? 'border-transparent' : 'border-black/10 bg-white/80 dark:border-white/10 dark:bg-white/5',
        className,
      )}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      style={
        selected ? { backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' } : undefined
      }
    >
      <View className="flex-row items-center gap-1">
        {icon ? <Ionicons color={selected ? ink.brandDeep : offInk} name={icon} size={14} /> : null}
        <Money className={cn('text-sm font-semibold', selected && 'text-[#022C22] dark:text-[#022C22]')}>{label}</Money>
      </View>
      {sub ? (
        <Money className={cn('text-xs', selected ? 'text-[#022C22] dark:text-[#022C22]' : copy.soft)}>{sub}</Money>
      ) : null}
    </Pressable>
  )
}

// A full-width row that goes somewhere: icon, title, one line of help, chevron.
export function RowLink({
  body,
  icon,
  onPress,
  title,
}: {
  body?: string
  icon: IconName
  onPress: () => void
  title: string
}) {
  const { isDark, mutedColor } = useTheme()
  return (
    <Pressable
      accessibilityHint={body}
      accessibilityLabel={title}
      accessibilityRole="button"
      className="min-h-16 flex-row items-center gap-3 px-4 py-3 active:opacity-70"
      onPress={onPress}
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-400/10">
        <Ionicons color={isDark ? ink.brandBright : '#047857'} name={icon} size={20} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className={cn('text-base font-bold', copy.strong)}>{title}</Text>
        {body ? <Text className={cn('text-sm leading-5', copy.soft)}>{body}</Text> : null}
      </View>
      <Ionicons color={mutedColor} name="chevron-forward" size={18} />
    </Pressable>
  )
}
