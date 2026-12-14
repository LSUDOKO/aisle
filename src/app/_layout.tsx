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
import { ONBOARDED_KEY, useStored } from '@/features/aisle/storage'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { fontAssets, fontFamily } from '@/features/shell/data-access/fonts'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { WelcomeFeature } from '@/features/welcome/welcome-feature'

// The splash stays up until the fonts are in, so no screen ever paints in the wrong typeface.
void SplashScreen.preventAutoHideAsync().catch(() => undefined)

const TAB_BAR_HEIGHT = 68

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
      <AppRoot />
    </AppProviders>
  )
}

// First launch shows the welcome flow in place of the tabs, so nothing mounts behind it. Finishing it
// sets the flag; Settings can clear it to show the welcome again.
function AppRoot() {
  const [onboarded, setOnboarded] = useStored<boolean>(ONBOARDED_KEY, false)
  return onboarded ? <AppTabs /> : <WelcomeFeature onDone={() => setOnboarded(true)} />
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

// The active tab sits in a lit glass pill, so the state reads from shape as well as colour.
function TabIcon({ color, focused, icon }: { color: string; focused: boolean; icon: IconName }) {
  const { indicatorColor, isDark } = useTheme()
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: focused ? indicatorColor : 'transparent',
        borderColor: focused ? (isDark ? 'rgba(52,211,153,0.28)' : 'rgba(5,150,105,0.22)') : 'transparent',
        borderRadius: 16,
        borderWidth: 1,
        boxShadow: focused && isDark ? 'inset 0 1px 0 rgba(255,255,255,0.10)' : undefined,
        height: 32,
        justifyContent: 'center',
        width: 60,
      }}
    >
      <Ionicons color={color} name={focused ? icon : (`${icon}-outline` as IconName)} size={21} />
    </View>
  )
}

// The bar is a glass slab: a faint vertical sheen, a hairline top edge and a lit rim.
function TabBarBackground() {
  const { borderColor, isDark } = useTheme()
  return (
    <View
      style={{
        backgroundImage: isDark
          ? 'linear-gradient(180deg, #0A1E17, #04110C)'
          : 'linear-gradient(180deg, #FFFFFF, #F3F7F5)',
        borderTopColor: borderColor,
        borderTopWidth: 1,
        bottom: 0,
        boxShadow: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.05)' : '0 -4px 16px rgba(6,78,59,0.05)',
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
      }}
    />
  )
}

const tab = (title: string, icon: IconName) => ({
  tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
    <TabIcon color={color as string} focused={focused} icon={icon} />
  ),
  title,
})

function AppTabs() {
  const { backgroundColor, mutedColor, tintTextColor } = useTheme()
  const insets = useSafeAreaInsets()
  useOpenAlertOnTap()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: tintTextColor,
        tabBarBackground: () => <TabBarBackground />,
        tabBarHideOnKeyboard: true,
        tabBarIconStyle: { height: 32, width: 60 },
        tabBarInactiveTintColor: mutedColor,
        tabBarItemStyle: { paddingTop: 8 },
        tabBarLabelStyle: { fontFamily: fontFamily.label, fontSize: 11, letterSpacing: 0.2, marginTop: 2 },
        // The bar adds the bottom inset as padding itself; the height has to include it.
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          height: TAB_BAR_HEIGHT + insets.bottom,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="scan" options={tab('Scan', 'barcode')} />
      <Tabs.Screen name="market" options={tab('Market', 'storefront')} />
      <Tabs.Screen name="basket" options={tab('Basket', 'basket')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings')} />
      {/* Wallet test actions from the template stay reachable from Settings, not from the tab bar. */}
      <Tabs.Screen name="tools" options={{ href: null }} />
    </Tabs>
  )
}
