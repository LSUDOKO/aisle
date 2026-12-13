import type { Account, useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { View } from 'react-native'

import { Paper } from '@/features/aisle/ui/kit'
import { BasketFeatureHoldings } from '@/features/basket/basket-feature-holdings'
import { RowLink } from '@/features/stock/ui/pieces'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletFeatureBalance } from '@/features/wallet/wallet-feature-balance'

export function WalletFeatureConnected({
  account,
  wallet,
}: {
  account: Account
  wallet: ReturnType<typeof useMobileWallet>
}) {
  const router = useRouter()

  return (
    <View className="gap-4">
      <WalletFeatureAccount account={account} disconnect={wallet.disconnect} />
      <BasketFeatureHoldings account={account} />
      <WalletFeatureBalance account={account} />
      <Paper flush>
        <RowLink
          body="Recent transactions from this wallet."
          icon="time-outline"
          onPress={() => router.push('/basket/activity')}
          title="Activity"
        />
      </Paper>
    </View>
  )
}
