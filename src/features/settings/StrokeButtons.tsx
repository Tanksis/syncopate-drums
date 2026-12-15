import { useId } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import type { DarbukaStroke } from '@/core'
import { DARBUKA_STROKES, STROKE_NAME, strokeHand } from '@/core'
import { hearStroke } from '@/features/playback/transport'

/** Each stroke's letter on its own colour, and where on the darbuka it's struck. */
const LOOK: Record<DarbukaStroke, { letter: string; place: string }> = {
  D: { letter: 'bg-kick text-paper', place: 'Centre' },
  T: { letter: 'bg-snare text-on-accent', place: 'Rim' },
  K: { letter: 'bg-hihat text-on-accent', place: 'Rim' },
}

/**
 * The darbuka's three strokes, each a button to hear it, with where it's struck and the hand that
 * plays it, which changes with the lead. The line under them says why they're silent when they are:
 * it's always there, so nothing moves. `large`, on a phone, they are finger-sized.
 */
export function StrokeButtons({ large = false }: { large?: boolean }) {
  const lead = useAppStore((s) => s.editor.exercise.leadHand)
  const hint = useAppStore((s) => {
    if (s.device.exerciseMuted) return 'Muted in the Mix, so these are silent.'
    if (s.device.exerciseVolume === 0) return 'At 0% in the Mix, so these are silent.'
    if (s.playing || s.metronomePlaying) return 'Silent while something plays.'
    return large ? 'Tap a stroke to hear it.' : 'Click a stroke to hear it.'
  })
  const hintId = useId()
  return (
    <div role="group" aria-label="Strokes" aria-describedby={hintId} className={`flex flex-col ${large ? 'gap-2' : 'gap-1'}`}>
      {DARBUKA_STROKES.map((stroke) => (
        <button
          key={stroke}
          type="button"
          onMouseDown={keepFocus}
          onClick={() => hearStroke(stroke)}
          className={`flex cursor-pointer items-center gap-2 rounded-md text-left text-ink hover:bg-hover ${
            large ? 'min-h-12 border border-edge bg-card px-3 active:border-accent' : 'min-h-9 border-0 bg-transparent px-1 text-sm'
          }`}
        >
          <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-sm font-mono font-bold ${LOOK[stroke].letter}`}>
            {stroke}
          </span>
          <span className="font-semibold">{STROKE_NAME[stroke]}</span>
          <span className={`ml-auto text-mute ${large ? 'text-sm' : 'pr-2 text-xs'}`}>
            {LOOK[stroke].place} · {strokeHand(stroke, lead) === 'R' ? 'right hand' : 'left hand'}
          </span>
        </button>
      ))}
      <p id={hintId} className={`m-0 text-mute ${large ? 'text-sm' : 'px-1 text-xs'}`}>
        {hint}
      </p>
    </div>
  )
}
