import type { DarbukaBar } from '@/core'
import { STROKE_NAME, countLabels } from '@/core'

/**
 * A darbuka line in words, for screen readers: each bar's strokes by name, after the count they're
 * struck on ("1 Dum, 1 a Tek, 2 & Tek"). The staff prints their letters (`drawExercise`).
 */
export function StrokesReadout({ bars }: { bars: readonly DarbukaBar[] }) {
  return (
    <ul aria-label="Strokes" className="sr-only">
      {bars.map((bar, b) => (
        <li key={b}>{`Bar ${b + 1}. ${spoken(bar)}`}</li>
      ))}
    </ul>
  )
}

function spoken({ attacks }: DarbukaBar): string {
  const strokes = attacks.map(({ stroke, position }) => {
    const beat = Math.floor(position / 4)
    const label = countLabels(beat, false, false)[position % 4]
    return `${position % 4 === 0 ? label : `${beat + 1} ${label}`} ${STROKE_NAME[stroke]}`
  })
  return strokes.join(', ') || 'Silent'
}
