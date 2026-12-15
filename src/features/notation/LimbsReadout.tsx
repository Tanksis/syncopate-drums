import type { LimbLanes, LimbRow } from '@/core'
import { countLabels, limbRows } from '@/core'

const LIMB_NAME: Record<LimbRow['limb'], string> = { rightHand: 'right hand', leftHand: 'left hand', rightFoot: 'right foot', leftFoot: 'left foot' }

/** What plays a row: its limb, or both hands for a snare line with no cymbal to keep the right hand busy. */
const playedBy = (row: LimbRow, rows: readonly LimbRow[]) =>
  row.limb === 'leftHand' && !rows.some((other) => other.limb === 'rightHand') ? 'both hands' : LIMB_NAME[row.limb]

/** The Limbs view in words, for screen readers: the rows themselves are drawn under the staff (`drawLimbs`). */
export function LimbsReadout({ bars, compound }: { bars: readonly LimbLanes[]; compound: boolean }) {
  const rows = limbRows(bars)
  if (rows.length === 0) return <p className="absolute bottom-3 left-4 m-0 text-sm text-mute">Nothing is played in this exercise yet.</p>
  return (
    <ul aria-label="Limbs" className="sr-only">
      {bars.map((bar, b) => (
        <li key={b}>{`Bar ${b + 1}. ${rows.map((row) => `${row.label}, ${playedBy(row, rows)}: ${spoken(row, bar, compound)}`).join('. ')}`}</li>
      ))}
    </ul>
  )
}

/** A row's hits read out: "2 accented, 2 a soft, 4". */
function spoken(row: LimbRow, { steps, lanes }: LimbLanes, compound: boolean): string {
  const lane = lanes.find((l) => l.limb === row.limb)
  const counts = steps.flatMap((count, beat) =>
    countLabels(beat, count === 3, compound).map((label, i) => (i === 0 ? label : `${beat + 1} ${label}`)),
  )
  const hits = counts.flatMap((count, step) => {
    const hit = lane?.steps[step]
    return hit ? [`${count}${hit === 'accent' ? ' accented' : hit === 'soft' ? ' soft' : ''}`] : []
  })
  return hits.join(', ') || 'nothing'
}
