import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Text, View } from 'react-native'

import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletFeatureConnected } from '@/features/wallet/wallet-feature-connected'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

export function WalletFeatureEntry() {
  const wallet = useMobileWallet()
  const { account, connect } = wallet

  return (
    <ShellUiPage>
      {account ? (
        <WalletFeatureConnected account={account} wallet={wallet} />
      ) : (
        <View className="gap-4 pt-6">
          <Ionicons color="#12B76A" name="basket-outline" size={44} />
          <Text className="text-2xl font-extrabold text-neutral-900 dark:text-white">Your basket is your wallet</Text>
          <Text className="text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
            Connect a Solana wallet to see the tokenized stocks you hold, what they are worth today in your own
            currency, and to buy more with one signature. Aisle never holds your keys or your funds.
          </Text>
          <WalletUiConnectButton connect={connect} size="lg">
            Connect Wallet
          </WalletUiConnectButton>
        </View>
      )}
    </ShellUiPage>
  )
}
