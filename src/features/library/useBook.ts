import { useAppStore } from '@/app/store'
import { rudimentList, tabListing } from '@/core'

const RUDIMENTS = rudimentList()

/**
 * Where the open exercise comes from, as its line under the name says it: the Library folder (the
 * book) it's filed in, the rudiment's PAS number, Example, or Rhythm.
 */
export function useBook(): string {
  const { id, folderId } = useAppStore((s) => s.editor.exercise)
  const folder = useAppStore((s) => s.folders.find((f) => f.id === folderId))
  const listing = tabListing(id)
  if (listing === 'examples') return 'Example'
  if (listing === 'rhythms') return 'Rhythm'
  if (listing === 'rudiments') {
    const rudiment = RUDIMENTS.find((r) => r.id === id)
    return rudiment ? `PAS ${rudiment.number}` : 'Rudiment'
  }
  return folder?.name ?? 'Library'
}
