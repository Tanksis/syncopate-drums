import type { ImportConflicts } from '@/core'
import { exerciseCount } from './exerciseCount'

/** Why an exercise you have can't be replaced, after "is" or "are". */
const CANNOT_REPLACE = 'for another instrument or from a newer version of the app'

/** What an import asks about the exercises already in the library, of the `fileCount` in its file. */
export function importQuestion({ total, replaceable }: ImportConflicts, fileCount: number): string {
  const they = total === 1 ? 'It' : 'They'
  const copies = (count: number) => (count === 1 ? 'copy' : 'copies')
  const asCopies = (count: number) => (count === 1 ? 'a copy' : 'copies')
  const others = fileCount - total
  const andOthers = others === 0 ? '' : others === 1 ? ' The other exercise is imported either way.' : ` The other ${others} exercises are imported either way.`

  if (replaceable === total) {
    return `${they} can replace the ${copies(total)} you have, be kept as ${asCopies(total)} alongside, or be skipped.${andOthers}`
  }
  if (replaceable === 0) {
    return `${they} can be kept as ${asCopies(total)} alongside, or be skipped. ${they} can't replace the ${copies(total)} you have, which ${total === 1 ? 'is' : 'are'} ${CANNOT_REPLACE}.${andOthers}`
  }
  const kept = total - replaceable
  return [
    `${replaceable} can replace the ${copies(replaceable)} you have.`,
    `The other ${kept === 1 ? 'one' : kept} can't, because yours ${kept === 1 ? 'is' : 'are'} ${CANNOT_REPLACE}, so Replace keeps ${kept === 1 ? 'it' : 'them'} as ${asCopies(kept)}.`,
    `They can also ${total === 2 ? 'both' : 'all'} be kept as copies alongside, or be skipped.`,
    // Not "the other", which are the ones it can't replace here.
    ...(others > 0 ? [`The rest of the file, ${exerciseCount(others)}, is imported either way.`] : []),
  ].join(' ')
}
