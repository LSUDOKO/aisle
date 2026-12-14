import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps, ReactNode } from 'react'
import { Text, View } from 'react-native'

import { useIsDark } from '@/features/aisle/ui/kit'
import { fontFamily } from '@/features/shell/data-access/fonts'

export function ShellUiPageHeader({
  description = null,
  icon = null,
  title,
}: {
  description?: ReactNode | string
  icon?: ReactNode
  title: string
}) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-3">
        {icon}
        <Text className="flex-1 text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">{title}</Text>
      </View>
      {typeof description === 'string' ? (
        <Text className="font-sans text-base leading-6 text-neutral-600 dark:text-neutral-300">{description}</Text>
      ) : (
        description
      )}
    </View>
  )
}

// Navigation header title: the section icon in a small lit glass well, then the title in Sora.
export function ShellUiHeaderTitle({
  foregroundColor,
  icon,
  tintColor,
  title,
}: {
  foregroundColor: string
  icon: ComponentProps<typeof Ionicons>['name']
  tintColor: string
  title: string
}) {
  const dark = useIsDark()
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
      <View
        style={{
          alignItems: 'center',
          backgroundImage: dark
            ? 'linear-gradient(160deg, rgba(52,211,153,0.24), rgba(16,185,129,0.06))'
            : 'linear-gradient(160deg, rgba(110,231,183,0.55), rgba(16,185,129,0.12))',
          borderColor: dark ? 'rgba(110,231,183,0.18)' : 'rgba(5,150,105,0.16)',
          borderRadius: 12,
          borderWidth: 1,
          height: 34,
          justifyContent: 'center',
          width: 34,
        }}
      >
        <Ionicons color={dark ? tintColor : '#047857'} name={icon} size={18} />
      </View>
      <Text style={{ color: foregroundColor, fontFamily: fontFamily.display, fontSize: 21, letterSpacing: -0.4 }}>
        {title}
      </Text>
    </View>
  )
}
