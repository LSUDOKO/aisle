import Ionicons from '@expo/vector-icons/Ionicons'
import * as Linking from 'expo-linking'
import { cn } from 'heroui-native/utils'
import { Pressable, Text, View } from 'react-native'

import { glass, ink, Money } from '@/features/aisle/ui/kit'

const COINGECKO_URL = 'https://www.coingecko.com/en/api?utm_source=aisle&utm_medium=referral'

// CoinGecko asks for a clear text credit with a link wherever its data is shown. It closes every data
// screen as a small glass pill. `fetchedAt` is an ISO time; it prints as "Updated 14:32".
export function Attribution({ fetchedAt }: { fetchedAt?: string }) {
  const time = fetchedAt ? new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null
  return (
    <View className="items-center gap-1.5 pt-4">
      <Pressable
        accessibilityHint="Opens coingecko.com"
        accessibilityLabel="Data provided by CoinGecko"
        accessibilityRole="link"
        className={cn('min-h-11 flex-row items-center justify-center gap-2 rounded-full px-4 active:opacity-60', glass)}
        onPress={() => void Linking.openURL(COINGECKO_URL)}
      >
        <View className="h-1.5 w-1.5 rounded-full bg-[#8DC63F]" />
        <Text className="font-sans text-xs text-neutral-600 dark:text-neutral-400">
          Data provided by <Text className="font-bold text-[#2F7D00] dark:text-[#8DC63F]">CoinGecko</Text>
        </Text>
        <Ionicons color={ink.muted} name="open-outline" size={12} />
      </Pressable>
      {time ? (
        <Money className="text-center text-[11px] text-neutral-600 dark:text-neutral-400">Updated {time}</Money>
      ) : null}
    </View>
  )
}
