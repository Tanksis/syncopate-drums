import type { ExerciseInstrument, InstrumentCounts } from '@/core'
import { INSTRUMENTS, INSTRUMENT_NAME } from '@/core'
import { exerciseCount } from './exerciseCount'

/** "2 for Drum kit and 1 for Darbuka", without an instrument that has none. */
const forEach = (counts: InstrumentCounts) =>
  INSTRUMENTS.flatMap((i) => (counts[i] > 0 ? [`${counts[i]} for ${INSTRUMENT_NAME[i]}`] : [])).join(' and ')

const total = (counts: InstrumentCounts) => counts['drum-kit'] + counts.darbuka

/** What an import took, with `open` the instrument that's open: it names them once the darbuka comes into it. */
export function importedMessage(counts: InstrumentCounts, open: ExerciseInstrument): string {
  if (total(counts) === 0) return 'Nothing new imported.'
  if (open === 'drum-kit' && counts.darbuka === 0) return `Imported ${exerciseCount(total(counts))}.`
  return `Imported ${forEach(counts)}.`
}

/** What becomes of a folder's exercises when it's deleted, for both instruments, as they share the folders. */
export function deleteFolderMessage(counts: InstrumentCounts): string {
  const all = total(counts)
  if (all === 0) return 'It’s empty.'
  const which = counts.darbuka === 0 ? '' : counts['drum-kit'] === 0 ? ` for ${INSTRUMENT_NAME.darbuka}` : `, ${forEach(counts)},`
  return `Its ${exerciseCount(all)}${which} ${all === 1 ? 'is' : 'are'} kept, moved out of the folder.`
}
