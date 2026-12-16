import type { KeyboardEvent, ReactNode } from 'react'
import { useRef } from 'react'
import { useAppStore } from '@/app/store'
import { DarbukaIcon, LibraryIcon, MetronomeIcon, PracticeIcon, SticksIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import type { ExerciseInstrument, LibraryTab, Screen } from '@/core'
import { SCREENS } from '@/core'
import { stopExercise } from '@/features/playback/transport'

/** Each screen's tab: its name and icon. */
const SCREEN_TABS: Record<Screen, { name: string; icon: ReactNode }> = {
  practice: { name: 'Practice', icon: <PracticeIcon /> },
  metronome: { name: 'Metronome', icon: <MetronomeIcon /> },
}

/** A tab in the phone's tab bar: a screen, or a collection of exercises shown in Practice's place. */
type FootTab = Screen | Exclude<LibraryTab, 'examples'>

interface FootTabLook {
  id: FootTab
  name: string
  icon: ReactNode
}

/** The four tabs, the third the built-in collection to learn the open instrument from. */
const footTabs = (builtIn: FootTabLook & { id: 'rudiments' | 'rhythms' }) =>
  [
    { id: 'practice', ...SCREEN_TABS.practice },
    { id: 'library', name: 'Library', icon: <LibraryIcon /> },
    builtIn,
    { id: 'metronome', ...SCREEN_TABS.metronome },
  ] satisfies FootTabLook[]

const FOOT_TABS: Record<ExerciseInstrument, readonly FootTabLook[]> = {
  'drum-kit': footTabs({ id: 'rudiments', name: 'Rudiments', icon: <SticksIcon /> }),
  darbuka: footTabs({ id: 'rhythms', name: 'Rhythms', icon: <DarbukaIcon /> }),
}

/**
 * Where the tabs sit: the phone's tab bar at the foot of the screen, the rail down its side when
 * it's turned sideways, or the desktop header.
 */
type ScreenTabsPlace = 'foot' | 'rail' | 'header'

/**
 * The tabs switching between Practice and the Metronome, remembered on this device. Leaving
 * Practice stops the exercise. The arrow keys, Home and End move between them, as in any tab list.
 * At the phone's foot they're the tab bar (`FootTabs`), with Library and Rudiments (or Rhythms) too. On the `rail`, with the phone turned
 * sideways, they're icons only, one over the other; the current one is in the ink on a neutral
 * square. In the desktop `header` they underline the active screen and keep the row as tall
 * as Practice's transport plus its padding, even on the Metronome.
 */
export function ScreenTabs({ place = 'foot' }: { place?: ScreenTabsPlace }) {
  const rail = place === 'rail'
  const screen = useAppStore((s) => s.device.screen)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const list = useRef<HTMLDivElement>(null)
  const choose = (next: Screen) => {
    if (next === screen) return
    if (screen === 'practice') stopExercise()
    setDeviceSettings({ screen: next })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const i = SCREENS.indexOf(screen)
    const n = SCREENS.length
    const back = (i - 1 + n) % n
    const on = (i + 1) % n
    const keys: Record<string, number> = rail
      ? { ArrowUp: back, ArrowDown: on, Home: 0, End: n - 1 }
      : { ArrowLeft: back, ArrowRight: on, Home: 0, End: n - 1 }
    const next = keys[e.key]
    if (next === undefined) return
    e.preventDefault()
    choose(SCREENS[next])
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  if (place === 'header')
    return (
      <div
        ref={list}
        role="tablist"
        aria-label="Screen"
        onKeyDown={onKeyDown}
        className="flex h-15 shrink-0"
      >
        {SCREENS.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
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
            {SCREEN_TABS[s].name}
          </button>
        ))}
      </div>
    )
  if (rail)
    return (
      <div ref={list} role="tablist" aria-label="Screen" aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-col gap-1">
        {SCREENS.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-label={SCREEN_TABS[s].name}
            title={SCREEN_TABS[s].name}
            aria-selected={s === screen}
            tabIndex={s === screen ? 0 : -1}
            onClick={() => choose(s)}
            className="flex size-10 cursor-pointer touch-manipulation items-center justify-center rounded-md border-0 bg-transparent text-mute active:bg-hover aria-selected:bg-select aria-selected:text-ink"
          >
            <span aria-hidden className="flex [&>svg]:size-5">
              {SCREEN_TABS[s].icon}
            </span>
          </button>
        ))}
      </div>
    )
  return <FootTabs />
}

/**
 * The phone's tab bar: Practice, Library, Rudiments (Rhythms on the darbuka) and the Metronome, icons
 * over names. Library and Rudiments show the exercises in that collection where Practice was (Examples
 * is under Library); opening one goes back to Practice. Leaving Practice stops the exercise.
 */
function FootTabs() {
  const screen = useAppStore((s) => s.device.screen)
  const browsing = useAppStore((s) => s.browsing)
  const tabs = FOOT_TABS[useAppStore((s) => s.editor.exercise.instrument)]
  const libraryTab = useAppStore((s) => s.device.libraryTab)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const setBrowsing = useAppStore((s) => s.setBrowsing)
  const list = useRef<HTMLDivElement>(null)
  // Library keeps Examples, if that's the collection showing; Rudiments or Rhythms is its own tab.
  const collection = libraryTab === 'examples' ? 'library' : libraryTab
  const current: FootTab = browsing ? collection : screen
  const choose = (next: FootTab) => {
    if (next === current) return
    if (current === 'practice') stopExercise()
    if (next === 'practice' || next === 'metronome') {
      setBrowsing(false)
      setDeviceSettings({ screen: next })
      return
    }
    if (next !== collection) setDeviceSettings({ libraryTab: next })
    setBrowsing(true)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === current)
    const n = tabs.length
    const keys: Record<string, number> = { ArrowLeft: (i - 1 + n) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }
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
      onKeyDown={onKeyDown}
      className="grid shrink-0 grid-cols-4 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]"
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === current}
          tabIndex={t.id === current ? 0 : -1}
          onClick={() => choose(t.id)}
          className="flex h-15 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 border-0 bg-transparent text-xs text-mute aria-selected:font-bold aria-selected:text-ink"
        >
          <span aria-hidden className="flex [&>svg]:size-5.5">
            {t.icon}
          </span>
          {t.name}
        </button>
      ))}
    </div>
  )
}
