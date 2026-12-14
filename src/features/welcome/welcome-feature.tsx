import { cn } from 'heroui-native/utils'
import { useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Backdrop, brandGradient, Cta, LogoMark } from '@/features/aisle/ui/kit'
import { copy } from '@/features/stock/ui/pieces'
import { MakerArt, OwnArt, ScanArt } from '@/features/welcome/welcome-ui-art'

const PAGES: { art: () => ReactNode; body: string; eyebrow: string; title: string }[] = [
  {
    art: () => <ScanArt />,
    body: 'Point the camera at the barcode on anything you buy. No barcode in reach? Type the brand instead.',
    eyebrow: 'Scan',
    title: 'Scan what you buy',
  },
  {
    art: () => <MakerArt />,
    body: 'Aisle finds the listed company behind the brand and shows its stock price, live from CoinGecko.',
    eyebrow: 'Discover',
    title: 'See who makes it',
  },
  {
    art: () => <OwnArt />,
    body: 'Buy its tokenized stock on Solana with one wallet signature. On Seeker, Seed Vault signs it through Mobile Wallet Adapter.',
    eyebrow: 'Own',
    title: 'Own a piece',
  },
]

// The first-launch welcome: the mark and wordmark, then three swipeable pages. `onDone` finishes it.
export function WelcomeFeature({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  // The art is drawn for a 300dp stage; short screens shrink it so the copy and buttons still fit.
  const scale = Math.max(0.7, Math.min(1, (height - 500) / 300))
  const [page, setPage] = useState(0)
  const pager = useRef<ComponentRef<typeof ScrollView>>(null)
  const last = page === PAGES.length - 1

  function next() {
    if (last) return onDone()
    pager.current?.scrollTo({ animated: true, x: (page + 1) * width })
    setPage(page + 1)
  }

  return (
    <View className="flex-1" style={{ paddingBottom: insets.bottom + 16, paddingTop: insets.top }}>
      <Backdrop hero />

      <View className="h-14 flex-row items-center gap-2.5 px-5">
        <LogoMark size={34} />
        <Text accessibilityRole="header" className={cn('flex-1 text-2xl font-extrabold tracking-tight', copy.strong)}>
          Aisle
        </Text>
        {last ? null : (
          <Pressable
            accessibilityHint="Skips the introduction."
            accessibilityRole="button"
            className="min-h-11 justify-center rounded-full px-4 active:opacity-60"
            onPress={onDone}
          >
            <Text className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Skip</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        className="flex-1"
        horizontal
        onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
        pagingEnabled
        ref={pager}
        showsHorizontalScrollIndicator={false}
      >
        {PAGES.map((item, index) => (
          <View
            accessibilityElementsHidden={index !== page}
            className="justify-center gap-4 px-7"
            importantForAccessibility={index === page ? 'auto' : 'no-hide-descendants'}
            key={item.title}
            style={{ width }}
          >
            <View className="items-center justify-center" style={{ height: 300 * scale }}>
              <View className="w-full" style={{ transform: [{ scale }] }}>
                {item.art()}
              </View>
            </View>
            <View className="gap-2.5">
              <Text className="text-xs font-semibold uppercase tracking-[1.6px] text-emerald-700 dark:text-emerald-300">
                {item.eyebrow}
              </Text>
              <Text
                accessibilityRole="header"
                className={cn('text-[32px] font-extrabold leading-10 tracking-tight', copy.strong)}
              >
                {item.title}
              </Text>
              <Text className={cn('text-base leading-relaxed', copy.body)}>{item.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View className="gap-5 px-6 pt-4">
        <View
          accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}
          accessible
          className="flex-row items-center gap-2"
        >
          {PAGES.map((item, index) => (
            <View
              className={cn('h-2 rounded-full', index === page ? 'w-7' : 'w-2 bg-black/15 dark:bg-white/20')}
              key={item.title}
              style={index === page ? { backgroundImage: brandGradient } : undefined}
            />
          ))}
        </View>
        <Cta icon={last ? 'arrow-forward' : undefined} onPress={next}>
          {last ? 'Get started' : 'Next'}
        </Cta>
        <Text className={cn('min-h-4 text-center text-xs leading-4', copy.soft)}>
          {last ? 'Tokenized stocks are not offered to US persons. Not financial advice.' : ' '}
        </Text>
      </View>
    </View>
  )
}
