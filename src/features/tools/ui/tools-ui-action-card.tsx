import { cn } from 'heroui-native/utils'
import { type ReactNode, useState } from 'react'
import { Text, TextInput, View } from 'react-native'

import { Cta, Label, Paper } from '@/features/aisle/ui/kit'
import { copy, inputClass, placeholderColor } from '@/features/stock/ui/pieces'
import { ToolsUiStatusAlert } from '@/features/tools/ui/tools-ui-status-alert'
import { formatError } from '@/features/wallet/util/format-error'

export type ToolsActionStatus = {
  description: string
  status: 'danger' | 'success'
  title: string
}

export function ToolsUiActionCard({
  actionLabel,
  defaultText,
  description,
  isLoading,
  onSubmit,
  renderExtra,
  title,
}: {
  actionLabel: string
  defaultText: string
  description: string
  isLoading: boolean
  onSubmit(text: string): Promise<ToolsActionStatus>
  renderExtra?: (text: string) => ReactNode
  title: string
}) {
  const [status, setStatus] = useState<ToolsActionStatus | null>(null)
  const [text, setText] = useState(defaultText)
  const empty = !text.trim()

  async function submit() {
    const value = text.trim()
    if (!value || isLoading) {
      return
    }

    try {
      setStatus(null)
      setStatus(await onSubmit(value))
    } catch (error) {
      setStatus({
        description: formatError(error),
        status: 'danger',
        title: `${title} failed`,
      })
    }
  }

  return (
    <Paper>
      <View className="gap-1">
        <Text accessibilityRole="header" className={cn('text-lg font-bold', copy.strong)}>
          {title}
        </Text>
        <Text className={cn('text-sm leading-relaxed', copy.body)}>{description}</Text>
      </View>
      {renderExtra?.(text)}
      <View className="gap-2">
        <Label>Text to sign</Label>
        <TextInput
          accessibilityLabel={`Text for ${title}`}
          autoCapitalize="none"
          className={inputClass}
          editable={!isLoading}
          onChangeText={setText}
          placeholder="Type some text"
          placeholderTextColor={placeholderColor}
          value={text}
        />
        {empty ? <Text className={cn('text-sm', copy.soft)}>Type some text to turn on the button.</Text> : null}
      </View>
      {status ? <ToolsUiStatusAlert {...status} /> : null}
      <Cta disabled={empty} loading={isLoading} onPress={() => void submit()} variant="secondary">
        {isLoading ? 'Waiting for wallet' : actionLabel}
      </Cta>
    </Paper>
  )
}
