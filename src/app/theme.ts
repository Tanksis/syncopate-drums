import { useAppStore } from '@/app/store'
import { SYSTEM_DARK, useSystemDark } from '@/app/useMediaQuery'
import { drawnMode } from '@/core'

/**
 * The localStorage key mirroring the mode setting, so the inline script in index.html can apply it
 * before the first paint. IndexedDB stays the source of truth; keep the key in step with index.html.
 */
const THEME_MIRROR_KEY = 'syncopate-theme'
/** The key that mirrored the look, before there was one look (ADR 0020): cleared. */
const OLD_LOOK_MIRROR_KEY = 'syncopate-look'

/** The mode drawn: the setting, with `auto` resolved by the device's. */
export function useResolvedTheme(): 'light' | 'dark' {
  return drawnMode(useAppStore((s) => s.device.theme), useSystemDark())
}

/**
 * Keeps <html> in step with the mode setting and, for `auto`, the device's: `data-theme` switches
 * the design tokens, and the colour scheme darkens the native controls and scrollbars. The setting
 * is mirrored. This runs outside React, so the tokens have changed before anything redraws with them
 * (the notation reads them as it draws). Call it once the device settings have loaded, before the
 * app renders; until then the inline script's mode stands.
 */
export function followTheme() {
  const media = window.matchMedia(SYSTEM_DARK)
  const root = document.documentElement
  const apply = () => {
    const mode = drawnMode(useAppStore.getState().device.theme, media.matches)
    root.dataset.theme = mode
    root.style.colorScheme = mode
  }
  const mirror = (theme: string) => {
    try {
      localStorage.setItem(THEME_MIRROR_KEY, theme)
      localStorage.removeItem(OLD_LOOK_MIRROR_KEY)
    } catch {
      // Storage blocked: the next launch starts dark until the app loads the settings.
    }
  }
  // If storage failed to open, the settings are only the defaults, so the inline script's stand.
  if (useAppStore.getState().saving) {
    apply()
    mirror(useAppStore.getState().device.theme)
  }
  media.addEventListener('change', apply)
  useAppStore.subscribe((state, previous) => {
    if (state.device.theme === previous.device.theme) return
    apply()
    mirror(state.device.theme)
  })
}
