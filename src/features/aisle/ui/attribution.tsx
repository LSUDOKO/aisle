import * as Linking from 'expo-linking'
import { Pressable, Text } from 'react-native'

// CoinGecko asks for attribution wherever its data is shown.
export function Attribution({ fetchedAt }: { fetchedAt?: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      className="items-center py-2"
      onPress={() => void Linking.openURL('https://www.coingecko.com/en/api?utm_source=aisle&utm_medium=referral')}
    >
      <Text className="text-xs text-neutral-500 dark:text-neutral-400">
        Data provided by <Text className="font-semibold text-[#4BCC00]">CoinGecko</Text>
        {fetchedAt ? ` · ${new Date(fetchedAt).toLocaleTimeString()}` : ''}
      </Text>
    </Pressable>
  )
}
