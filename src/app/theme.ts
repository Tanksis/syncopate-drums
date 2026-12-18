import { IN_DESKTOP_APP, matchTitleBar } from '@/app/desktop'
import { useAppStore } from '@/app/store'
import { PHONE, SYSTEM_DARK, useSystemDark } from '@/app/useMediaQuery'
import type { Theme } from '@/core'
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
 * (the notation reads them as it draws). The browser's own bars, and an iPhone's status bar, take the colour
 * at the top of the app (theme-color): a phone's ground, or the desktop's header. Call it once the device settings have loaded, before the
 * app renders; until then the inline script's mode stands.
 */
export function followTheme() {
  const media = window.matchMedia(SYSTEM_DARK)
  const phone = window.matchMedia(PHONE)
  const root = document.documentElement
  const top = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  const matchTop = () => {
    if (top) top.content = getComputedStyle(root).getPropertyValue(phone.matches ? '--bg' : '--card').trim()
  }
  const apply = () => {
    const mode = drawnMode(useAppStore.getState().device.theme, media.matches)
    root.dataset.theme = mode
    root.style.colorScheme = mode
    matchTop()
  }
  const mirror = (theme: Theme) => {
    if (IN_DESKTOP_APP) matchTitleBar(theme).catch(() => {}) // the bar keeps the system's mode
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
  } else matchTop()
  media.addEventListener('change', apply)
  phone.addEventListener('change', matchTop)
  useAppStore.subscribe((state, previous) => {
    if (state.device.theme === previous.device.theme) return
    apply()
    mirror(state.device.theme)
  })
}
