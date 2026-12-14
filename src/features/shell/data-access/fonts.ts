import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular'
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium'
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold'
import { Sora_600SemiBold } from '@expo-google-fonts/sora/600SemiBold'
import { Sora_700Bold } from '@expo-google-fonts/sora/700Bold'
import { Sora_800ExtraBold } from '@expo-google-fonts/sora/800ExtraBold'

// The keys are the React Native family names. src/global.css and the kit refer to them by these exact strings.
// Sora is the display face (headings, buttons, big figures); Manrope carries body copy.
export const fontAssets = {
  JetBrainsMono_400Regular,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
}

// For places that take a style object instead of a class: navigation headers and the tab bar.
export const fontFamily = {
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemibold: 'Manrope_600SemiBold',
  display: 'Sora_700Bold',
  displayHeavy: 'Sora_800ExtraBold',
  label: 'Sora_600SemiBold',
} as const
