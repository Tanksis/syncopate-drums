import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { MinusIcon, PlusIcon } from '@/components/icons'
import { loopBars, meter, positionLabel } from '@/core'
import { BpmStep } from './BpmStep'
import { playhead } from './engine'
import { BpmInput } from './TransportControls'

/** Shown while stopped, as wide as a position, so nothing moves when Play starts. */
const STOPPED = '– . – . –'

/**
 * The header's transport display: a recessed panel of figures in the mono face, each under a small
 * label. POSITION is where the drummer is (bar . beat . sixteenth, `positionLabel`), or where a
 * paused playback resumes; TEMPO the BPM, set here too (`TempoFigure`); METER the time signature, or LOOP the bars while a loop
 * range is set. Tabular figures in fixed widths, so nothing shifts as they change. `compact`, in the
 * Stand view, has no METER, and its TEMPO is only to read.
 */
export function TransportDisplay({ compact = false }: { compact?: boolean }) {
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const loop = loopRange && loopBars(loopRange, barCount)
  return (
    <div
      role="group"
      aria-label="Transport"
      className={`flex h-11 shrink-0 items-center rounded-md border border-line bg-display font-mono tabular-nums ${compact ? 'gap-3 px-2.5' : 'gap-2 px-1.5 min-[760px]:gap-5 min-[760px]:px-4'}`}
    >
      <Figure label="Position" className={compact ? 'w-[7.5rem] max-[680px]:w-24' : 'w-24 [word-spacing:-0.4em]'}>
        <Position />
      </Figure>
      {compact ? (
        <Figure label="Tempo" className="w-16">
          {bpm.toFixed(2)}
        </Figure>
      ) : (
        <TempoFigure />
      )}
      {compact ? null : loop ? (
        <Figure label="Loop" className="w-16">
          {loop.first === loop.last ? `${loop.first + 1}` : `${loop.first + 1}–${loop.last + 1}`}
        </Figure>
      ) : (
        <Figure label="Meter" className="w-16">
          {timeSignature}
        </Figure>
      )}
    </div>
  )
}

/** The − and + either side of the tempo; a window too narrow for them has only the number to type into. */
const stepClass = 'max-[960px]:hidden size-7 rounded-md border-edge bg-card text-ink hover:border-accent hover:text-accent [&>svg]:size-3.5'

/** TEMPO, with the BPM to type into between − and +, so it can be set with the settings closed. */
function TempoFigure() {
  return (
    <div role="group" aria-label="Tempo" className="flex items-center gap-1.5">
      <BpmStep step={-1} className={stepClass}>
        <MinusIcon />
      </BpmStep>
      <Figure label="Tempo" className="w-11 text-center">
        <BpmInput
          selectOnFocus
          title="Click to type a tempo"
          // With its margins it's as tall as the other figures' line, so their labels and digits line up.
          className="my-[3px] block h-5.5 w-full [appearance:textfield] rounded-none border-0 border-b border-dashed border-edge bg-transparent p-0 text-center hover:border-accent focus-visible:outline-offset-0 [&::-webkit-inner-spin-button]:appearance-none"
        />
      </Figure>
      <BpmStep step={1} className={stepClass}>
        <PlusIcon />
      </BpmStep>
    </div>
  )
}

/** A figure under its small label. */
export function Figure({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col leading-tight ${className}`}>
      <span className="text-[10px] tracking-wider text-mute uppercase">{label}</span>
      <span className="text-lg whitespace-nowrap text-ink">{children}</span>
    </div>
  )
}

/** The playback position, read from the playhead on every frame while playing. */
export function Position() {
  const playing = useAppStore((s) => s.playing)
  const paused = useAppStore((s) => (s.paused?.exerciseId === s.editor.exercise.id ? s.paused.position : undefined))
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const [label, setLabel] = useState(STOPPED)

  useEffect(() => {
    const barMeter = meter(timeSignature)
    if (!playing) {
      setLabel(paused ? positionLabel(paused, barMeter) : STOPPED)
      return
    }
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      // React skips the render while the label is unchanged, so this is cheap between notes.
      setLabel(head ? positionLabel(head.position, barMeter) : STOPPED)
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, paused, timeSignature])

  return (
    <span aria-label="Playback position" aria-live="off">
      {label}
    </span>
  )
}
