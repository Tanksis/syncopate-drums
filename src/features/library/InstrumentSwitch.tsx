import type { KeyboardEvent, ReactNode } from 'react'
import { useRef } from 'react'
import { DARBUKA_ENABLED } from '@/app/darbuka'
import { useAppStore } from '@/app/store'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { DarbukaIcon, DrumKitIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import type { ExerciseInstrument } from '@/core'
import { INSTRUMENTS, INSTRUMENT_NAME } from '@/core'

const ICONS: Record<ExerciseInstrument, ReactNode> = { 'drum-kit': <DrumKitIcon />, darbuka: <DarbukaIcon /> }

/** The switch's look on a phone: two tabs, the open instrument's underlined. */
const PHONE = {
  group: 'mb-1 grid shrink-0 grid-cols-2 border-b border-line',
  option:
    'group -mb-px flex h-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 border-0 border-b-2 border-transparent bg-transparent text-[13px] font-semibold text-mute hover:bg-hover hover:text-ink focus-visible:-outline-offset-2 aria-checked:border-accent aria-checked:text-ink',
  icon: 'flex group-aria-checked:text-accent [&>svg]:size-5.5',
}

/** Its look on the desktop: a box of two, the open instrument's in the selected option's fill. */
const DESKTOP = {
  group: 'grid grid-cols-2 rounded-md border border-edge bg-card p-0.5',
  option:
    'flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-xs border-0 bg-transparent text-[13px] text-mute not-aria-checked:hover:bg-hover hover:text-ink aria-checked:bg-select aria-checked:font-semibold aria-checked:text-ink',
  icon: 'flex [&>svg]:size-4.5',
}

/**
 * The instrument switch (Drum kit | Darbuka). On the desktop it's at the foot of the Browser, boxed
 * with a neutral fill as `Segmented` is, so it isn't taken for the header's Practice | Metronome tabs;
 * on a phone it's two tabs under the Exercises panel's title. Choosing one opens the
 * exercise last open on it, once everything is saved (`switchInstrument`); until then, and if a save
 * fails, the open instrument stays chosen. On the desktop, editing goes on there; a phone opens it
 * practising. The arrow keys, Home and End choose too, and the focus
 * follows the choice once it's made.
 */
export function InstrumentSwitch() {
  const open = useAppStore((s) => s.editor.exercise.instrument)
  const switchInstrument = useAppStore((s) => s.switchInstrument)
  const phone = usePhoneWindow()
  const group = useRef<HTMLDivElement>(null)
  if (!DARBUKA_ENABLED) return null

  const choose = (instrument: ExerciseInstrument) => {
    // A name or a tempo being typed is kept as it's left, so leave it before its exercise goes.
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
    void switchInstrument(instrument, { keepEditing: !phone }).then((switched) => {
      const focused = group.current?.contains(document.activeElement)
      if (switched && focused) group.current?.querySelectorAll('button')[INSTRUMENTS.indexOf(instrument)]?.focus()
    })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const other = INSTRUMENTS.find((i) => i !== open)
    const keys: Record<string, ExerciseInstrument | undefined> = {
      ArrowLeft: other,
      ArrowRight: other,
      ArrowUp: other,
      ArrowDown: other,
      Home: INSTRUMENTS[0],
      End: INSTRUMENTS.at(-1),
    }
    const next = keys[e.key]
    if (!next) return
    e.preventDefault()
    if (next !== open) choose(next)
  }

  const look = phone ? PHONE : DESKTOP
  const options = (
    <div ref={group} role="radiogroup" aria-label="Instrument" onKeyDown={onKeyDown} className={look.group}>
      {INSTRUMENTS.map((instrument) => (
        <button
          key={instrument}
          type="button"
          role="radio"
          aria-checked={instrument === open}
          tabIndex={instrument === open ? 0 : -1}
          onMouseDown={keepFocus}
          onClick={() => choose(instrument)}
          className={look.option}
        >
          <span aria-hidden className={look.icon}>
            {ICONS[instrument]}
          </span>
          {INSTRUMENT_NAME[instrument]}
        </button>
      ))}
    </div>
  )
  // The desktop's divider runs the sidebar's full width, over its padding (the Browser's px-2.5 py-3).
  return phone ? options : <div className="-mx-2.5 -mb-3 shrink-0 border-t border-line p-2.5">{options}</div>
}
