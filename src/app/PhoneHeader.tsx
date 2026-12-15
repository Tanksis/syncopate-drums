import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { cleanRunsOf } from '@/app/store'
import { Button } from '@/components/Button'
import { ChevronIcon, PencilIcon, SettingsIcon, UndoIcon } from '@/components/icons'
import { bestCleanBpm, isBuiltIn, isKitExercise, rudimentList, tabListing } from '@/core'
import { CleanRunsSheet } from '@/features/playback/CleanRuns'

const RUDIMENTS = rudimentList()

/** Both headers, Practice's and editing's, are one height, so going into editing moves nothing under them. */
const headerClass = 'flex h-[calc(3.25rem+env(safe-area-inset-top))] shrink-0 items-center gap-1 border-b border-line bg-card px-1 pt-[env(safe-area-inset-top)]'

/**
 * Where the open exercise comes from, as its line under the name says it: the Library folder (the
 * book) it's filed in, the rudiment's PAS number, Example, or Rhythm.
 */
function useBook(): string {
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

/**
 * The phone's header on Practice: back to the exercises, the exercise's name (`name`, which renames
 * it) over a line with its book, time signature and best clean tempo (which opens the clean runs),
 * the Edit pencil (`onEdit`; Copy in its place on a built-in, `onCopy`), and settings. A darbuka copy
 * has no pencil until it can be edited (ticket 07), but its place is kept.
 */
export function PhonePracticeHeader({
  name,
  onBack,
  onEdit,
  onCopy,
  onSettings,
  settingsOpen,
}: {
  name: ReactNode
  onBack: () => void
  onEdit: () => void
  onCopy: () => void
  onSettings: () => void
  settingsOpen: boolean
}) {
  const id = useAppStore((s) => s.editor.exercise.id)
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const best = useAppStore((s) => bestCleanBpm(cleanRunsOf(s, s.editor.exercise)))
  const book = useBook()
  return (
    <header className={headerClass}>
      <HeaderButton label="Back to the exercises" onClick={onBack}>
        <span className="flex rotate-90">
          <ChevronIcon />
        </span>
      </HeaderButton>
      <div className="flex min-w-0 flex-1 flex-col items-center">
        <div className="flex w-full justify-center text-base font-semibold text-ink [&_button]:text-ink [&>span]:text-ink">{name}</div>
        <CleanRunsSheet>
          {(open) => (
            <button
              type="button"
              aria-label={`${book}, ${timeSignature}${best === undefined ? '' : `, best clean ${best} BPM`}. Clean runs`}
              onClick={open}
              className="flex max-w-full cursor-pointer touch-manipulation items-center gap-1.5 truncate border-0 bg-transparent px-1 text-xs text-mute"
            >
              <span className="truncate">{book}</span>
              <span aria-hidden>·</span>
              <span className="tabular-nums">{timeSignature}</span>
              {best !== undefined && (
                <>
                  <span aria-hidden>·</span>
                  <span className="text-accent tabular-nums">best {best}</span>
                </>
              )}
            </button>
          )}
        </CleanRunsSheet>
      </div>
      {isBuiltIn(id) ? (
        <Button size="md" aria-label="Copy to Library" title="Copy to Library: make an editable copy" onClick={onCopy} className="mr-1">
          Copy
        </Button>
      ) : (
        <HeaderButton label="Edit" onClick={onEdit} className={kit ? '' : 'invisible'}>
          <PencilIcon />
        </HeaderButton>
      )}
      <HeaderButton label="Open settings" expanded={settingsOpen} onClick={onSettings}>
        <SettingsIcon />
      </HeaderButton>
    </header>
  )
}

/** A header button, its icon drawn larger, big enough for a finger. */
function HeaderButton({
  label,
  expanded,
  onClick,
  className = '',
  children,
}: {
  label: string
  expanded?: boolean
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <Button variant="ghost" size="lg" icon aria-label={label} aria-expanded={expanded} onClick={onClick} className={`shrink-0 active:bg-hover ${className}`}>
      <span aria-hidden className="flex [&_svg]:size-5">
        {children}
      </span>
    </Button>
  )
}

/**
 * The phone's header while editing, held upright: Undo, the exercise's name (`name`), and Done,
 * which closes the editor.
 */
export function PhoneEditingHeader({ name, onDone }: { name: ReactNode; onDone: () => void }) {
  const canUndo = useAppStore((s) => s.editor.history.undo.length > 0)
  const dispatch = useAppStore((s) => s.dispatch)
  return (
    <header className={headerClass}>
      <Button variant="ghost" size="lg" icon aria-label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })} className="shrink-0 active:bg-hover">
        <span aria-hidden className="flex [&_svg]:size-5">
          <UndoIcon />
        </span>
      </Button>
      <div className="flex min-w-0 flex-1 justify-center text-base font-semibold text-ink [&_button]:text-ink">{name}</div>
      <Button variant="primary" size="lg" aria-label="Done editing" onClick={onDone} className="mr-1 shrink-0">
        Done
      </Button>
    </header>
  )
}
