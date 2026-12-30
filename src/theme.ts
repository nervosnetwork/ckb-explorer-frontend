import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'
const storageKey = 'ckb-explorer-theme'
const systemTheme = '(prefers-color-scheme: dark)'

function readPreference(): Theme {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage may be disabled. Keep the current tab functional.
  }
  return 'system'
}

export function useThemeSettings() {
  const [preference, setPreference] = useState(readPreference)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.(systemTheme).matches ?? false)
  const dark = preference === 'system' ? systemDark : preference === 'dark'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    const media = window.matchMedia?.(systemTheme)
    function syncSystem() {
      setSystemDark(media?.matches ?? false)
    }
    function syncStorage(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setPreference(readPreference())
    }
    syncSystem()
    media?.addEventListener?.('change', syncSystem)
    window.addEventListener('storage', syncStorage)
    return () => {
      media?.removeEventListener?.('change', syncSystem)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])

  function changeTheme(value: Theme) {
    setPreference(value)
    try {
      if (value === 'system') localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, value)
    } catch {
      // Switching themes still works until the page is reloaded.
    }
  }

  return { preference, changeTheme, dark }
}

export const ThemeContext = createContext<ReturnType<typeof useThemeSettings>>({
  preference: 'system',
  changeTheme: () => undefined,
  dark: false,
})

export function useIsDark() {
  return useContext(ThemeContext).dark
}
