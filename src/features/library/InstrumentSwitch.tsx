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

/**
 * The instrument switch (Drum kit | Darbuka), at the top of the Browser. Choosing one opens the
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

  return (
    <div ref={group} role="radiogroup" aria-label="Instrument" onKeyDown={onKeyDown} className="mb-1 grid shrink-0 grid-cols-2 border-b border-line">
      {INSTRUMENTS.map((instrument) => (
        <button
          key={instrument}
          type="button"
          role="radio"
          aria-checked={instrument === open}
          tabIndex={instrument === open ? 0 : -1}
          onMouseDown={keepFocus}
          onClick={() => choose(instrument)}
          className="group -mb-px flex h-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 border-0 border-b-2 border-transparent bg-transparent text-[13px] font-semibold text-mute hover:bg-hover hover:text-ink focus-visible:-outline-offset-2 aria-checked:border-accent aria-checked:text-ink"
        >
          <span aria-hidden className="flex group-aria-checked:text-accent [&>svg]:size-5.5">
            {ICONS[instrument]}
          </span>
          {INSTRUMENT_NAME[instrument]}
        </button>
      ))}
    </div>
  )
}
