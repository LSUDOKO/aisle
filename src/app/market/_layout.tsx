import { Stack } from 'expo-router/stack'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiHeaderTitle } from '@/features/shell/ui/shell-ui-page-header'

export default function MarketLayout() {
  const { foregroundColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Stack screenOptions={{ gestureEnabled: true, ...navigationHeaderOptions }}>
      <Stack.Screen
        name="index"
        options={{
          headerTitle: () => (
            <ShellUiHeaderTitle
              foregroundColor={foregroundColor}
              icon="storefront-outline"
              tintColor={tintColor}
              title="Tokenized stocks on Solana"
            />
          ),
          title: 'Market',
        }}
      />
      <Stack.Screen name="[id]" options={{ title: 'Stock' }} />
    </Stack>
  )
}
