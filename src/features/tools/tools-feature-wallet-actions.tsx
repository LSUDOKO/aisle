import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { EmptyState } from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ToolsFeatureSignAndSendTransaction } from '@/features/tools/tools-feature-sign-and-send-transaction'
import { ToolsFeatureSignIn } from '@/features/tools/tools-feature-sign-in'
import { ToolsFeatureSignMessage } from '@/features/tools/tools-feature-sign-message'
import { ToolsFeatureSignTransaction } from '@/features/tools/tools-feature-sign-transaction'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

export function ToolsFeatureWalletActions() {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const { account, connect } = wallet

  return (
    <ShellUiPage centered={!account} contentClassName="gap-4">
      {account ? (
        <>
          <ToolsFeatureSignAndSendTransaction
            account={account}
            client={client}
            getTransactionSigner={wallet.getTransactionSigner}
          />
          <ToolsFeatureSignIn account={account} cluster={cluster.id} signIn={wallet.signIn} />
          <ToolsFeatureSignMessage signMessages={wallet.signMessages} />
          <ToolsFeatureSignTransaction account={account} client={client} signTransactions={wallet.signTransactions} />
        </>
      ) : (
        <EmptyState
          action={<WalletUiConnectButton connect={connect}>Connect wallet</WalletUiConnectButton>}
          body="These actions ask your wallet to sign in, sign a message or send a memo. Connect one to try them."
          icon="construct-outline"
          title="No wallet connected"
        />
      )}
    </ShellUiPage>
  )
}
