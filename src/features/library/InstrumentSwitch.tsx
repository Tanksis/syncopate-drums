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

/** Two icons on a phone, each with a 44 px target. */
const PHONE = {
  group: 'grid shrink-0 grid-cols-2 rounded-lg border border-edge bg-card',
  option: 'group size-11 cursor-pointer touch-manipulation rounded-md p-0.5 text-mute hover:text-ink aria-checked:text-ink',
  icon: 'flex size-full items-center justify-center rounded-md group-hover:bg-hover group-aria-checked:bg-select [&>svg]:size-5.5',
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
 * on a phone it's two icons above the exercises. Choosing one opens its last exercise once everything
 * is saved (`switchInstrument`). Until then, and if a save fails, the open instrument stays chosen.
 * Editing continues on the desktop and ends on a phone. The arrow keys, Home and End choose too,
 * and the focus follows the choice once it's made.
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
          aria-label={phone ? INSTRUMENT_NAME[instrument] : undefined}
          aria-checked={instrument === open}
          tabIndex={instrument === open ? 0 : -1}
          onMouseDown={keepFocus}
          onClick={() => choose(instrument)}
          className={look.option}
        >
          <span aria-hidden className={look.icon}>
            {ICONS[instrument]}
          </span>
          {!phone && INSTRUMENT_NAME[instrument]}
        </button>
      ))}
    </div>
  )
  // The desktop's divider runs the sidebar's full width, over its padding (the Browser's px-2.5 py-3).
  return phone ? options : <div className="-mx-2.5 -mb-3 shrink-0 border-t border-line p-2.5">{options}</div>
}
