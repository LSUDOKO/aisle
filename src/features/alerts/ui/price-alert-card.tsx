import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { cn } from 'heroui-native/utils'
import { useEffect, useState } from 'react'
import { Text, TextInput, View } from 'react-native'

import type { StockDetail } from '@/features/aisle/api'
import { formatUsd, timeAgo } from '@/features/aisle/format'
import { Cta, ink, Label, Money, Paper, Perforation, Tag } from '@/features/aisle/ui/kit'
import { addAlert, checkAlerts, enableAlerts, removeAlert, useAlerts } from '@/features/alerts/alerts'
import { CardTitle, Choice, copy, IconButton, inputClass, Notice, placeholderColor } from '@/features/stock/ui/pieces'

export function PriceAlertCard({ stock }: { stock: StockDetail }) {
  const [alerts] = useAlerts()
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const mine = alerts.filter((alert) => alert.stockId === stock.id)
  const price = stock.price
  const ticker = stock.symbol.toUpperCase()
  const target = Number(text.replace(',', '.'))
  const valid = Number.isFinite(target) && target > 0 && price !== null
  const above = price !== null && target >= price

  // Check this stock's alerts on every price refresh (about every 30 s here), not only from the Market list.
  useEffect(() => {
    if (price !== null && mine.some((alert) => !alert.firedAt)) void checkAlerts([stock]).catch(() => undefined)
  }, [price, mine, stock])

  async function add() {
    if (!valid || price === null) return
    setSaving(true)
    try {
      if (!(await enableAlerts())) {
        setMessage('Notifications are off for Aisle. Turn them on in Android settings to get alerts.')
        return
      }
      addAlert({ kind: above ? 'above' : 'below', price: target, stockId: stock.id, symbol: stock.symbol })
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setText('')
      setMessage(null)
    } finally {
      setSaving(false)
    }
  }

  const help =
    price === null
      ? 'No live price right now, so an alert cannot be set.'
      : valid
        ? `Notifies you when ${ticker} ${above ? 'rises to' : 'falls to'} ${formatUsd(target, 2)}, ${Math.abs(((target - price) / price) * 100).toFixed(1)}% ${above ? 'above' : 'below'} the price now.`
        : text.trim()
          ? 'Enter a price above 0 to turn on Set alert.'
          : 'Pick a level or type a price to turn on Set alert.'

  return (
    <Paper>
      <CardTitle icon="notifications-outline">Price alert</CardTitle>
      {price !== null ? (
        // Two explicit rows: flex-wrap with % min-widths collapsed the second row under the input below.
        <View className="gap-2">
          {[
            [-10, -5],
            [5, 10],
          ].map((row) => (
            <View className="flex-row gap-2" key={row.join('/')}>
              {row.map((level) => {
                const value = (price * (1 + level / 100)).toFixed(2)
                const direction = level < 0 ? 'below' : 'above'
                return (
                  <Choice
                    accessibilityLabel={`Alert ${Math.abs(level)} percent ${direction} the price now, at ${value} dollars`}
                    className="flex-1"
                    icon={level < 0 ? 'trending-down' : 'trending-up'}
                    key={level}
                    label={`${Math.abs(level)}% ${direction}`}
                    onPress={() => {
                      setText(value)
                      setMessage(null)
                    }}
                    selected={text === value}
                    sub={`$${value}`}
                  />
                )
              })}
            </View>
          ))}
        </View>
      ) : null}

      <View className="gap-2">
        <Label>Alert price in US dollars</Label>
        <TextInput
          accessibilityLabel="Alert price in US dollars"
          className={inputClass}
          keyboardType="decimal-pad"
          onChangeText={(value) => {
            setText(value)
            setMessage(null)
          }}
          placeholder={price !== null ? `Now ${formatUsd(price, 2)}` : 'Price'}
          placeholderTextColor={placeholderColor}
          value={text}
        />
        <Text className={cn('min-h-10 text-sm leading-5', copy.body)}>{help}</Text>
        <Cta disabled={!valid} icon="notifications" loading={saving} onPress={() => void add()} variant="secondary">
          Set alert
        </Cta>
      </View>
      {message ? <Notice tone="warn">{message}</Notice> : null}

      {mine.length > 0 ? (
        <>
          <Perforation />
          <View>
            {mine.map((alert) => {
              const line = `${alert.kind === 'above' ? 'At or above' : 'At or below'} ${formatUsd(alert.price, 2)}`
              return (
                <View className="min-h-11 flex-row items-center gap-2" key={alert.id}>
                  <Ionicons
                    color={alert.firedAt ? ink.muted : ink.brand}
                    name={alert.kind === 'above' ? 'trending-up' : 'trending-down'}
                    size={18}
                  />
                  <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className={cn('text-sm', copy.body)}>
                      {alert.kind === 'above' ? 'At or above' : 'At or below'}{' '}
                      <Money className="text-sm font-semibold">{formatUsd(alert.price, 2)}</Money>
                    </Text>
                    <View>
                      <Tag
                        icon={alert.firedAt ? 'checkmark' : 'time-outline'}
                        tone={alert.firedAt ? 'neutral' : 'brand'}
                      >
                        {alert.firedAt ? `Sent ${timeAgo(alert.firedAt / 1000)}` : 'Waiting'}
                      </Tag>
                    </View>
                  </View>
                  <IconButton icon="close" label={`Remove alert: ${line}`} onPress={() => removeAlert(alert.id)} />
                </View>
              )
            })}
          </View>
        </>
      ) : null}

      <Text className={cn('text-xs leading-4', copy.soft)}>
        Checked every minute while Aisle is open and about every 15 minutes in the background.
      </Text>
    </Paper>
  )
}
