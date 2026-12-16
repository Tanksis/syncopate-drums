import type { ReactNode } from 'react'
import { cleanRunsOf, useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { PencilIcon, SettingsIcon, UndoIcon } from '@/components/icons'
import { bestCleanBpm, isBuiltIn } from '@/core'
import { useBook } from '@/features/library/useBook'
import { CleanRunsSheet } from '@/features/playback/CleanRuns'

/** Both headers, Practice's and editing's, are one height, so going into editing moves nothing under them. */
const headerClass = 'flex h-[calc(3.25rem+env(safe-area-inset-top))] shrink-0 items-center gap-1 border-b border-line bg-card px-1 pt-[env(safe-area-inset-top)]'

/**
 * The name opens for renaming. The line under it shows the book, time signature and best clean
 * tempo, and opens the clean runs. Copy takes the pencil's place on a built-in exercise.
 */
export function PhonePracticeHeader({
  name,
  onEdit,
  onCopy,
  onSettings,
  settingsOpen,
}: {
  name: ReactNode
  onEdit: () => void
  onCopy: () => void
  onSettings: () => void
  settingsOpen: boolean
}) {
  const id = useAppStore((s) => s.editor.exercise.id)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const best = useAppStore((s) => bestCleanBpm(cleanRunsOf(s, s.editor.exercise)))
  const book = useBook()
  return (
    <header className={headerClass}>
      <div className="flex min-w-0 flex-1 flex-col items-start pl-2">
        <div className="flex w-full text-base font-semibold text-ink [&_button]:text-ink [&>span]:text-ink">{name}</div>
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
        <HeaderButton label="Edit" onClick={onEdit}>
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
