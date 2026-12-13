import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'

import { api, type Stock } from '@/features/aisle/api'
import { readJson, useStored, writeJson } from '@/features/aisle/storage'
import { alertText, dueAlerts, type PriceAlert } from './due-alerts'

export const ALERTS_KEY = 'alerts'
const TASK = 'aisle-price-alerts'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export function useAlerts() {
  return useStored<PriceAlert[]>(ALERTS_KEY, [])
}

export async function checkAlerts(stocks: Stock[]) {
  const alerts = readJson<PriceAlert[]>(ALERTS_KEY, [])
  const prices = Object.fromEntries(stocks.map((stock) => [stock.id, stock.price]))
  const due = dueAlerts(alerts, prices)
  if (due.length === 0) return 0

  const now = Date.now()
  writeJson(
    ALERTS_KEY,
    alerts.map((alert) => (due.some((item) => item.id === alert.id) ? { ...alert, firedAt: now } : alert)),
  )
  for (const alert of due) {
    await Notifications.scheduleNotificationAsync({
      content: { ...alertText(alert, prices[alert.stockId] as number), data: { url: `/market/${alert.stockId}` } },
      trigger: null,
    })
  }
  return due.length
}

// Runs while the app is closed. Android decides the exact timing (about every 15 minutes at best).
TaskManager.defineTask(TASK, async () => {
  try {
    if (readJson<PriceAlert[]>(ALERTS_KEY, []).some((alert) => !alert.firedAt)) {
      await checkAlerts(await api.stocks())
    }
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function enableAlerts() {
  const current = await Notifications.getPermissionsAsync()
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted
  if (!granted) return false
  await Notifications.setNotificationChannelAsync('default', {
    importance: AndroidImportance.HIGH,
    name: 'Price alerts',
  })
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 }).catch(() => undefined)
  return true
}

export function addAlert(alert: Omit<PriceAlert, 'createdAt' | 'id'>) {
  const now = Date.now()
  writeJson(ALERTS_KEY, [
    { ...alert, createdAt: now, id: `${alert.stockId}-${now}` },
    ...readJson<PriceAlert[]>(ALERTS_KEY, []),
  ])
}

export function removeAlert(id: string) {
  writeJson(
    ALERTS_KEY,
    readJson<PriceAlert[]>(ALERTS_KEY, []).filter((alert) => alert.id !== id),
  )
}
