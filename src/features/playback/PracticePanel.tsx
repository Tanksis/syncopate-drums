import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { MinusIcon, PlusIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import { Popover } from '@/components/Popover'
import { loopBars, loopLabel } from '@/core'
import { BpmStep } from './BpmStep'
import { LoopPicker } from './LoopPicker'
import { PlayPauseButton } from './TransportBar'
import { BpmInput, useClick } from './TransportControls'
import { Figure, Position } from './TransportDisplay'
import { PRESETS, usePresetPress, useTempoPresets } from './TempoPresets'

/**
 * The phone's transport on Practice, standing up: one panel (ADR 0023). Play, beside the desktop's
 * display with the position and the tempo, over a strip of five cells: the tempo presets, Click and
 * Loop, each its name over its value. Figures have fixed widths, so nothing shifts as they change.
 */
export function PracticePanel() {
  return (
    <div aria-label="Transport" role="toolbar" className="mx-2 mb-1 shrink-0 overflow-hidden rounded-xl bg-soft">
      <div className="flex gap-2 p-2">
        <PlayPauseButton className="h-13 w-19 max-[359px]:w-15" />
        <div className="flex h-13 min-w-0 flex-1 items-center justify-between rounded-md bg-display pl-3 font-mono tabular-nums max-[359px]:pl-2">
          <Figure label="Position" className="min-w-0 [word-spacing:-0.4em] max-[359px]:[&>span+span]:text-base/7">
            <Position />
          </Figure>
          <div role="group" aria-label="Tempo" className="flex shrink-0 items-center">
            <BpmStep step={-1} className={stepClass}>
              <MinusIcon />
            </BpmStep>
            {/* All of it is the number's, to tap. */}
            <label className="flex h-13 w-11 cursor-text flex-col items-center justify-center leading-tight">
              <span className="text-[10px] tracking-wider text-mute uppercase">Tempo</span>
              <BpmInput
                selectOnFocus
                className="my-[3px] block h-5.5 w-full [appearance:textfield] rounded-none border-0 bg-transparent p-0 text-center text-lg text-ink focus-visible:outline-offset-0 [&::-webkit-inner-spin-button]:appearance-none"
              />
            </label>
            <BpmStep step={1} className={stepClass}>
              <PlusIcon />
            </BpmStep>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-5 border-t border-line">
        <PresetCells />
        <ClickCell />
        <LoopCell />
      </div>
    </div>
  )
}

const stepClass = 'h-13 w-11 rounded-md border-transparent bg-transparent text-ink active:text-accent [&>svg]:size-4'

const cellClass = 'flex h-12 min-w-0 cursor-pointer overflow-hidden touch-manipulation select-none flex-col justify-center border-0 border-l border-solid border-line pl-2.5 first:border-l-0 text-left font-mono tabular-nums [-webkit-touch-callout:none]'

/** A cell's small name over its value. */
function CellFace({ name, value, lit = false }: { name: string; value: ReactNode; lit?: boolean }) {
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
            <span aria-hidden className={`size-1.5 rounded-full ${click.on ? 'bg-accent' : 'border border-edge'}`} />
            {click.on ? 'On' : 'Off'}
          </>
        }
      />
    </button>
  )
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
