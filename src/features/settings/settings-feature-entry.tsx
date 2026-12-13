import Constants from 'expo-constants'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Card } from 'heroui-native/card'
import { Pressable, Text, View } from 'react-native'

import { CURRENCIES, useCurrency } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/features/shell/ui/shell-ui-theme-switcher'
import packageJson from '../../../package.json'

export function SettingsFeatureEntry() {
  const { tintColor } = useTheme()
  const [currency, setCurrency] = useCurrency()
  const appName = Constants.expoConfig?.name ?? 'Aisle'
  const appVersion = packageJson.version

  return (
    <ShellUiPage contentClassName="flex-1 justify-between gap-0">
      <View className="gap-6">
        <Card className="gap-3 p-5">
          <View className="flex-row items-center gap-2">
            <Ionicons color={tintColor} name="cash-outline" size={22} />
            <Card.Title className="flex-1 text-xl font-bold">Your currency</Card.Title>
          </View>
          <Card.Description className="leading-relaxed">
            Prices stay in US dollars. Aisle also shows what they come to in your own money, guessed from your phone’s
            time zone.
          </Card.Description>
          <View className="flex-row flex-wrap gap-2">
            {CURRENCIES.map((code) => (
              <Pressable
                accessibilityLabel={`Use ${code.toUpperCase()}`}
                accessibilityRole="button"
                accessibilityState={{ selected: currency === code }}
                className={
                  currency === code
                    ? 'min-h-11 justify-center rounded-full bg-[#12B76A] px-4'
                    : 'min-h-11 justify-center rounded-full border border-neutral-300 px-4 dark:border-neutral-700'
                }
                key={code}
                onPress={() => setCurrency(code)}
              >
                <Text
                  className={currency === code ? 'font-semibold text-white' : 'text-neutral-700 dark:text-neutral-200'}
                >
                  {code.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>
        <Link asChild href="/settings/cluster">
          <Pressable accessibilityRole="button">
            <Card className="gap-2 p-5">
              <View className="flex-row items-center gap-2">
                <Ionicons color={tintColor} name="server-outline" size={22} />
                <Card.Title className="flex-1 text-xl font-bold">Cluster</Card.Title>
                <Ionicons color={tintColor} name="chevron-forward" size={18} />
              </View>
              <Card.Description className="leading-relaxed">
                RPC and wallet authorization target. Tokenized stocks live on Mainnet.
              </Card.Description>
            </Card>
          </Pressable>
        </Link>
        <Link asChild href="/tools/wallet-actions">
          <Pressable accessibilityRole="button">
            <Card className="gap-2 p-5">
              <View className="flex-row items-center gap-2">
                <Ionicons color={tintColor} name="construct-outline" size={22} />
                <Card.Title className="flex-1 text-xl font-bold">Wallet test actions</Card.Title>
                <Ionicons color={tintColor} name="chevron-forward" size={18} />
              </View>
              <Card.Description className="leading-relaxed">
                Sign in, sign a message or send a memo to check your wallet connection.
              </Card.Description>
            </Card>
          </Pressable>
        </Link>
        <ShellUiThemeSwitcher />
      </View>
      <View>
        <Attribution />
        <Text className="w-full pb-3 text-center text-muted">{`${appName} v${appVersion}`}</Text>
      </View>
    </ShellUiPage>
  )
}
