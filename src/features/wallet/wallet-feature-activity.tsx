import Ionicons from '@expo/vector-icons/Ionicons'
import { getExplorerUrl, useMobileWallet } from '@wallet-ui/react-native-kit'
import type { Account } from '@wallet-ui/react-native-kit'
import * as Linking from 'expo-linking'
import { cn } from 'heroui-native/utils'
import { Fragment } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  Cta,
  EmptyState,
  Label,
  Money,
  Paper,
  Perforation,
  Skeleton,
  Tag,
  type IconName,
  type Tone,
} from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { copy, IconButton, Notice } from '@/features/stock/ui/pieces'
import { useGetTransactionSignatures } from '@/features/wallet/data-access/use-get-transaction-signatures'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'

type WalletActivityGroup = {
  dateKey: string
  title: string
  transactions: WalletActivityTransaction[]
}

type WalletActivityTransaction = NonNullable<ReturnType<typeof useGetTransactionSignatures>['data']>[number]

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
})

function formatDate(blockTime: WalletActivityTransaction['blockTime']) {
  if (blockTime === null) {
    return 'Unknown date'
  }

  return dateFormatter.format(new Date(Number(blockTime) * 1000))
}

function formatTime(blockTime: WalletActivityTransaction['blockTime']) {
  if (blockTime === null) {
    return 'Time unknown'
  }

  return timeFormatter.format(new Date(Number(blockTime) * 1000))
}

function getDateKey(blockTime: WalletActivityTransaction['blockTime']) {
  if (blockTime === null) {
    return 'unknown'
  }

  return new Date(Number(blockTime) * 1000).toISOString().slice(0, 10)
}

function groupTransactionsByDate(transactions: readonly WalletActivityTransaction[]) {
  return transactions.reduce<WalletActivityGroup[]>((groups, transaction) => {
    const dateKey = getDateKey(transaction.blockTime)
    const lastGroup = groups[groups.length - 1]

    if (lastGroup?.dateKey === dateKey) {
      lastGroup.transactions.push(transaction)
      return groups
    }

    groups.push({
      dateKey,
      title: formatDate(transaction.blockTime),
      transactions: [transaction],
    })
    return groups
  }, [])
}

function getTransactionStatus(transaction: WalletActivityTransaction): { icon: IconName; label: string; tone: Tone } {
  if (transaction.err) {
    return { icon: 'close-circle', label: 'Failed', tone: 'down' }
  }

  if (transaction.confirmationStatus === 'finalized') {
    return { icon: 'checkmark-circle', label: 'Success', tone: 'up' }
  }

  return transaction.confirmationStatus === 'confirmed'
    ? { icon: 'checkmark', label: 'Confirmed', tone: 'neutral' }
    : { icon: 'time-outline', label: 'Pending', tone: 'warn' }
}

export function WalletFeatureActivity() {
  const wallet = useMobileWallet()
  const { account, connect } = wallet

  return (
    <ShellUiPage centered={!account}>
      {account ? (
        <WalletFeatureActivityList account={account} />
      ) : (
        <EmptyState
          action={<WalletUiConnectButton connect={connect}>Connect wallet</WalletUiConnectButton>}
          body="Recent transactions show up here once a wallet is connected."
          icon="time-outline"
          title="No wallet connected"
        />
      )}
    </ShellUiPage>
  )
}

function WalletFeatureActivityList({ account }: { account: Account }) {
  const { cluster } = useAppCluster()
  const { mutedColor } = useTheme()
  const activity = useGetTransactionSignatures(account.address)
  const transactions = activity.data
  const groups = groupTransactionsByDate(transactions ?? [])
  // A failed refetch keeps the last list, so say so rather than passing it off as current.
  const isStale = transactions !== undefined && activity.isError

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2">
        <Text className={cn('flex-1 text-sm leading-5', copy.body)}>
          The latest 25 transactions from this wallet on {cluster.label}.
        </Text>
        <IconButton
          busy={activity.isFetching}
          icon="refresh-outline"
          label="Refresh activity"
          onPress={() => void activity.refetch()}
        />
      </View>

      {activity.isError ? (
        // Without this a failed read would fall through to the empty state and claim there is no
        // activity, which is indistinguishable from a genuinely empty history.
        <Notice
          action={
            <Cta
              icon="refresh"
              loading={activity.isFetching}
              onPress={() => void activity.refetch()}
              variant="secondary"
            >
              Try again
            </Cta>
          }
          title={isStale ? 'Last known activity. The refresh failed.' : 'Could not load activity'}
          tone={isStale ? 'warn' : 'down'}
        >
          {formatError(activity.error)}
        </Notice>
      ) : null}

      {transactions === undefined ? (
        activity.isError ? null : (
          <Paper>
            <View accessibilityLabel="Loading activity" accessible className="gap-3">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton className="h-12" key={row} />
              ))}
            </View>
          </Paper>
        )
      ) : groups.length ? (
        groups.map((group) => (
          <View className="gap-2" key={group.dateKey}>
            <Label className="px-1">{group.title}</Label>
            <Paper className="gap-1">
              {group.transactions.map((transaction, index) => {
                const explorerUrl = getExplorerUrl({
                  network: {
                    id: cluster.id,
                    url: cluster.url,
                  },
                  path: `/tx/${transaction.signature}`,
                  provider: 'solana',
                })
                const status = getTransactionStatus(transaction)

                return (
                  <Fragment key={transaction.signature}>
                    {index > 0 ? <Perforation /> : null}
                    <Pressable
                      accessibilityHint="Opens this transaction in Solana Explorer."
                      accessibilityLabel={`Transaction ${ellipsify(transaction.signature)}, ${status.label}, ${formatTime(transaction.blockTime)}`}
                      accessibilityRole="link"
                      className="min-h-14 flex-row items-center gap-3 py-1 active:opacity-60"
                      onPress={() => void Linking.openURL(explorerUrl)}
                    >
                      <View className="flex-1 gap-0.5">
                        <Money className="text-sm font-semibold">{ellipsify(transaction.signature)}</Money>
                        <Text className={cn('text-xs', copy.soft)}>
                          {formatTime(transaction.blockTime)}, slot {transaction.slot.toLocaleString()}
                        </Text>
                      </View>
                      {/* Tag pins itself to the top of a row, so a wrapper keeps it centred. */}
                      <View>
                        <Tag icon={status.icon} tone={status.tone}>
                          {status.label}
                        </Tag>
                      </View>
                      <Ionicons color={mutedColor} name="open-outline" size={16} />
                    </Pressable>
                  </Fragment>
                )
              })}
            </Paper>
          </View>
        ))
      ) : (
        <EmptyState
          body={`This wallet has no recent transactions on ${cluster.label}.`}
          icon="receipt-outline"
          title="No activity yet"
        />
      )}
    </View>
  )
}
