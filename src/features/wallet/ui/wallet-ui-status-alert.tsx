import { Notice } from '@/features/stock/ui/pieces'

type WalletUiStatusAlertProps = {
  description: string
  status: 'danger' | 'success'
  title: string
}

export function WalletUiStatusAlert({ description, status, title }: WalletUiStatusAlertProps) {
  return (
    <Notice selectable title={title} tone={status === 'danger' ? 'down' : 'up'}>
      {description}
    </Notice>
  )
}
