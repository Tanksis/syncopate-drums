// How the desktop Workstation lays itself out: where each sidebar goes, and whether the notation
// grows to fill its card. Decided from the screen, window width and device settings.

import type { DeviceSettings, Screen } from '@/core'

export type SidebarId = 'library' | 'settings'

/**
 * Where a sidebar goes: not at all, in its column (open or a rail, as the device setting has it), or
 * a drawer: a rail whose sidebar opens over the notation, and isn't remembered.
 */
export type SidebarPlace = 'hidden' | 'docked' | 'drawer'

/** Below this width, in px, both sidebars are drawers. */
export const NARROW_WIDTH = 1000

/** At or below this width, in px, the Practice settings are a drawer, leaving the notation the width. */
export const SETTINGS_DRAWER_WIDTH = 1024

/** The window's widths that change the layout: under `NARROW_WIDTH`, and at or under `SETTINGS_DRAWER_WIDTH`. */
export interface WindowWidth {
  narrow: boolean
  settingsDrawer: boolean
}

/** A window `width` px wide, as the layout sees it (the app reads the same from media queries). */
export const windowWidth = (width: number): WindowWidth => ({ narrow: width < NARROW_WIDTH, settingsDrawer: width <= SETTINGS_DRAWER_WIDTH })

export interface WorkstationLayout {
  library: SidebarPlace
  settings: SidebarPlace
  /** A short exercise grows to fill the notation card (see `notationFit`). */
  growNotation: boolean
}

/**
 * The Workstation's layout for a screen, the window's width and the device settings. The
 * library sidebar is hidden on the Metronome, where it has nothing to show beside it. Practice
 * settings are drawers at narrow widths; notation fit remains a device preference.
 */
export function workstationLayout(
  screen: Screen,
  { narrow, settingsDrawer }: WindowWidth,
  device: Pick<DeviceSettings, 'fitNotation'>,
): WorkstationLayout {
  const practice = screen === 'practice'
  return {
    library: !practice ? 'hidden' : narrow ? 'drawer' : 'docked',
    settings: narrow || (practice && settingsDrawer) ? 'drawer' : 'docked',
    growNotation: device.fitNotation,
  }
}
