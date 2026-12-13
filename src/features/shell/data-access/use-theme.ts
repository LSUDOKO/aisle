import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { Uniwind, useUniwind } from 'uniwind'

import { fontFamily } from '@/features/shell/data-access/fonts'

export type Theme = 'dark' | 'light' | 'system'
export type ThemeOption = { label: string; name: Theme }

const ACTIVE_TINT = '#12B76A'
// Brand green dark or light enough to carry small text at AA on the page background.
const TINT_TEXT_DARK = '#34D399'
const TINT_TEXT_LIGHT = '#0A6B3D'
const BG_DARK = '#0B1F14'
const BG_LIGHT = '#FFFFFF'
const FG_DARK = '#FAFAFA'
const FG_LIGHT = '#0B1F14'
const MUTED_DARK = '#A3A3A3'
const MUTED_LIGHT = '#6B7280'

const themes: ThemeOption[] = [
  { label: 'Dark', name: 'dark' },
  { label: 'Light', name: 'light' },
  { label: 'System', name: 'system' },
]

export interface UseThemeResult {
  activeTheme: Theme
  backgroundColor: string
  borderColor: string
  foregroundColor: string
  iconColor: { default: string; selected: string }
  indicatorColor: string
  isDark: boolean
  isLight: boolean
  mutedColor: string
  navigationHeaderOptions: {
    contentStyle: { backgroundColor: string }
    headerShadowVisible: false
    headerStyle: { backgroundColor: string }
    headerTitleAlign: 'left'
    headerTintColor: string
    headerTitleStyle: { color: string; fontFamily: string }
  }
  theme: 'dark' | 'light'
  themes: ThemeOption[]
  tintColor: string
  tintTextColor: string
}

export function setTheme(theme: Theme) {
  Uniwind.setTheme(theme)
}

export function useTheme(): UseThemeResult {
  const { hasAdaptiveThemes, theme } = useUniwind()
  const isDark = theme === 'dark'
  const isLight = theme === 'light'
  const backgroundColor = isLight ? BG_LIGHT : BG_DARK
  const foregroundColor = isLight ? FG_LIGHT : FG_DARK
  const mutedColor = isLight ? MUTED_LIGHT : MUTED_DARK
  const tintTextColor = isLight ? TINT_TEXT_LIGHT : TINT_TEXT_DARK

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(backgroundColor).catch(() => undefined)
  }, [backgroundColor])

  return {
    activeTheme: hasAdaptiveThemes ? 'system' : theme,
    backgroundColor,
    borderColor: isLight ? '#E5E5E0' : '#1B3A29',
    foregroundColor,
    iconColor: { default: mutedColor, selected: ACTIVE_TINT },
    indicatorColor: isLight ? '#DCFCE7' : '#1B3A29',
    isDark,
    isLight,
    mutedColor,
    navigationHeaderOptions: {
      contentStyle: { backgroundColor },
      headerShadowVisible: false,
      headerStyle: { backgroundColor },
      headerTitleAlign: 'left',
      headerTintColor: tintTextColor,
      headerTitleStyle: { color: foregroundColor, fontFamily: fontFamily.display },
    },
    theme,
    themes,
    tintColor: ACTIVE_TINT,
    tintTextColor,
  }
}
