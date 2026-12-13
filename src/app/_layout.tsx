import '../global.css'

import Ionicons from '@expo/vector-icons/Ionicons'
import { useFonts } from 'expo-font'
import * as Notifications from 'expo-notifications'
import { useRouter, type Href } from 'expo-router'
import { Tabs } from 'expo-router/js-tabs'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, type ComponentProps } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

// Importing the module registers the background price-alert task before any screen mounts.
import '@/features/alerts/alerts'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { fontAssets, fontFamily } from '@/features/shell/data-access/fonts'
import { useTheme } from '@/features/shell/data-access/use-theme'

// The splash stays up until the fonts are in, so no screen ever paints in the wrong typeface.
void SplashScreen.preventAutoHideAsync().catch(() => undefined)

const TAB_BAR_HEIGHT = 64

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets)
  // A font that fails to load must not strand the user on the splash: carry on with system type.
  const ready = fontsLoaded || fontError !== null

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined)
  }, [ready])

  if (!ready) return null

  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

// A tapped price alert opens the stock it is about.
function useOpenAlertOnTap() {
  const router = useRouter()

  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url
      if (typeof url === 'string' && url.startsWith('/market/')) router.push(url as Href)
    }
    void Notifications.getLastNotificationResponseAsync().then(open)
    const subscription = Notifications.addNotificationResponseReceivedListener(open)
    return () => subscription.remove()
  }, [router])
}

type IconName = ComponentProps<typeof Ionicons>['name']

// The active tab sits in a tinted pill, so the state reads from shape as well as colour.
function TabIcon({ color, focused, icon }: { color: string; focused: boolean; icon: IconName }) {
  const { indicatorColor } = useTheme()
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: focused ? indicatorColor : 'transparent',
        borderRadius: 15,
        height: 30,
        justifyContent: 'center',
        width: 56,
      }}
    >
      <Ionicons color={color} name={focused ? icon : (`${icon}-outline` as IconName)} size={22} />
    </View>
  )
}

const tab = (title: string, icon: IconName) => ({
  tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
    <TabIcon color={color as string} focused={focused} icon={icon} />
  ),
  title,
})

function AppTabs() {
  const { backgroundColor, borderColor, mutedColor, tintTextColor } = useTheme()
  const insets = useSafeAreaInsets()
  useOpenAlertOnTap()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: tintTextColor,
        tabBarHideOnKeyboard: true,
        tabBarIconStyle: { height: 30, width: 56 },
        tabBarInactiveTintColor: mutedColor,
        tabBarItemStyle: { paddingTop: 8 },
        tabBarLabelStyle: { fontFamily: fontFamily.label, fontSize: 12 },
        // The bar adds the bottom inset as padding itself; the height has to include it.
        tabBarStyle: {
          backgroundColor,
          borderTopColor: borderColor,
          borderTopWidth: 1,
          elevation: 0,
          height: TAB_BAR_HEIGHT + insets.bottom,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab('Scan', 'barcode')} />
      <Tabs.Screen name="market" options={tab('Market', 'storefront')} />
      <Tabs.Screen name="basket" options={tab('Basket', 'basket')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings')} />
      {/* Wallet test actions from the template stay reachable from Settings, not from the tab bar. */}
      <Tabs.Screen name="tools" options={{ href: null }} />
    </Tabs>
  )
}
