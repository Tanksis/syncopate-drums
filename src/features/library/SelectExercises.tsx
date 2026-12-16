import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import type { Exercise, ExerciseInstrument } from '@/core'
import { filterCards, foldersByName } from '@/core'
import { ExerciseList, ExerciseRow } from '@/features/library/LibraryRows'
import { currentFilters, homeSession } from '@/features/library/homeSession'
import { DeleteExercisesDialog } from './DeleteExercisesDialog'
import { downloadExport } from './download'

/** An action at the foot, as tall as the tab bar it lies over. */
const actionClass = 'h-15 min-w-0 rounded-none! px-0! text-sm!'

/**
 * Home while the drummer selects exercises (Select… in ⋯): the Library's rows, as they were
 * filtered, with a box each. A tap anywhere on a row ticks it. The header counts them, and the
 * actions take the tab bar's place. An action, or Cancel, goes back to Home (`onDone`).
 */
export function SelectExercises({ instrument, onDone }: { instrument: ExerciseInstrument; onDone: () => void }) {
  const library = useAppStore((s) => s.library)
  const folders = useAppStore((s) => s.folders)
  const moveToFolder = useAppStore((s) => s.moveToFolder)
  const duplicateExercises = useAppStore((s) => s.duplicateExercises)
  const listed = filterCards(
    library.filter((e) => e.instrument === instrument),
    currentFilters(homeSession[instrument].filters, folders),
  )
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set())
  const selected = listed.filter((e) => ids.has(e.id))
  const none = selected.length === 0
  const [toDelete, setToDelete] = useState<Exercise[] | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  // The menu that led here has gone, so a screen reader starts from what took its place.
  useEffect(() => heading.current?.focus(), [])

  const toggle = (id: string) =>
    setIds((before) => {
      const next = new Set(before)
      if (!next.delete(id)) next.add(id)
      return next
    })
  /** Does something with the ticked exercises, then goes back to Home. */
  const act = (action: (ids: string[]) => void) => {
    action(selected.map((e) => e.id))
    onDone()
  }

  return (
    <aside aria-label="Select exercises" className="flex min-h-0 w-full flex-col [&_dialog_button]:min-h-11">
      <header className="flex h-13 shrink-0 items-center gap-1 pr-1.5 pl-3.5">
        <h1 ref={heading} tabIndex={-1} aria-live="polite" className="mr-auto text-base font-semibold outline-none">
          {none ? 'Select exercises' : `${selected.length} selected`}
        </h1>
        <Button variant="ghost" size="lg" onClick={onDone} className="text-accent!">
          Cancel
        </Button>
      </header>
      <div className="min-h-0 flex-1 touch-pan-y overflow-x-hidden overflow-y-auto px-2 py-2.5 [mask-image:linear-gradient(to_top,transparent,black_1.5rem)] pb-6">
        <ExerciseList label="Library">
          {listed.map((exercise) => (
            <ExerciseRow key={exercise.id} exercise={exercise} runs={exercise.cleanRuns} selected={ids.has(exercise.id)} onTap={() => toggle(exercise.id)} />
          ))}
        </ExerciseList>
      </div>
      <div role="group" aria-label="With the selected exercises" className="grid shrink-0 grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        <select
          aria-label="Move the selected exercises to a folder"
          disabled={none}
          value=""
          onChange={(e) => act((moved) => moveToFolder(moved, e.target.value === 'none' ? null : e.target.value))}
          className="h-15 min-w-0 cursor-pointer touch-manipulation appearance-none bg-transparent text-center text-sm font-semibold text-ink [text-align-last:center] disabled:cursor-default disabled:opacity-40 [&>option]:bg-card"
        >
          <option value="" disabled>
            Move to…
          </option>
          <option value="none">No folder</option>
          {foldersByName(folders).map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </select>
        <Button variant="ghost" size="lg" disabled={none} onClick={() => act(duplicateExercises)} className={`${actionClass} text-ink!`}>
          Duplicate
        </Button>
        <Button variant="ghost" size="lg" disabled={none} onClick={() => act(() => downloadExport(selected, folders))} className={`${actionClass} text-ink!`}>
          Export
        </Button>
        <Button variant="ghost" size="lg" disabled={none} onClick={() => setToDelete(selected)} className={`${actionClass} text-danger!`}>
          Delete
        </Button>
      </div>
      {toDelete && <DeleteExercisesDialog exercises={toDelete} onDeleted={onDone} onCancel={() => setToDelete(null)} />}
    </aside>
  )
}
