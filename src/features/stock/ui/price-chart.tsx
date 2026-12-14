import * as Haptics from 'expo-haptics'
import { cn } from 'heroui-native/utils'
import { useMemo, useState } from 'react'
import { Text, useWindowDimensions, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'

import type { StockDetail } from '@/features/aisle/api'
import { formatPct, formatUsd } from '@/features/aisle/format'
import { useChart } from '@/features/aisle/queries'
import { ink, Money, Segmented, Skeleton } from '@/features/aisle/ui/kit'
import { Sparkline } from '@/features/aisle/ui/sparkline'
import { copy } from './pieces'

const RANGES = [
  { label: '1D', value: '1d' },
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
] as const
type Range = (typeof RANGES)[number]['value']

const HEIGHT = 160
// Sparkline insets its line by this much top and bottom; the touch dot has to match.
const PAD = 2

const pointTime = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  month: 'short',
})

export function PriceChart({ stock }: { stock: StockDetail }) {
  const { width: screen } = useWindowDimensions()
  const width = screen - 32
  const [range, setRange] = useState<Range>('7d')
  const [touched, setTouched] = useState<number | null>(null)
  const chart = useChart(stock.id, range)

  // Pool candles first. The aggregate 7 day line is the fallback when the pool has none for the range.
  const series = useMemo(() => {
    const candles = (chart.data?.points ?? []).filter((point) => Number.isFinite(point.c))
    if (candles.length > 1)
      return { fromPool: true, times: candles.map((point) => point.t), values: candles.map((p) => p.c) }
    return { fromPool: false, times: null, values: (stock.sparkline7d ?? []).filter((value) => Number.isFinite(value)) }
  }, [chart.data, stock.sparkline7d])
  const { fromPool, times, values } = series

  const drawable = values.length > 1
  const first = values[0]
  const last = values[values.length - 1]
  const up = drawable ? last >= first : true
  const color = up ? ink.up : ink.down
  const min = drawable ? Math.min(...values) : 0
  const max = drawable ? Math.max(...values) : 0
  const step = drawable ? width / (values.length - 1) : 0

  const indexAt = (x: number) => Math.min(values.length - 1, Math.max(0, Math.round(x / step)))

  // Hold, then drag: a plain vertical swipe still scrolls the page.
  // The readout is React state, so the callbacks stay on the JS thread: no worklets involved.
  const pan = usePanGesture({
    activateAfterLongPress: 160,
    disableReanimated: true,
    enabled: drawable,
    onActivate: (event) => {
      void Haptics.selectionAsync()
      setTouched(indexAt(event.x))
    },
    onFinalize: () => setTouched(null),
    onUpdate: (event) => setTouched(indexAt(event.x)),
  })

  const line = useMemo(
    () => <Sparkline color={color} fill height={HEIGHT} values={values} width={width} />,
    [color, values, width],
  )

  const index = touched !== null && touched < values.length ? touched : null
  const rangeLabel = RANGES.find((option) => option.value === range)?.label ?? ''
  const shown = fromPool ? rangeLabel : '7D'

  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center justify-between gap-3">
        {index !== null ? (
          <>
            <Money className="text-base font-bold">{formatUsd(values[index], 2)}</Money>
            <Text className={cn('text-xs', copy.soft)}>
              {times
                ? pointTime.format(new Date(times[index] * 1000))
                : `${formatPct(((values[index] - first) / first) * 100)} against 7 days ago`}
            </Text>
          </>
        ) : (
          <>
            <Text className={cn('text-xs', copy.soft)}>
              24h low <Money className="text-xs font-semibold">{formatUsd(stock.low24h, 2)}</Money>
            </Text>
            <Text className={cn('text-xs', copy.soft)}>
              24h high <Money className="text-xs font-semibold">{formatUsd(stock.high24h, 2)}</Money>
            </Text>
          </>
        )}
      </View>

      {chart.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : drawable ? (
        <GestureDetector gesture={pan}>
          <View
            accessibilityLabel={`${shown} price chart. Started at ${formatUsd(first, 2)}, now ${formatUsd(last, 2)}. Low ${formatUsd(min, 2)}, high ${formatUsd(max, 2)}.`}
            accessibilityRole="image"
            collapsable={false}
            style={{ height: HEIGHT, width }}
          >
            {line}
            {index !== null ? (
              <>
                <View
                  className="absolute bottom-0 top-0 w-px bg-neutral-500 dark:bg-neutral-400"
                  style={{ left: index * step }}
                />
                <View
                  className="absolute h-3 w-3 rounded-full border-2 border-white dark:border-[#04130E]"
                  style={{
                    backgroundColor: color,
                    left: index * step - 6,
                    top: PAD + (HEIGHT - PAD * 2) * (1 - (values[index] - min) / (max - min || 1)) - 6,
                  }}
                />
              </>
            ) : null}
          </View>
        </GestureDetector>
      ) : (
        <View className="items-center justify-center" style={{ height: HEIGHT }}>
          <Text className={cn('text-sm', copy.soft)}>No chart data for this stock yet.</Text>
        </View>
      )}

      <Segmented label="Chart range" onChange={setRange} options={RANGES} value={range} />
      <Text className={cn('min-h-4 text-xs', copy.soft)}>
        {chart.isLoading || !drawable
          ? ' '
          : fromPool
            ? 'Hold and drag on the chart to read a price.'
            : `The pool has no candles for ${rangeLabel}, so this is the 7 day market line. Hold and drag to read a price.`}
      </Text>
    </View>
  )
}
