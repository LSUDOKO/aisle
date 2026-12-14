import Ionicons from '@expo/vector-icons/Ionicons'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { cn } from 'heroui-native/utils'
import { Text, View } from 'react-native'

import { CURRENCIES, ONBOARDED_KEY, useCurrency, writeJson } from '@/features/aisle/storage'
import { Attribution } from '@/features/aisle/ui/attribution'
import { Chip, ink, LineItem, LogoMark, Paper, Perforation } from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/features/shell/ui/shell-ui-theme-switcher'
import { CardTitle, copy, RowLink } from '@/features/stock/ui/pieces'
import packageJson from '../../../package.json'

const DISCLAIMER = [
  'Tokenized stocks are not offered to US persons.',
  'A token tracks the price of a stock. It is not a share held in your name.',
  'Nothing in Aisle is financial advice.',
]

export function SettingsFeatureEntry() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const [currency, setCurrency] = useCurrency()
  const appName = Constants.expoConfig?.name ?? 'Aisle'

  return (
    <ShellUiPage contentClassName="gap-4" contentContainerClassName="pb-8">
      <Paper>
        <CardTitle icon="cash-outline">Your currency</CardTitle>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>
          Prices stay in US dollars. Aisle also shows what they come to in your own money, first guessed from your
          phone’s time zone.
        </Text>
        <View className="flex-row flex-wrap gap-x-2 gap-y-3">
          {CURRENCIES.map((code) => (
            <Chip
              accessibilityLabel={`Show prices in ${code.toUpperCase()}`}
              icon={currency === code ? 'checkmark' : undefined}
              key={code}
              onPress={() => setCurrency(code)}
              selected={currency === code}
            >
              {code.toUpperCase()}
            </Chip>
          ))}
        </View>
      </Paper>

      <Paper>
        <CardTitle icon="contrast-outline">Appearance</CardTitle>
        <ShellUiThemeSwitcher />
      </Paper>

      <Paper flush>
        <RowLink
          body={`Now on ${cluster.label}. Tokenized stocks trade on Mainnet.`}
          icon="server-outline"
          onPress={() => router.push('/settings/cluster')}
          title="Cluster"
        />
        <Perforation className="ml-[68px] mr-4" />
        <RowLink
          body="Sign in, sign a message or send a memo to check your wallet connection."
          icon="construct-outline"
          onPress={() => router.push('/tools/wallet-actions')}
          title="Wallet test actions"
        />
        <Perforation className="ml-[68px] mr-4" />
        <RowLink
          body="See the three-page introduction to Aisle again."
          icon="sparkles-outline"
          onPress={() => writeJson(ONBOARDED_KEY, false)}
          title="Show welcome again"
        />
      </Paper>

      <Paper>
        <View className="flex-row items-center gap-3">
          <LogoMark size={44} />
          <View className="flex-1">
            <Text accessibilityRole="header" className={cn('text-lg font-bold tracking-tight', copy.strong)}>
              About {appName}
            </Text>
            <Text className={cn('text-xs', copy.soft)}>Scan what you buy. Own who makes it.</Text>
          </View>
        </View>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>
          Scan what you buy, own who makes it. Aisle finds the listed company behind a product and shows its tokenized
          stock on Solana, with prices and pool data from CoinGecko.
        </Text>
        <Perforation />
        <View className="gap-2">
          {DISCLAIMER.map((line) => (
            <View className="flex-row gap-2" key={line}>
              <Ionicons color={ink.warn} name="alert-circle-outline" size={16} style={{ marginTop: 2 }} />
              <Text className={cn('flex-1 text-sm leading-5', copy.body)}>{line}</Text>
            </View>
          ))}
        </View>
        <Perforation />
        <LineItem label="Version" value={packageJson.version} />
        <Attribution />
      </Paper>
    </ShellUiPage>
  )
}
