import { useLocalSearchParams } from 'expo-router'

import { StockFeature } from '@/features/stock/stock-feature'

export default function Stock() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <StockFeature id={id} />
}
