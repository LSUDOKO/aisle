import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { Uniwind, useUniwind } from 'uniwind'

import { fontFamily } from '@/features/shell/data-access/fonts'

export type Theme = 'dark' | 'light' | 'system'
export type ThemeOption = { label: string; name: Theme }

const ACTIVE_TINT = '#10B981'
// Brand green dark or light enough to carry small text at AA on the page background.
const TINT_TEXT_DARK = '#34D399'
const TINT_TEXT_LIGHT = '#047857'
// The top of the page backdrop (see Backdrop in the kit), so headers and the canvas meet without a seam.
const BG_DARK = '#04130E'
const BG_LIGHT = '#F3F7F5'
const FG_DARK = '#ECFDF5'
const FG_LIGHT = '#052E1F'
const MUTED_DARK = '#8EA39A'
const MUTED_LIGHT = '#4F625A'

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
    borderColor: isLight ? 'rgba(6,78,59,0.08)' : 'rgba(255,255,255,0.08)',
    foregroundColor,
    iconColor: { default: mutedColor, selected: ACTIVE_TINT },
    indicatorColor: isLight ? 'rgba(16,185,129,0.16)' : 'rgba(52,211,153,0.16)',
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
