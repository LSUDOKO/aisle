import Ionicons from '@expo/vector-icons/Ionicons'
import type { Lamports } from '@solana/kit'
import { Account } from '@wallet-ui/react-native-kit'
import { cn } from 'heroui-native/utils'
import { Text, View } from 'react-native'

import { Cta, ink, Money, Paper, Skeleton } from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { copy, IconButton, Notice } from '@/features/stock/ui/pieces'
import { useGetBalance } from '@/features/wallet/data-access/use-get-balance'
import { formatError } from './util/format-error'

export const LAMPORTS_PER_SOL = 1_000_000_000n
function formatLamports(lamports: Lamports) {
  const fractional = lamports % LAMPORTS_PER_SOL
  const whole = lamports / LAMPORTS_PER_SOL

  if (fractional === 0n) {
    return `${whole.toLocaleString()} SOL`
  }

  const fractionalDisplay = fractional.toString().padStart(9, '0').replace(/0+$/, '')
  return `${whole.toLocaleString()}.${fractionalDisplay} SOL`
}

export function WalletFeatureBalance({ account }: { account: Account }) {
  const balance = useGetBalance(account.address)
  const { cluster } = useAppCluster()
  const value = balance.data?.value
  // A failed refetch keeps the last value, so say so rather than passing it off as current.
  const isStale = value !== undefined && balance.isError

  return (
    <Paper>
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-400/10">
          <Ionicons color={ink.brand} name="flash-outline" size={20} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className={cn('text-base font-bold', copy.strong)}>SOL balance</Text>
          <Text className={cn('text-sm', copy.soft)}>Pays network fees. On {cluster.label}.</Text>
        </View>
        <IconButton
          busy={balance.isFetching}
          icon="refresh-outline"
          label="Refresh SOL balance"
          onPress={() => void balance.refetch()}
        />
      </View>
      <View className="min-h-8 items-end justify-center">
        {value !== undefined ? (
          <Money className="text-2xl font-bold">{formatLamports(value)}</Money>
        ) : balance.isError ? (
          <Text className="text-base font-semibold text-neutral-700 dark:text-neutral-300">Unavailable</Text>
        ) : (
          <Skeleton className="h-7 w-40" />
        )}
      </View>
      {balance.isError ? (
        <Notice
          action={
            <Cta icon="refresh" loading={balance.isFetching} onPress={() => void balance.refetch()} variant="secondary">
              Try again
            </Cta>
          }
          title={isStale ? 'Last known balance. The refresh failed.' : 'Could not load the balance'}
          tone={isStale ? 'warn' : 'down'}
        >
          {formatError(balance.error)}
        </Notice>
      ) : null}
    </Paper>
  )
}
