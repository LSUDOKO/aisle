import { createMMKV } from 'react-native-mmkv'
import { useSyncExternalStore } from 'react'

const storage = createMMKV({ id: 'aisle-data' })
const listeners = new Map<string, Set<() => void>>()
const snapshots = new Map<string, { raw: string | undefined; value: unknown }>()

export function readJson<T>(key: string, fallback: T): T {
  const raw = storage.getString(key)
  const cached = snapshots.get(key)
  if (cached && cached.raw === raw) return cached.value as T
  let value = fallback
  if (raw) {
    try {
      value = JSON.parse(raw) as T
    } catch {
      value = fallback
    }
  }
  snapshots.set(key, { raw, value })
  return value
}

export function writeJson<T>(key: string, value: T) {
  storage.set(key, JSON.stringify(value))
  listeners.get(key)?.forEach((listener) => listener())
}

// Small persisted state hook: one MMKV key, shared by every screen that reads it.
export function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    (listener) => {
      const set = listeners.get(key) ?? new Set()
      listeners.set(key, set)
      set.add(listener)
      return () => set.delete(listener)
    },
    () => readJson(key, fallback),
  )
  return [value, (next: T) => writeJson(key, next)] as const
}

export interface ShelfItem {
  at: number
  barcode: string | null
  company: string
  product: string | null
  stockId: string
}

export const SHELF_KEY = 'shelf'
export const CURRENCY_KEY = 'currency'
// True once the welcome flow has been finished or skipped. Settings can set it back to replay it.
export const ONBOARDED_KEY = 'onboarded'

export function addToShelf(item: ShelfItem) {
  const shelf = readJson<ShelfItem[]>(SHELF_KEY, [])
  const rest = shelf.filter((entry) => !(entry.stockId === item.stockId && entry.product === item.product))
  writeJson(SHELF_KEY, [item, ...rest].slice(0, 50))
}

// The phone's time zone is the cheapest hint for which money the user thinks in.
const ZONE_CURRENCY: [RegExp, string][] = [
  [/^Asia\/(Kolkata|Calcutta)/, 'inr'],
  [/^Europe\/London/, 'gbp'],
  [/^Europe\/Istanbul/, 'try'],
  [/^Europe\//, 'eur'],
  [/^America\/Sao_Paulo/, 'brl'],
  [/^America\/(Argentina|Buenos_Aires)/, 'ars'],
  [/^America\/Mexico_City/, 'mxn'],
  [/^Africa\/Lagos/, 'ngn'],
  [/^Asia\/Jakarta/, 'idr'],
  [/^Asia\/Manila/, 'php'],
  [/^Asia\/(Ho_Chi_Minh|Saigon)/, 'vnd'],
  [/^Asia\/Tokyo/, 'jpy'],
  [/^Asia\/Singapore/, 'sgd'],
  [/^Asia\/Dubai/, 'aed'],
]

export const CURRENCIES = [
  'usd',
  'inr',
  'eur',
  'gbp',
  'brl',
  'ngn',
  'try',
  'idr',
  'php',
  'vnd',
  'ars',
  'mxn',
  'jpy',
  'sgd',
  'aed',
]

export function guessCurrency(timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '') {
  return ZONE_CURRENCY.find(([pattern]) => pattern.test(timeZone))?.[1] ?? 'usd'
}

export function useCurrency() {
  return useStored<string>(CURRENCY_KEY, guessCurrency())
}
