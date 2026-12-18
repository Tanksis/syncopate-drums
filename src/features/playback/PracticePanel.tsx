import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { MinusIcon, PencilIcon, PlusIcon } from '@/components/icons'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { Popover } from '@/components/Popover'
import { loopBars, loopLabel } from '@/core'
import { BpmStep } from './BpmStep'
import { LoopPicker } from './LoopPicker'
import { PlayPauseButton } from './PlayPauseButton'
import { BpmInput, useClick } from './TransportControls'
import { PRESETS, usePresetPress, useTempoPresets } from './TempoPresets'

/**
 * The phone's transport on Practice, standing up: one panel (ADR 0023). Play, beside the
 * tempo in a display like the desktop's, over a strip of five cells: the tempo presets, Click and Loop,
 * each its name over its value. All of it is as low as a finger allows, 44 px a row, to leave the notation room. The desktop's position is left out, as it was too busy here.
 */
export function PracticePanel() {
  return (
    <div aria-label="Transport" role="toolbar" className={panelClass}>
      <div className="flex gap-1.5 p-1.5">
        <PlayPauseButton className="h-11 w-17" />
        <Tempo />
      </div>
      <div className="grid grid-cols-5 border-t border-line">
        <PresetCells />
        <ClickCell />
        <LoopCell />
      </div>
    </div>
  )
}

/**
 * The same panel with the phone sideways, as one row: Play, the tempo, then the strip. Edit (`onEdit`) sits beside it,
 * or Copy (`onCopy`) on a built-in exercise, as there's no header to hold them. It keeps clear of the camera and the home indicator.
 */
export function SidewaysPracticePanel({ onEdit, onCopy }: { onEdit?: () => void; onCopy?: () => void }) {
  return (
    <div className="flex shrink-0 gap-2 pr-[max(0.5rem,var(--safe-right))] max-[640px]:gap-1.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-2">
      <div aria-label="Transport" role="toolbar" className="flex min-w-0 flex-1 overflow-hidden rounded-xl bg-soft">
        <div className="flex min-w-0 flex-1 gap-1 p-0.5 max-[640px]:gap-0.5">
          <PlayPauseButton className="h-11 w-17 max-[640px]:w-11" />
          <Tempo stepClass="w-11!" />
        </div>
        <div className="grid w-1/2 shrink-0 grid-cols-5 [&>button]:h-12 max-[640px]:w-[57%] max-[640px]:[&>button]:pl-1.5 max-[640px]:[&>button]:tracking-tight">
          <PresetCells />
          <ClickCell />
          <LoopCell />
        </div>
      </div>
      {(onCopy ?? onEdit) && (
        <Button
          variant="primary"
          size="lg"
          aria-label={onCopy && 'Copy to Library'}
          title={onCopy && 'Copy to Library: make an editable copy'}
          onClick={onCopy ?? onEdit}
          className="h-12! border-transparent! text-[15px] max-[640px]:px-3!"
        >
          {!onCopy && <PencilIcon />}
          {onCopy ? 'Copy' : 'Edit'}
        </Button>
      )}
    </div>
  )
}

/** The tempo in a display like the desktop's, between − and +. */
function Tempo({ stepClass = '' }: { stepClass?: string }) {
  return (
    <div role="group" aria-label="Tempo" className="flex h-11 min-w-0 flex-1 items-center rounded-md bg-display font-mono tabular-nums">
      <BpmStep step={-1} className={`${panelStepClass} ${stepClass}`}>
        <MinusIcon />
      </BpmStep>
      {/* All of it is the number's, to tap. */}
      <label className="flex h-11 min-w-0 flex-1 cursor-text flex-col items-center justify-center leading-none">
        <span className="text-[10px] tracking-wider text-mute uppercase">Tempo</span>
        <BpmInput
          selectOnFocus
          className="block h-6 w-full [appearance:textfield] rounded-none border-0 bg-transparent p-0 text-center text-xl text-ink focus-visible:outline-offset-0 [&::-webkit-inner-spin-button]:appearance-none"
        />
      </label>
      <BpmStep step={1} className={`${panelStepClass} ${stepClass}`}>
        <PlusIcon />
      </BpmStep>
    </div>
  )
}

/** The phone's panel at the foot of Practice and the Metronome. */
export const panelClass = 'mx-2 mb-1 shrink-0 overflow-hidden rounded-xl bg-soft'

export const panelStepClass = 'h-11 w-14 rounded-md border-transparent bg-transparent text-ink active:text-accent [&>svg]:size-4'

/** A cell of the panel's strip. */
export const cellClass = 'flex h-11 min-w-0 cursor-pointer overflow-hidden touch-manipulation select-none flex-col justify-center border-0 border-l border-solid border-line pl-2.5 first:border-l-0 text-left font-mono tabular-nums [-webkit-touch-callout:none]'

/** A cell's small name over its value. */
export function CellFace({ name, value, lit = false }: { name: string; value: ReactNode; lit?: boolean }) {
  return (
    <>
      <span className={`text-[10px] tracking-wider uppercase ${lit ? 'text-ink' : 'text-mute'}`}>{name}</span>
      <span className={`flex items-center gap-1.5 text-[15px]/tight whitespace-nowrap ${lit ? 'font-semibold' : ''}`}>{value}</span>
    </>
  )
}

/** Slow, Normal and Goal, the one the tempo is at lit. A tap sets the tempo; a long press, then a drag sideways, sets it from there. */
function PresetCells() {
  const { presets, inUse } = useTempoPresets()
  const press = usePresetPress(presets)
  return PRESETS.map(({ preset, name, rule }) => (
    <button
      key={preset}
      type="button"
      aria-pressed={inUse === preset}
      title={`${rule}. Hold and drag to set the tempo.`}
      {...press(preset)}
      className={`${cellClass} touch-none! ${inUse === preset ? 'bg-select' : 'bg-transparent'} text-ink`}
    >
      <CellFace name={name} value={presets[preset]} lit={inUse === preset} />
    </button>
  ))
}

/** The click, on or off, with a lamp lit while it's on. */
function ClickCell() {
  const click = useClick()
  return (
    <button
      type="button"
      aria-label="Click"
      aria-pressed={click.on}
      title={click.title}
      onMouseDown={keepFocus}
      onClick={click.toggle}
      className={`${cellClass} bg-transparent ${click.on ? 'text-ink' : 'text-mute'}`}
    >
      <CellFace
        name="Click"
        value={
          <>
            <Lamp on={click.on} />
            {click.on ? 'On' : 'Off'}
          </>
        }
      />
    </button>
  )
}

/** A cell's lamp, lit while what it switches is on. */
export function Lamp({ on }: { on: boolean }) {
  return <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${on ? 'bg-accent' : 'border border-edge'}`} />
}

/** The bars that loop, in the loop's colour while some do; a tap opens the bar picker. */
function LoopCell() {
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const { first, last } = loopBars(loopRange, barCount)
  const bars = first === last ? `${first + 1}` : `${first + 1}–${last + 1}`
  return (
    <Popover
      label={`Loop: ${loopLabel(loopRange, barCount)}`}
      panelLabel="Loop"
      title="Choose the bars to loop"
      buttonClassName={`${cellClass} ${loopRange ? 'bg-loop-band text-loop-ink' : 'bg-transparent text-ink'}`}
      icon={<CellFace name="Loop" value={loopRange ? bars : 'All'} />}
    >
      <LoopPicker />
    </Popover>
  )
}
