import type { ReactNode } from 'react'
import { cleanRunsOf, useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { LeaveButton } from '@/components/LeaveButton'
import { PencilIcon, RedoIcon, SettingsIcon, UndoIcon } from '@/components/icons'
import { bestCleanBpm, isBuiltIn } from '@/core'
import { useBook } from '@/features/library/useBook'
import { CleanRunsSheet } from '@/features/playback/CleanRuns'

/** Both headers, Practice's and editing's, are one height, so going into editing moves nothing under them. */
const headerClass = 'flex h-[calc(3.25rem+env(safe-area-inset-top))] shrink-0 items-center gap-1 px-1 pt-[env(safe-area-inset-top)]'

/** Edit, or Copy in its place: filled but not blue, as Play is the screen's one blue button. */
const actionClass = 'mr-1 h-11 touch-manipulation border-transparent! text-[15px]'

/**
 * The name opens for renaming. The line under it shows the book, time signature and best clean
 * tempo, and opens the clean runs. Copy takes Edit's place on a built-in exercise.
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
        <Button variant="primary" size="md" aria-label="Copy to Library" title="Copy to Library: make an editable copy" onClick={onCopy} className={actionClass}>
          Copy
        </Button>
      ) : (
        <Button variant="primary" size="md" onClick={onEdit} className={actionClass}>
          <PencilIcon />
          Edit
        </Button>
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
  disabled,
  onClick,
  children,
}: {
  label: string
  expanded?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button variant="ghost" size="lg" icon aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} className="shrink-0 enabled:active:bg-hover">
      <span aria-hidden className="flex [&_svg]:size-5">
        {children}
      </span>
    </Button>
  )
}

/**
 * The phone's header while editing: a back arrow, which closes the editor, the exercise's name (`name`), and Undo and Redo.
 * Sideways it is lower, and the bar numbers (`bars`) sit between the name and Undo.
 */
export function PhoneEditingHeader({ name, bars, onBack }: { name: ReactNode; bars?: ReactNode; onBack: () => void }) {
  const canUndo = useAppStore((s) => s.editor.history.undo.length > 0)
  const canRedo = useAppStore((s) => s.editor.history.redo.length > 0)
  const dispatch = useAppStore((s) => s.dispatch)
  return (
    <header className={bars ? 'flex h-11 shrink-0 items-center gap-1 px-1' : headerClass}>
      <LeaveButton way="back" label="Back to Practice" onClick={onBack} />
      <div className={`flex min-w-0 text-base font-semibold text-ink [&_button]:text-ink ${bars ? 'max-w-40 shrink-0' : 'flex-1'}`}>{name}</div>
      {bars && <div className="min-w-0 flex-1">{bars}</div>}
      <HeaderButton label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })}>
        <UndoIcon />
      </HeaderButton>
      <HeaderButton label="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => dispatch({ type: 'redo' })}>
        <RedoIcon />
      </HeaderButton>
    </header>
  )
}
