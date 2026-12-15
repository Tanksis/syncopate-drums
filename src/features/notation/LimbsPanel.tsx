import type { CSSProperties } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { Exercise, LimbLane, LimbLanes, LimbRow, LimbStep } from '@/core'
import { TICKS_PER_BEAT, countLabels, limbLanes, limbRows, limbStepAt, loopBars, meter, swingOn } from '@/core'
import { beatProgress, playhead } from '@/features/playback/engine'

/** A lane's colour, its drum's stroke blue (on the sheet, the light values in both modes). */
const DRUM_COLOUR: Record<LimbLane['drum'], string> = { ride: 'bg-ride', snare: 'bg-snare', kick: 'bg-kick', hihat: 'bg-hihat' }

const LIMB_NAME: Record<LimbLane['limb'], string> = { rightHand: 'Right hand', leftHand: 'Left hand', rightFoot: 'Right foot', leftFoot: 'Left foot' }

/** What plays a row: its limb, or both hands for a snare line with no cymbal to keep the right hand busy. */
const playedBy = (row: LimbRow, rows: readonly LimbRow[]) =>
  row.limb === 'leftHand' && !rows.some((other) => other.limb === 'rightHand') ? 'Both hands' : LIMB_NAME[row.limb]

/** How loud a hit is, by the size of its disc, in a share of its row; an accent is marked > as on the staff, too. */
const DISC: Record<Exclude<LimbStep, null>, string> = { accent: 'size-[calc(var(--row)*0.8)]', hit: 'size-[calc(var(--row)*0.58)]', soft: 'size-[calc(var(--row)*0.3)]' }

/** The heights the label column and every step's column share, so the rows line up. */
const HEAD = 'h-7'
const ROW = 'h-(--row)'

/**
 * The Limbs view's rows, under the written bar on the sheet (desktop only): what each limb plays in
 * the bar being played, to be read at a glance from the stool. A row per limb that plays anywhere in
 * the exercise, so none comes or goes between bars, and a column per step of the bar's grid under
 * its count, in a block per beat. A hit is a disc in its drum's colour, sized by how loud it is; an
 * empty step is only a speck. Hits that land together are joined by a line, like notes on a stem.
 * The step being played is one lit column. After the bar, the first beat of the bar that follows,
 * faded, so the turn of the bar can be read ahead. Stopped, it shows the bar playback starts from,
 * or where it paused.
 */
export function LimbsPanel() {
  const exercise = useAppStore((s) => s.editor.exercise)
  const paused = useAppStore((s) => (s.paused?.exerciseId === s.editor.exercise.id ? s.paused.position : undefined))
  const bars = useMemo(() => exercise.bars.map((_, bar) => limbLanes(exercise, bar)), [exercise])
  const rows = useMemo(() => limbRows(bars), [bars])
  const heard = useHeardStep(exercise, bars)
  const loop = loopBars(exercise.practice.loopRange, bars.length)
  const bar = Math.min(heard?.bar ?? (paused && paused.bar >= 0 ? paused.bar : loop.first), bars.length - 1)
  const next = bar >= loop.last ? loop.first : bar + 1
  const { compound } = meter(exercise.timeSignature)

  return (
    <section
      aria-label={`Limbs, bar ${bar + 1}`}
      className="border-t border-line bg-paper px-4 pt-2 pb-3 [--row:1.75rem] [@media(min-height:700px)]:[--row:2.25rem] [@media(min-height:900px)]:[--row:2.75rem]"
    >
      {rows.length === 0 ? (
        <p className="m-0 text-sm text-mute">Nothing is played in this exercise yet.</p>
      ) : (
        <>
          <ul className="sr-only">
            {rows.map((row) => (
              <li key={row.limb}>{`${row.label}, ${playedBy(row, rows).toLowerCase()}: ${spoken(row, bars[bar], compound)}`}</li>
            ))}
          </ul>
          <div aria-hidden className="flex gap-1.5">
            <div className="w-24 shrink-0">
              <div className={`${HEAD} flex items-center text-xs text-mute`}>Bar {bar + 1}</div>
              {rows.map((row) => (
                <div key={row.limb} className={`${ROW} flex flex-col justify-center`}>
                  <span className="text-sm/tight font-semibold text-ink">{row.label}</span>
                  <span className="hidden text-[11px]/tight text-mute [@media(min-height:700px)]:inline">{playedBy(row, rows)}</span>
                </div>
              ))}
            </div>
            {bars[bar].steps.map((_, beat) => (
              <Beat key={beat} rows={rows} lanes={bars[bar]} beat={beat} compound={compound} playing={heard?.step} />
            ))}
            <div className="relative ml-1 flex flex-1 border-l-2 border-edge pl-2">
              <span className={`${HEAD} absolute left-3.5 z-10 flex items-center text-xs text-mute`}>Next bar</span>
              <Beat rows={rows} lanes={bars[next]} beat={0} compound={compound} ahead />
            </div>
          </div>
        </>
      )}
    </section>
  )
}

/** The step, counted across the bar, that a beat starts on. */
const beatStart = (steps: readonly number[], beat: number) => steps.slice(0, beat).reduce((sum, n) => sum + n, 0)

/** One beat's block: a column per step, its count over a cell per row, the one `playing` lit. */
function Beat({ rows, lanes, beat, compound, playing, ahead = false }: {
  rows: LimbRow[]
  lanes: LimbLanes
  beat: number
  compound: boolean
  playing?: number
  /** The beat to read ahead, of the next bar: faded, its counts left out. */
  ahead?: boolean
}) {
  const count = lanes.steps[beat]
  const start = beatStart(lanes.steps, beat)
  return (
    <div className={`flex min-w-0 flex-1 rounded-md bg-display ${ahead ? 'opacity-45' : ''}`}>
      {countLabels(beat, count === 3, compound).map((label, i) => {
        const hits = rows.map((row) => lanes.lanes.find((lane) => lane.limb === row.limb)?.steps[start + i] ?? null)
        const first = hits.findIndex(Boolean)
        const last = hits.reduce((latest, hit, r) => (hit ? r : latest), -1)
        return (
          <div key={i} className={`relative min-w-0 flex-1 rounded-md ${start + i === playing ? 'bg-accent-tint inset-ring-2 inset-ring-selection' : ''}`}>
            <div className={`${HEAD} flex items-center justify-center font-mono ${i === 0 ? 'text-base font-bold text-ink' : 'text-[11px] text-mute'}`}>{!ahead && label}</div>
            {last > first && (
              <span
                className="absolute left-1/2 w-0.5 -translate-x-1/2 bg-ink/25"
                style={{ top: `calc(1.75rem + var(--row) * ${first + 0.5})`, height: `calc(var(--row) * ${last - first})` } as CSSProperties}
              />
            )}
            {rows.map((row, r) => {
              const hit = hits[r]
              return (
                <div key={row.limb} className={`${ROW} relative flex items-center justify-center`}>
                  {hit ? (
                    <span className={`flex items-center justify-center rounded-full font-mono text-base/none font-bold text-paper ${DRUM_COLOUR[row.drum]} ${DISC[hit]}`}>
                      {hit === 'accent' && '>'}
                    </span>
                  ) : (
                    <span className="size-1 rounded-full bg-edge/40" />
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/** A row's hits read out: "2 accented, 2 a soft, 4". */
function spoken(row: LimbRow, { steps, lanes }: LimbLanes, compound: boolean): string {
  const lane = lanes.find((l) => l.limb === row.limb)
  const hits = steps.flatMap((count, beat) =>
    countLabels(beat, count === 3, compound).flatMap((label, i) => {
      const hit = lane?.steps[beatStart(steps, beat) + i]
      if (!hit) return []
      return `${i === 0 ? label : `${beat + 1} ${label}`}${hit === 'accent' ? ' accented' : hit === 'soft' ? ' soft' : ''}`
    }),
  )
  return hits.join(', ') || 'nothing'
}

/**
 * The bar and step being heard while the exercise plays, read each frame; null when stopped and
 * during the count-in. It moves through every step, not only those with a hit: by the audio clock's
 * progress through the beat, and by the hits heard. A swung beat on sixteenths goes by its hits
 * alone, as its steps aren't even.
 */
function useHeardStep(exercise: Exercise, bars: LimbLanes[]): { bar: number; step: number } | null {
  const playing = useAppStore((s) => s.playing)
  const [heard, setHeard] = useState<{ bar: number; step: number } | null>(null)
  const latest = useRef({ exercise, bars })
  latest.current = { exercise, bars }
  useEffect(() => {
    if (!playing) return setHeard(null)
    let frame = requestAnimationFrame(function step() {
      const next = heardStep(latest.current.exercise, latest.current.bars)
      setHeard((last) => (last?.bar === next?.bar && last?.step === next?.step ? last : next))
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return heard
}

function heardStep({ practice, timeSignature }: Exercise, bars: LimbLanes[]): { bar: number; step: number } | null {
  const position = playhead()?.position
  const steps = position && bars[position.bar]?.steps
  if (!position || !steps) return null
  const struck = limbStepAt(steps, position.tick)
  const beat = Math.floor(position.tick / TICKS_PER_BEAT)
  const through = beatProgress(practice.bpm)
  const even = steps[beat] === 3 || !swingOn(practice) || meter(timeSignature).compound
  if (!through || !even || through.from.bar !== position.bar || through.from.tick !== beat * TICKS_PER_BEAT) return { bar: position.bar, step: struck }
  const reached = beatStart(steps, beat) + Math.min(steps[beat] - 1, Math.floor(through.progress * steps[beat]))
  return { bar: position.bar, step: Math.max(struck, reached) }
}
