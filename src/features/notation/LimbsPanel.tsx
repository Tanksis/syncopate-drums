import { useAppStore } from '@/app/store'
import type { LimbLane } from '@/core'
import { limbLanes, limbStepAt, loopBars } from '@/core'
import { useHeardPosition } from '@/features/playback/useHeardBar'

/** A lane's colour, its drum's stroke blue (on the sheet, the light values in both modes). */
const DRUM_COLOUR: Record<LimbLane['drum'], { fill: string; ring: string }> = {
  ride: { fill: 'bg-ride border-ride', ring: 'border-ride' },
  snare: { fill: 'bg-snare border-snare', ring: 'border-snare' },
  kick: { fill: 'bg-kick border-kick', ring: 'border-kick' },
  hihat: { fill: 'bg-hihat border-hihat', ring: 'border-hihat' },
}

const LIMB_NAME: Record<LimbLane['limb'], string> = { rightHand: 'right hand', leftHand: 'left hand', rightFoot: 'right foot', leftFoot: 'left foot' }

/**
 * The Limbs view's rows, under the written bar on the sheet (desktop only): one row per limb that
 * plays in the bar being played (ride or hi-hat with the right hand, snare with the left, kick with
 * the right foot, hi-hat with the left), a box per step of the bar's grid grouped by beat, with the
 * beat numbers under. A hit is a filled box in its drum's colour, a soft hit an outlined one, and
 * the step being played is ringed in the selection blue. Stopped, it shows the bar playback starts
 * from, or where it paused.
 */
export function LimbsPanel() {
  const exercise = useAppStore((s) => s.editor.exercise)
  const paused = useAppStore((s) => (s.paused?.exerciseId === s.editor.exercise.id ? s.paused.position : undefined))
  const heard = useHeardPosition()
  const bar = heard?.bar ?? (paused && paused.bar >= 0 ? paused.bar : loopBars(exercise.practice.loopRange, exercise.bars.length).first)
  const { steps, lanes } = limbLanes(exercise, bar)
  const playingStep = heard ? limbStepAt(steps, heard.tick) : null
  const beatStarts = steps.map((_, beat) => steps.slice(0, beat).reduce((sum, n) => sum + n, 0))

  return (
    <section aria-label={`Limbs, bar ${bar + 1}`} className="flex flex-col gap-1 border-t border-line bg-paper px-4 pt-2 pb-3">
      <span className="text-[10px] tracking-wider text-mute uppercase">Limbs · bar {bar + 1}</span>
      {lanes.length === 0 && <p className="m-0 text-sm text-mute">Nothing is played in this bar.</p>}
      {lanes.map((lane) => (
        <div key={lane.limb} role="group" aria-label={`${lane.label}, ${LIMB_NAME[lane.limb]}`} className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-xs text-mute">{lane.label}</span>
          <div className="flex flex-1 gap-2.5">
            {steps.map((count, beat) => (
              <div key={beat} className="flex flex-1 gap-0.5">
                {Array.from({ length: count }, (_, i) => {
                  const step = beatStarts[beat] + i
                  const hit = lane.steps[step]
                  const look = hit === 'hit' ? DRUM_COLOUR[lane.drum].fill : hit === 'soft' ? `${DRUM_COLOUR[lane.drum].ring} bg-transparent` : 'border-line bg-transparent'
                  return (
                    <span
                      key={i}
                      aria-label={hit ? `Beat ${beat + 1}, step ${i + 1}: ${hit === 'soft' ? 'soft' : 'hit'}` : undefined}
                      className={`h-4 flex-1 rounded-sm border-2 ${look} ${step === playingStep ? 'outline-2 outline-offset-1 outline-selection' : ''}`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div aria-hidden className="flex items-center gap-3">
        <span className="w-20 shrink-0" />
        <div className="flex flex-1 gap-2.5">
          {steps.map((_, beat) => (
            <span key={beat} className="flex-1 text-center font-mono text-[11px] text-mute">
              {beat + 1}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
