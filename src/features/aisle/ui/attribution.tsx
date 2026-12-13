import Ionicons from '@expo/vector-icons/Ionicons'
import * as Linking from 'expo-linking'
import { Pressable, Text, View } from 'react-native'

import { ink, Money, Perforation } from '@/features/aisle/ui/kit'

const COINGECKO_URL = 'https://www.coingecko.com/en/api?utm_source=aisle&utm_medium=referral'

// CoinGecko asks for a clear text credit with a link wherever its data is shown. It closes every
// data screen like the footer of a receipt. `fetchedAt` is an ISO time; it prints as "Updated 14:32".
export function Attribution({ fetchedAt }: { fetchedAt?: string }) {
  const time = fetchedAt ? new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null
  return (
    <View className="gap-1 pt-2">
      <Perforation />
      <Pressable
        accessibilityHint="Opens coingecko.com"
        accessibilityLabel="Data provided by CoinGecko"
        accessibilityRole="link"
        className="min-h-11 flex-row items-center justify-center gap-1.5 active:opacity-60"
        onPress={() => void Linking.openURL(COINGECKO_URL)}
      >
        <Text className="text-xs text-neutral-600 dark:text-neutral-400">
          Data provided by <Text className="font-bold text-[#2F7D00] underline dark:text-[#8DC63F]">CoinGecko</Text>
        </Text>
        <Ionicons color={ink.muted} name="open-outline" size={12} />
      </Pressable>
      {time ? (
        <Money className="-mt-2 pb-1 text-center text-xs text-neutral-600 dark:text-neutral-400">Updated {time}</Money>
      ) : null}
    </View>
  )
}
