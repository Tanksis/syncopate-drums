import type { PointerEvent } from 'react'
import { useEffect, useRef } from 'react'
import { darbukaEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { useCoarsePointer } from '@/app/useMediaQuery'
import { keepFocus } from '@/components/keepFocus'
import { STROKE_FILL } from '@/components/strokeFill'
import type { StepView, StrokeChoice } from '@/core'
import { STROKE_CHOICES, STROKE_NAME, TICKS_PER_SIXTEENTH, countLabels, darbukaSteps, meter, stepLabel } from '@/core'
import { useHeardTick } from '@/features/playback/useHeardTick'
import { OPTION_CELL, OPTIONS_PANEL } from './NoteStrip'
import { chooseStroke } from './chooseStroke'
import { useStepPress } from './useStepPress'

/** Where each choice is struck, beside its name on the desktop. */
const PLACE: Partial<Record<StrokeChoice, string>> = { D: 'Centre', T: 'Lead hand', K: 'Other hand' }
const KEY: Record<StrokeChoice, string> = { D: 'D', T: 'T', K: 'K', hold: '-' }
const nameOf = (choice: StrokeChoice) => (choice === 'hold' ? 'Hold' : STROKE_NAME[choice])

/**
 * The darbuka's bar editor, under the sheet while editing: the strokes and Hold to choose from, then
 * the cursor's bar, every beat in one row, as tall as its room. It takes the focus as it opens, so its
 * keys work at once even if Edit, Copy or New was pressed from the keyboard; a change of instrument
 * leaves the focus on the switch.
 */
export function DarbukaBarEditor() {
  const id = useAppStore((s) => s.editor.exercise.id)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!document.activeElement?.closest('[role=radiogroup]')) ref.current?.focus({ preventScroll: true })
  }, [id])
  return (
    <div ref={ref} tabIndex={-1} className="flex h-full flex-col gap-3 outline-none">
      <StrokeChoices />
      <DarbukaSteps />
    </div>
  )
}

/**
 * Dum, Tek, Ka and Hold on a phone: the panel under the steps (beside Play sideways), in the note's options' place on the
 * drum kit, each a cell with its stroke's letter on its colour, or a held step's dash, over its name. The one chosen is lit.
 */
export function StrokePanel() {
  const chosen = useAppStore((s) => darbukaEditor(s).choice)
  return (
    <div role="group" aria-label="Stroke" className={`${OPTIONS_PANEL} bg-soft`}>
      {STROKE_CHOICES.map((choice) => (
        <button key={choice} type="button" aria-pressed={choice === chosen} onMouseDown={keepFocus} onClick={() => chooseStroke(choice)} className={`${OPTION_CELL} gap-1!`}>
          <span
            aria-hidden
            className={`grid size-6 place-items-center rounded-sm font-mono text-sm font-bold ${choice === 'hold' ? 'border border-edge bg-bg text-mute' : STROKE_FILL[choice]}`}
          >
            {choice === 'hold' ? '–' : choice}
          </span>
          {nameOf(choice)}
        </button>
      ))}
    </div>
  )
}

/** Dum, Tek, Ka and Hold: what a click on a step writes, over the steps. Choosing a stroke plays it. */
export function StrokeChoices() {
  const chosen = useAppStore((s) => darbukaEditor(s).choice)
  return (
    <div role="group" aria-label="Stroke" className="flex gap-2">
      {STROKE_CHOICES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-label={nameOf(choice)}
          aria-pressed={choice === chosen}
          title={`${nameOf(choice)} (${KEY[choice]})`}
          onMouseDown={keepFocus}
          onClick={() => chooseStroke(choice)}
          className={`flex min-h-12 min-w-0 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-md border text-ink hover:bg-hover ${choice === chosen ? 'border-accent bg-select ring-1 ring-accent' : 'border-line bg-display'}`}
        >
          {choice !== 'hold' && <span className={`grid size-6 shrink-0 place-items-center rounded-sm font-mono font-bold ${STROKE_FILL[choice]}`}>{choice}</span>}
          <span className="font-semibold">{nameOf(choice)}</span>
          {PLACE[choice] && <span className="truncate text-xs text-mute">{PLACE[choice]}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * One bar's steps, the cursor's unless given another (`bar`, for the phone's slide from one to the
 * next): four to a beat under their counts, a stroke's letter on its colour, a dash where it's held and a
 * dot for a rest, and on the desktop a line of help. The selected step is ringed, and while playing, a line runs
 * over the step being heard. A bar of 2/4 keeps the 4/4 bar's steps' size on the desktop. A phone has
 * a tray for each beat on its ground, two to a row upright and all in one sideways.
 */
export function DarbukaSteps({ phone, bar: drawn }: { phone?: PhoneOrientation; bar?: number }) {
  const editor = useAppStore(darbukaEditor)
  const dispatch = useAppStore((s) => s.dispatch)
  const { shown, handlers } = useStepPress(editor)
  const { exercise, cursor } = shown
  const bar = drawn ?? cursor.bar
  const heardTick = useHeardTick(bar)
  const heard = heardTick === null ? null : Math.floor(heardTick / TICKS_PER_SIXTEENTH)
  // A bar sliding away can be deleted before it's gone.
  if (!exercise.bars[bar]) return null
  const steps = darbukaSteps(exercise.bars[bar], exercise.timeSignature)
  return (
    <div className={`flex flex-col ${phone ? '' : 'min-h-0 flex-1 gap-3'}`}>
      <div role="group" aria-label={`Bar ${bar + 1}`} data-grid className={`grid ${phone ? `gap-2 ${phone === 'landscape' ? 'grid-cols-4' : 'grid-cols-2'}` : 'max-h-33 min-h-0 flex-1 grid-cols-4 gap-x-3 gap-y-2'}`}>
        {Array.from({ length: meter(exercise.timeSignature).beats }, (_, beat) => (
          <div key={beat} role="group" aria-label={`Beat ${beat + 1}`} className={phone ? 'grid grid-cols-4 gap-x-0.5 rounded-lg bg-soft p-1 pt-0' : 'grid grid-cols-4 grid-rows-[auto_1fr] gap-1'}>
            {countLabels(beat, false, false).map((label, i) => (
              <span
                key={i}
                aria-hidden
                className={phone ? `flex h-7 items-center justify-center font-mono ${i === 0 ? 'text-[15px] font-semibold text-ink' : 'text-[11px] text-mute'}` : `text-center font-mono text-xs ${i === 0 ? 'font-bold text-ink' : 'text-mute'}`}
              >
                {label}
              </span>
            ))}
            {steps.slice(beat * 4, beat * 4 + 4).map((step, i) => {
              const at = { bar, position: beat * 4 + i }
              const selected = bar === cursor.bar && at.position === cursor.position
              return (
                <Step
                  key={i}
                  {...step}
                  position={at.position}
                  label={`${stepLabel(exercise, at)}${selected ? ', selected' : ''}`}
                  selected={selected}
                  heard={heard === at.position}
                  phone={phone !== undefined}
                  onTap={() => dispatch({ type: 'tapStep', ...at })}
                  {...handlers(at, step.stroke !== null)}
                />
              )
            })}
          </div>
        ))}
      </div>
      {drawn === undefined && !phone && <StepHint />}
      {drawn === undefined && (
        <p role="status" className="sr-only">
          {stepLabel(editor.exercise, editor.cursor)}
        </p>
      )}
    </div>
  )
}

/** What a tap does with the stroke chosen, which also says which one that is. Its room is the same for each. */
function StepHint() {
  const choice = useAppStore((s) => darbukaEditor(s).choice)
  const touch = useCoarsePointer()
  const tap = touch ? 'Tap' : 'Click'
  return (
    <p className="m-0 h-4 truncate text-xs text-mute">
      {choice === 'hold'
        ? `${tap} the step after a stroke to hold it on, or a dash to end the hold there.`
        : `${tap} a step to add a ${STROKE_NAME[choice]}. ${tap} it again to clear it. Drag a stroke to hold it.`}
    </p>
  )
}

function Step({
  stroke,
  held,
  position,
  label,
  selected,
  heard,
  phone,
  onTap,
  ...pointer
}: StepView & {
  position: number
  label: string
  selected: boolean
  heard: boolean
  phone: boolean
  /** A click with no press behind it, which a screen reader gives. */
  onTap: () => void
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
  onPointerMove: (e: PointerEvent<HTMLElement>) => void
  onPointerUp: (e: PointerEvent<HTMLElement>) => void
  onPointerCancel: (e: PointerEvent<HTMLElement>) => void
  onLostPointerCapture: (e: PointerEvent<HTMLElement>) => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={selected || undefined}
      data-step={position}
      // A drag down from a stroke goes to the next row, where one from a rest pulls the phone's sheet down; and one across holds it, where a rest's goes to another bar.
      data-no-pull={stroke !== null || undefined}
      tabIndex={-1}
      // Keep focus off the step, and take it from any control that had it, so the editor's keys go to the editor.
      onMouseDown={(e) => {
        keepFocus(e)
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }}
      {...pointer}
      onClick={(e) => e.detail === 0 && onTap()}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex min-w-0 cursor-pointer touch-none items-center justify-center rounded-md font-mono text-base font-bold select-none [-webkit-touch-callout:none] ${
        phone ? 'h-12' : 'h-full'
      } ${stroke !== null && !held ? STROKE_FILL[stroke] : `border border-edge text-mute ${phone ? 'bg-bg' : 'bg-display hover:bg-hover'}`} ${
        selected ? `ring-2 ring-selection ring-offset-1 ${phone ? 'ring-offset-soft' : 'ring-offset-panel'}` : ''
      }`}
    >
      {heard && <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-1.5 h-[3px] rounded-full bg-accent" />}
      {stroke === null ? <span className="pointer-events-none size-1 rounded-full bg-mute/65" /> : held ? '–' : stroke}
    </button>
  )
}
