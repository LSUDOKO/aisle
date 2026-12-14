import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'

export function Sparkline({
  color,
  fill = false,
  height,
  values,
  width,
}: {
  color: string
  fill?: boolean
  height: number
  values: number[]
  width: number
}) {
  const points = values.filter((value) => Number.isFinite(value))
  if (points.length < 2) return <View style={{ height, width }} />

  const min = Math.min(...points)
  const max = Math.max(...points)
  const span = max - min || 1
  const pad = 2
  const step = width / (points.length - 1)
  const line = points
    .map((value, index) => {
      const x = index * step
      const y = pad + (height - pad * 2) * (1 - (value - min) / span)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <Svg height={height} width={width}>
      {fill ? (
        <>
          <Defs>
            <LinearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.32} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${line} L${width},${height} L0,${height} Z`} fill="url(#fade)" />
        </>
      ) : null}
      <Path d={line} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} />
    </Svg>
  )
}
