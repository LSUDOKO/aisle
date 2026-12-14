import { useQuery } from '@tanstack/react-query'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { DEVNET, getDevnetHoldings } from '@/features/stock/devnet'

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

// On devnet the basket is the Aisle devnet stock tokens in the wallet, priced from the CoinGecko stock list.
export function useHoldings(address: string | undefined) {
  const { cluster } = useAppCluster()
  const devnet = cluster.id === DEVNET
  return useQuery({
    enabled: Boolean(address),
    queryFn: async () => (devnet ? getDevnetHoldings(address!, await api.stocks()) : api.wallet(address!)),
    queryKey: ['holdings', address, cluster.id],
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
