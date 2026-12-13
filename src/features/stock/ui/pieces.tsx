// Small receipt pieces shared by the stock, basket, settings and tools screens.
// They sit on top of the kit (src/features/aisle/ui/kit.tsx) and add nothing the kit already has.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { cn } from 'heroui-native/utils'
import type { PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { ink, Money, toneColor, type IconName, type Tone } from '@/features/aisle/ui/kit'
import { useTheme } from '@/features/shell/data-access/use-theme'

// Text colours that pass AA on both the page and the paper cards, in both themes.
export const copy = {
  body: 'text-neutral-700 dark:text-neutral-300',
  soft: 'text-neutral-600 dark:text-neutral-400',
  strong: 'text-neutral-900 dark:text-white',
}

export const inputClass =
  'min-h-12 rounded-xl border border-black/20 bg-white px-3 text-base text-neutral-900 dark:border-white/25 dark:bg-black/30 dark:text-white'
export const placeholderColor = '#737373'

export function CardTitle({ children, icon, right }: PropsWithChildren<{ icon: IconName; right?: ReactNode }>) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons color={ink.brand} name={icon} size={20} />
      <Text accessibilityRole="header" className={cn('flex-1 text-lg font-bold', copy.strong)}>
        {children}
      </Text>
      {right}
    </View>
  )
}

const noticeFill: Record<Tone, string> = {
  brand: 'bg-[#12B76A]/10',
  down: 'bg-red-500/10',
  neutral: 'bg-black/5 dark:bg-white/10',
  up: 'bg-green-600/10',
  warn: 'bg-amber-500/15',
}
const noticeTitle: Record<Tone, string> = {
  brand: 'text-green-800 dark:text-green-300',
  down: 'text-red-700 dark:text-red-300',
  neutral: copy.strong,
  up: 'text-green-800 dark:text-green-300',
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
      className={cn('gap-2 rounded-2xl p-3', noticeFill[tone])}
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

// One of a few figures to pick from: amounts, percentages, alert levels. Selected flips to solid ink.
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
  const onInk = isDark ? ink.brandDeep : '#FFFFFF'
  const offInk = isDark ? '#D4D4D4' : '#404040'
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        'min-h-11 items-center justify-center rounded-xl border px-3 py-1.5 active:opacity-70',
        selected
          ? 'border-[#0B1F14] bg-[#0B1F14] dark:border-white dark:bg-white'
          : 'border-black/20 dark:border-white/25',
        className,
      )}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
    >
      <View className="flex-row items-center gap-1">
        {icon ? <Ionicons color={selected ? onInk : offInk} name={icon} size={14} /> : null}
        <Money className={cn('text-sm font-semibold', selected && 'text-white dark:text-[#0B1F14]')}>{label}</Money>
      </View>
      {sub ? (
        <Money className={cn('text-xs', selected ? 'text-white dark:text-[#0B1F14]' : copy.soft)}>{sub}</Money>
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
  const { mutedColor } = useTheme()
  return (
    <Pressable
      accessibilityHint={body}
      accessibilityLabel={title}
      accessibilityRole="button"
      className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:opacity-70"
      onPress={onPress}
    >
      <Ionicons color={ink.brand} name={icon} size={22} />
      <View className="flex-1 gap-0.5">
        <Text className={cn('text-base font-bold', copy.strong)}>{title}</Text>
        {body ? <Text className={cn('text-sm leading-5', copy.soft)}>{body}</Text> : null}
      </View>
      <Ionicons color={mutedColor} name="chevron-forward" size={18} />
    </Pressable>
  )
}
