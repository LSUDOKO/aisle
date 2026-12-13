import type { SolanaClusterId } from '@wallet-ui/react-native-kit'
import { cn } from 'heroui-native/utils'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'

import { Cta, Label, Paper } from '@/features/aisle/ui/kit'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ClusterUiList } from '@/features/cluster/ui/cluster-ui-list'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { CardTitle, copy, inputClass, Notice, placeholderColor } from '@/features/stock/ui/pieces'

type Status = { ok: boolean; text: string }

export function SettingsFeatureCluster() {
  const { cluster, clusters, resetClusters, updateClusterUrl } = useAppCluster()
  const [selectedClusterId, setSelectedClusterId] = useState<SolanaClusterId>(cluster.id)
  const selectedCluster = clusters.find((item) => item.id === selectedClusterId) ?? clusters[0]
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status | null>(null)
  const url = selectedCluster ? (draftUrls[selectedCluster.id] ?? selectedCluster.url) : ''

  return (
    <ShellUiPage contentClassName="gap-4">
      <Paper>
        <CardTitle icon="server-outline">Cluster</CardTitle>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>
          The Solana network your wallet and balances use. Tokenized stocks trade on Mainnet.
        </Text>
        <ClusterUiList
          onSelectCluster={(clusterId) => {
            setSelectedClusterId(clusterId)
            setStatus(null)
          }}
          selectedClusterId={selectedClusterId}
        />
      </Paper>
      {selectedCluster ? (
        <Paper>
          <CardTitle icon="link-outline">{selectedCluster.label} RPC URL</CardTitle>
          <View className="gap-2">
            <Label>RPC URL</Label>
            <TextInput
              accessibilityLabel={`RPC URL for ${selectedCluster.label}`}
              autoCapitalize="none"
              autoCorrect={false}
              className={inputClass}
              keyboardType="url"
              onChangeText={(value) => {
                setDraftUrls((current) => ({
                  ...current,
                  [selectedCluster.id]: value,
                }))
              }}
              placeholder="https://"
              placeholderTextColor={placeholderColor}
              value={url}
            />
            <Text className={cn('text-sm leading-5', copy.soft)}>
              Leave it empty to keep this cluster listed but switched off.
            </Text>
          </View>
          {status ? <Notice tone={status.ok ? 'up' : 'down'}>{status.text}</Notice> : null}
          <Cta
            icon="save-outline"
            onPress={() => {
              try {
                updateClusterUrl(selectedCluster.id, url)
                setDraftUrls((current) => {
                  const next = { ...current }
                  delete next[selectedCluster.id]
                  return next
                })
                setStatus({ ok: true, text: `${selectedCluster.label} URL updated.` })
              } catch (error) {
                setStatus({
                  ok: false,
                  text: error instanceof Error ? error.message : 'Could not update the cluster URL.',
                })
              }
            }}
            variant="secondary"
          >
            Update URL
          </Cta>
          <Cta
            onPress={() => {
              resetClusters()
              setDraftUrls({})
              setStatus({ ok: true, text: 'All clusters are back to their default URLs.' })
            }}
            variant="ghost"
          >
            Reset all to default
          </Cta>
        </Paper>
      ) : null}
    </ShellUiPage>
  )
}
