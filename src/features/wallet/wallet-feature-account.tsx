import Ionicons from '@expo/vector-icons/Ionicons'
import { Account } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import { useToast } from 'heroui-native/toast'
import { cn } from 'heroui-native/utils'
import { useEffect, useState } from 'react'
// Clipboard still ships in React Native core on Android. It is marked for removal, but adding the
// community clipboard package is a new native dependency, which this pass does not allow.
import { Clipboard, Pressable, Text, View } from 'react-native'

import { brandGradient, Cta, glass, ink, Label, Money, Paper, Perforation, Tag } from '@/features/aisle/ui/kit'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { copy } from '@/features/stock/ui/pieces'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'

const WALLET_DISCONNECT_TOAST_ID = 'wallet-disconnect-error'

export function WalletFeatureAccount({ account, disconnect }: { account: Account; disconnect: () => Promise<void> }) {
  const label = account.label ?? 'Mobile wallet'
  const { foregroundColor } = useTheme()
  const { toast } = useToast()
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const [copied, setCopied] = useState(false)
  const { data: skrDomain } = useGetPrimarySkrDomain(account.address)
  const { data: isSeekerVerified } = useHasSeekerGenesisToken(account.address)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  async function handleDisconnect() {
    if (isDisconnecting) {
      return
    }

    setIsDisconnecting(true)
    try {
      toast.hide(WALLET_DISCONNECT_TOAST_ID)
      await disconnect()
    } catch (error) {
      toast.show({
        description: formatError(error),
        id: WALLET_DISCONNECT_TOAST_ID,
        label: 'Could not disconnect wallet',
        placement: 'bottom',
        variant: 'danger',
      })
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <Paper>
      <View className="flex-row items-center gap-3">
        <View
          className="h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundImage: brandGradient, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)' }}
        >
          <Ionicons color={ink.brandDeep} name="wallet" size={22} />
        </View>
        <View className="flex-1 gap-1">
          <Text className={cn('text-lg font-bold', copy.strong)} numberOfLines={1}>
            {skrDomain ?? label}
          </Text>
          {skrDomain ? <Text className={cn('text-sm', copy.soft)}>{label}</Text> : null}
          {isSeekerVerified ? (
            <Tag icon="shield-checkmark" tone="brand">
              Seeker verified
            </Tag>
          ) : null}
        </View>
      </View>
      <Perforation />
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <Label>Address</Label>
          <Money className="text-sm font-medium">{ellipsify(account.address, 8)}</Money>
        </View>
        <Pressable
          accessibilityLabel={copied ? 'Address copied' : 'Copy wallet address'}
          accessibilityLiveRegion="polite"
          accessibilityRole="button"
          className={cn(
            'min-h-11 min-w-24 flex-row items-center justify-center gap-1.5 rounded-xl px-3 active:opacity-70',
            glass,
          )}
          onPress={() => {
            Clipboard.setString(account.address)
            void Haptics.selectionAsync()
            setCopied(true)
          }}
        >
          <Ionicons
            color={copied ? ink.brand : foregroundColor}
            name={copied ? 'checkmark' : 'copy-outline'}
            size={16}
          />
          <Text className={cn('text-sm font-semibold', copy.strong)}>{copied ? 'Copied' : 'Copy'}</Text>
        </Pressable>
      </View>
      <Cta icon="power" loading={isDisconnecting} onPress={() => void handleDisconnect()} variant="secondary">
        Disconnect
      </Cta>
    </Paper>
  )
}
