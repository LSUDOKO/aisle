import { useRouter } from 'expo-router'

import { Paper } from '@/features/aisle/ui/kit'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { RowLink } from '@/features/stock/ui/pieces'

export function ToolsFeatureEntry() {
  const router = useRouter()

  return (
    <ShellUiPage>
      <Paper flush>
        <RowLink
          body="Sign in, sign a message or send a memo to check your wallet connection."
          icon="wallet-outline"
          onPress={() => router.push('/tools/wallet-actions')}
          title="Wallet test actions"
        />
      </Paper>
    </ShellUiPage>
  )
}
