import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { cn } from 'heroui-native/utils'
import { Text, View } from 'react-native'

import { useCurrency } from '@/features/aisle/storage'
import { IconWell, ink, Paper, Perforation, useIsDark, type IconName } from '@/features/aisle/ui/kit'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { copy } from '@/features/stock/ui/pieces'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { WalletFeatureConnected } from '@/features/wallet/wallet-feature-connected'

export function WalletFeatureEntry() {
  const wallet = useMobileWallet()
  const { account, connect } = wallet
  const [currency] = useCurrency()

  return (
    <ShellUiPage>
      {account ? (
        <WalletFeatureConnected account={account} wallet={wallet} />
      ) : (
        <View className="gap-5 pt-4">
          <View className="gap-3">
            <IconWell icon="wallet-outline" size={56} />
            <Text accessibilityRole="header" className={cn('text-3xl font-extrabold tracking-tight', copy.strong)}>
              Your basket is your wallet
            </Text>
            <Text className={cn('text-base leading-relaxed', copy.body)}>
              Connect a Solana wallet to see what you own. Aisle never holds your keys or your funds.
            </Text>
          </View>
          <Paper>
            <Benefit
              body="Every tokenized stock in the wallet, priced live with CoinGecko data."
              icon="basket-outline"
              title="See what you hold"
            />
            <Perforation />
            <Benefit
              body={
                currency === 'usd'
                  ? 'The value of your basket in US dollars. Pick another currency in Settings.'
                  : `The value of your basket in US dollars and in ${currency.toUpperCase()}.`
              }
              icon="cash-outline"
              title="Know what it is worth"
            />
            <Perforation />
            <Benefit
              body="Each swap is signed in your own wallet and settles on Solana."
              icon="swap-horizontal-outline"
              title="Buy and sell with one signature"
            />
          </Paper>
          <WalletUiConnectButton connect={connect}>Connect wallet</WalletUiConnectButton>
          <Text className={cn('text-center text-xs leading-4', copy.soft)}>
            Works with Seed Vault on Seeker and any wallet that supports Mobile Wallet Adapter.
          </Text>
        </View>
      )}
    </ShellUiPage>
  )
}

function Benefit({ body, icon, title }: { body: string; icon: IconName; title: string }) {
  const dark = useIsDark()
  return (
    <View className="flex-row gap-3">
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-400/10">
        <Ionicons color={dark ? ink.brandBright : '#047857'} name={icon} size={20} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className={cn('text-base font-bold', copy.strong)}>{title}</Text>
        <Text className={cn('text-sm leading-5', copy.body)}>{body}</Text>
      </View>
    </View>
  )
}
