import { useQuery } from '@tanstack/react-query'

import { api } from './api'

export function useStocks() {
  return useQuery({ queryFn: api.stocks, queryKey: ['stocks'], refetchInterval: 60_000, staleTime: 30_000 })
}

export function useStock(id: string) {
  return useQuery({ queryFn: () => api.stock(id), queryKey: ['stock', id], refetchInterval: 30_000, staleTime: 15_000 })
}

export function useChart(id: string, range: '1d' | '7d' | '30d') {
  return useQuery({ queryFn: () => api.chart(id, range), queryKey: ['chart', id, range], staleTime: 5 * 60_000 })
}

export function useTrades(id: string) {
  return useQuery({ queryFn: () => api.trades(id), queryKey: ['trades', id], refetchInterval: 30_000 })
}

export function useHoldings(address: string | undefined) {
  return useQuery({
    enabled: Boolean(address),
    queryFn: () => api.wallet(address!),
    queryKey: ['holdings', address],
    refetchInterval: 30_000,
  })
}

export function useFiatRate(currency: string) {
  return useQuery({
    enabled: currency !== 'usd',
    queryFn: async () => (await api.fiat(currency)).rates[currency],
    queryKey: ['fiat', currency],
    staleTime: 5 * 60_000,
  })
}

export function useMovers() {
  return useQuery({ queryFn: api.movers, queryKey: ['movers'], refetchInterval: 60_000, staleTime: 30_000 })
}
