import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { loopBars, meter, positionLabel } from '@/core'
import { playhead } from './engine'

/** Shown while stopped, as wide as a position, so nothing moves when Play starts. */
const STOPPED = '– . – . –'

/**
 * The header's transport display: a recessed panel of figures in the mono face, each under a small
 * label. POSITION is where the drummer is (bar . beat . sixteenth, `positionLabel`), or where a
 * paused playback resumes; TEMPO the BPM; METER the time signature, or LOOP the bars while a loop
 * range is set. Tabular figures in fixed widths, so nothing shifts as they change.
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
      <Figure label="Tempo" className="w-16">
        {bpm.toFixed(2)}
      </Figure>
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

function Figure({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col leading-tight ${className}`}>
      <span className="text-[10px] tracking-wider text-mute uppercase">{label}</span>
      <span className="text-lg whitespace-nowrap text-ink">{children}</span>
    </div>
  )
}

/** The playback position, read from the playhead on every frame while playing. */
function Position() {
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
