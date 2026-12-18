import { IN_DESKTOP_APP } from '@/app/desktop'
import type { KeyboardEvent, ReactNode } from 'react'
import { useRef } from 'react'
import type { PhoneScreen } from '@/app/screen'
import { useAppStore } from '@/app/store'
import { HomeIcon, MetronomeIcon, PracticeIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import type { Screen } from '@/core'
import { SCREENS } from '@/core'
import { stopExercise } from '@/features/playback/transport'

/** Each screen's tab: its name and icon. */
const SCREEN_TABS: Record<Screen, { name: string; icon: ReactNode }> = {
  practice: { name: 'Practice', icon: <PracticeIcon /> },
  metronome: { name: 'Metronome', icon: <MetronomeIcon /> },
}

const PHONE_TABS = [
  { id: 'home', name: 'Home', icon: <HomeIcon /> },
  { id: 'practice', ...SCREEN_TABS.practice },
  { id: 'metronome', ...SCREEN_TABS.metronome },
] as const

/**
 * Where the tabs sit: the phone's tab bar at the foot of the screen, the rail down its side when
 * it's turned sideways, or the desktop header.
 */
type ScreenTabsPlace = 'foot' | 'rail' | 'header'

/**
 * The tabs switching between Practice and the Metronome, remembered on this device. Going to the
 * Metronome stops the exercise. The arrow keys, Home and End move between them, as in any tab list.
 * The phone's have Home too: in the tab bar, and sideways in the rail, as icons alone, one over the other.
 * The desktop header underlines the active screen and keeps the row as tall as Practice's
 * transport plus its padding, even on the Metronome.
 */
export function ScreenTabs({ place = 'foot' }: { place?: ScreenTabsPlace }) {
  return place === 'header' ? <HeaderTabs /> : <PhoneTabs rail={place === 'rail'} />
}

function HeaderTabs() {
  const screen = useAppStore((s) => s.device.screen)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const list = useRef<HTMLDivElement>(null)
  const choose = (next: Screen) => {
    if (next === screen) return
    if (next === 'metronome') stopExercise()
    setDeviceSettings({ screen: next })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const i = SCREENS.indexOf(screen)
    const n = SCREENS.length
    const back = (i - 1 + n) % n
    const on = (i + 1) % n
    const keys: Record<string, number> = { ArrowLeft: back, ArrowRight: on, Home: 0, End: n - 1 }
    const next = keys[e.key]
    if (next === undefined) return
    e.preventDefault()
    choose(SCREENS[next])
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  return (
    <div
      ref={list}
      role="tablist"
      aria-label="Screen"
      onKeyDown={onKeyDown}
      className={IN_DESKTOP_APP ? 'flex h-11 shrink-0 max-[1100px]:[&>button]:min-w-10 max-[1100px]:[&>button]:px-2' : 'flex h-15 shrink-0'}
    >
      {SCREENS.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          title={IN_DESKTOP_APP ? SCREEN_TABS[s].name : undefined}
          aria-selected={s === screen}
          tabIndex={s === screen ? 0 : -1}
          onMouseDown={(e) => {
            // A click after arrow-key navigation mustn't leave focus on the other tab.
            keepFocus(e)
            if (document.activeElement instanceof HTMLElement && list.current?.contains(document.activeElement)) document.activeElement.blur()
          }}
          onClick={() => choose(s)}
          className="group flex min-w-14 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 border-0 border-b-2 border-transparent bg-transparent px-1.5 pt-0.5 text-xs font-semibold text-mute hover:bg-hover hover:text-ink focus-visible:-outline-offset-2 aria-selected:border-accent aria-selected:text-ink min-[900px]:flex-row min-[900px]:gap-1.5 min-[900px]:px-3 min-[900px]:text-sm"
        >
          <span aria-hidden className="flex group-aria-selected:text-accent [&>svg]:size-5">
            {SCREEN_TABS[s].icon}
          </span>
          {IN_DESKTOP_APP ? <span className="max-[1100px]:sr-only">{SCREEN_TABS[s].name}</span> : SCREEN_TABS[s].name}
        </button>
      ))}
    </div>
  )
}

/** The phone's tabs, icons over names, or icons alone in the rail. Home keeps the chosen collection, and stops the exercise only once it has slid all the way in. */
function PhoneTabs({ rail }: { rail: boolean }) {
  const current = useAppStore((s) => (s.browsing ? 'home' : s.device.screen))
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const setBrowsing = useAppStore((s) => s.setBrowsing)
  const list = useRef<HTMLDivElement>(null)
  const tabs = PHONE_TABS
  const choose = (next: PhoneScreen) => {
    if (next === current) return
    if (next === 'metronome') stopExercise()
    if (next === 'home') setBrowsing(true)
    else setDeviceSettings({ screen: next })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === current)
    const n = tabs.length
    const back = (i - 1 + n) % n
    const on = (i + 1) % n
    const keys: Record<string, number> = { ...(rail ? { ArrowUp: back, ArrowDown: on } : { ArrowLeft: back, ArrowRight: on }), Home: 0, End: n - 1 }
    const next = keys[e.key]
    if (next === undefined) return
    e.preventDefault()
    choose(tabs[next].id)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  return (
    <div
      ref={list}
      role="tablist"
      aria-label="Screen"
      aria-orientation={rail ? 'vertical' : undefined}
      onKeyDown={onKeyDown}
      className={rail ? 'flex flex-col' : 'grid shrink-0 grid-cols-3 pb-[env(safe-area-inset-bottom)]'}
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-label={t.name}
          title={rail ? t.name : undefined}
          aria-selected={t.id === current}
          tabIndex={t.id === current ? 0 : -1}
          onClick={() => choose(t.id)}
          className={`flex cursor-pointer touch-manipulation items-center justify-center border-0 bg-transparent text-mute aria-selected:text-ink ${
            rail ? 'size-11 rounded-md active:bg-hover aria-selected:bg-select' : 'h-15 flex-col gap-0.5 text-xs aria-selected:font-bold'
          }`}
        >
          <span aria-hidden className={`flex ${rail ? '[&>svg]:size-5' : '[&>svg]:size-5.5'}`}>
            {t.icon}
          </span>
          {!rail && t.name}
        </button>
      ))}
    </div>
  )
}
