import { Notice } from '@/features/stock/ui/pieces'
import type { ToolsActionStatus } from '@/features/tools/ui/tools-ui-action-card'

export function ToolsUiStatusAlert({ description, status, title }: ToolsActionStatus) {
  return (
    <Notice selectable title={title} tone={status === 'danger' ? 'down' : 'up'}>
      {description}
    </Notice>
  )
}
