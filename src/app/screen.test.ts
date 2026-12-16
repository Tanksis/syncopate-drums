import { afterEach, describe, expect, it, vi } from 'vitest'
import { followScreen, startScreen } from '@/app/screen'
import { useAppStore } from '@/app/store'

describe('the starting screen', () => {
  it('opens a fresh phone tab on Home, even after using the Metronome', () => {
    expect(startScreen(true, 'practice', null)).toBe('home')
    expect(startScreen(true, 'metronome', null)).toBe('home')
    expect(startScreen(true, 'metronome', 'unknown')).toBe('home')
  })

  it.each(['home', 'practice', 'metronome'])('returns to %s on a phone reload', (screen) => {
    expect(startScreen(true, 'practice', screen)).toBe(screen)
    expect(startScreen(true, 'metronome', screen)).toBe(screen)
  })

  it('reopens the remembered desktop screen regardless of the phone tab', () => {
    expect(startScreen(false, 'practice', 'home')).toBe('practice')
    expect(startScreen(false, 'metronome', 'practice')).toBe('metronome')
    expect(startScreen(false, 'metronome', null)).toBe('metronome')
  })
})

describe('phone navigation', () => {
  afterEach(() => {
    useAppStore.setState(useAppStore.getInitialState(), true)
    vi.unstubAllGlobals()
  })

  it('restores this tab over another tab’s choice and remembers all three screens', () => {
    const setItem = vi.fn()
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    vi.stubGlobal('sessionStorage', { getItem: () => 'metronome', setItem })
    const stop = followScreen()
    const app = useAppStore.getState()
    expect(app).toMatchObject({ browsing: false, device: { screen: 'metronome' } })
    app.setBrowsing(true)
    app.setDeviceSettings({ screen: 'practice' })
    app.setDeviceSettings({ screen: 'metronome' })
    expect(setItem.mock.calls.map(([, screen]) => screen)).toEqual(['home', 'practice', 'metronome'])
    stop()
  })

  it('keeps working when the tab cannot read or write storage', () => {
    const blocked = () => {
      throw new Error('Storage blocked')
    }
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked })
    const stop = followScreen()
    expect(useAppStore.getState().browsing).toBe(true)
    useAppStore.getState().setDeviceSettings({ screen: 'metronome' })
    expect(useAppStore.getState()).toMatchObject({ browsing: false, device: { screen: 'metronome' } })
    stop()
  })
})
