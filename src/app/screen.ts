import { useAppStore } from '@/app/store'
import { PHONE } from '@/app/useMediaQuery'
import type { Screen } from '@/core'

export type PhoneScreen = 'home' | Screen

/** A fresh tab starts on Home. The desktop always uses the device setting. */
export function startScreen(phone: boolean, remembered: Screen, inTab: string | null): PhoneScreen {
  if (!phone) return remembered
  return inTab === 'practice' || inTab === 'metronome' ? inTab : 'home'
}

const TAB_SCREEN = 'syncopate-phone-screen'

function readScreen() {
  try {
    return sessionStorage.getItem(TAB_SCREEN)
  } catch {
    return null
  }
}

/** Once the device settings have loaded, restore this tab and remember changes for a reload. */
export function followScreen() {
  const phone = window.matchMedia(PHONE)
  const { device } = useAppStore.getState()
  const first = startScreen(phone.matches, device.screen, phone.matches ? readScreen() : null)
  if (first === 'home') useAppStore.getState().setBrowsing(true)
  else if (first !== device.screen) useAppStore.setState({ device: { ...device, screen: first } })

  return useAppStore.subscribe((state, before) => {
    if (!phone.matches || (state.browsing === before.browsing && state.device.screen === before.device.screen)) return
    try {
      sessionStorage.setItem(TAB_SCREEN, state.browsing ? 'home' : state.device.screen)
    } catch {
      // With storage blocked, a reload opens on Home too.
    }
  })
}
