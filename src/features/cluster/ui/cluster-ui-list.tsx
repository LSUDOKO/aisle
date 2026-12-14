import type { SolanaClusterId } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import { cn } from 'heroui-native/utils'
import { Pressable, Text, View } from 'react-native'

import { Tag } from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { copy } from '@/features/stock/ui/pieces'

// The clusters as receipt rows. Tapping one selects it for editing and, if it has an RPC URL, makes it active.
export function ClusterUiList({
  onSelectCluster,
  selectedClusterId,
}: {
  onSelectCluster?: (clusterId: SolanaClusterId) => void
  selectedClusterId?: SolanaClusterId
}) {
  const { cluster: activeCluster, clusters, setCluster } = useAppCluster()
  const selectedId = selectedClusterId ?? activeCluster.id

  return (
    <View className="gap-2">
      {clusters.map((cluster) => {
        const isActive = activeCluster.id === cluster.id
        const isSelected = selectedId === cluster.id

        return (
          <Pressable
            accessibilityHint={
              cluster.isEnabled ? 'Makes this the active cluster.' : 'Selects it so you can add an RPC URL below.'
            }
            accessibilityLabel={`${cluster.label}, ${isActive ? 'active' : cluster.isEnabled ? 'ready' : 'no RPC URL'}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            className={cn(
              'min-h-14 flex-row items-center gap-3 rounded-2xl border px-4 py-3 active:opacity-70',
              isSelected
                ? 'border-[#10B981] bg-[#10B981]/10'
                : 'border-black/10 bg-white/60 dark:border-white/10 dark:bg-white/5',
            )}
            key={cluster.id}
            onPress={() => {
              void Haptics.selectionAsync()
              onSelectCluster?.(cluster.id)

              if (cluster.isEnabled) {
                setCluster(cluster.id)
              }
            }}
          >
            <View className="flex-1 gap-0.5">
              <Text className={cn('text-base font-bold', copy.strong)}>{cluster.label}</Text>
              <Text className={cn('text-xs', copy.soft)} numberOfLines={1}>
                {cluster.url || 'No RPC URL set. Add one below to use it.'}
              </Text>
            </View>
            <View>
              {isActive ? (
                <Tag icon="checkmark-circle" tone="brand">
                  Active
                </Tag>
              ) : cluster.isEnabled ? (
                <Tag>Ready</Tag>
              ) : (
                <Tag icon="alert-circle" tone="warn">
                  No URL
                </Tag>
              )}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
