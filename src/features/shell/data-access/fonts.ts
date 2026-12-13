import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium'
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold'
import { SpaceGrotesk_400Regular } from '@expo-google-fonts/space-grotesk/400Regular'
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium'
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold'
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold'

// The keys are the React Native family names. src/global.css and the kit refer to them by these exact strings.
export const fontAssets = {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
}

// For places that take a style object instead of a class: navigation headers and the tab bar.
export const fontFamily = {
  display: 'SpaceGrotesk_700Bold',
  label: 'SpaceGrotesk_600SemiBold',
} as const
