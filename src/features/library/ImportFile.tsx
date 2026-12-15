import type { ChangeEvent, ReactNode } from 'react'
import { useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Dialog, DialogButton } from '@/components/Dialog'
import type { ImportChoice, ImportConflicts, InstrumentCounts, ParsedImport } from '@/core'
import { parseImport } from '@/core'
import { exerciseCount } from './exerciseCount'
import { importQuestion } from './importQuestion'

/** A file's exercises and the folders they're in, as read. */
type ReadImport = Extract<ParsedImport, { ok: true }>

const UNREADABLE = "The exercises saved on this device couldn't be read, so nothing was imported. Try again, or reload the app first."

/**
 * Import: `children` gets `pick`, which opens the file picker (call it in a click, as browsers
 * open one only from a user's gesture), and the picked JSON file's exercises go into the library.
 * When some are already there it asks once, with the count, whether to replace, keep both or skip
 * them, without Replace when it could replace none; a refused file says why, as does one that can't
 * be imported because storage can't be read. `onImported` hears how many exercises were taken for each instrument.
 */
export function ImportFile({
  onImported,
  children,
}: {
  onImported: (counts: InstrumentCounts) => void
  children: (pick: () => void) => ReactNode
}) {
  const importExercises = useAppStore((s) => s.importExercises)
  const importConflicts = useAppStore((s) => s.importConflicts)
  const picker = useRef<HTMLInputElement>(null)
  /** An import waiting on the conflict choice. */
  const [conflicting, setConflicting] = useState<(ReadImport & { conflicts: ImportConflicts }) | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)

  const unreadable = (error: unknown) => {
    console.error('Reading the stored exercises for an import failed', error)
    setRefusal(UNREADABLE)
  }

  const finish = async ({ exercises, folders }: ReadImport, choice: ImportChoice) => {
    // The question goes at once, so a second click can't import again.
    setConflicting(null)
    try {
      onImported(await importExercises(exercises, folders, choice))
    } catch (error) {
      unreadable(error)
    }
  }

  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Cleared, so picking the same file again still imports it.
    e.target.value = ''
    if (!file) return
    const parsed = parseImport(await file.text())
    if (!parsed.ok) return setRefusal(parsed.reason)
    try {
      const conflicts = await importConflicts(parsed.exercises)
      // With nothing in the library already, every choice imports the same.
      if (conflicts.total === 0) await finish(parsed, 'skip')
      else setConflicting({ ...parsed, conflicts })
    } catch (error) {
      unreadable(error)
    }
  }

  return (
    <>
      {children(() => picker.current?.click())}
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="Exercise file to import"
        onChange={read}
        className="hidden"
      />
      {conflicting && (
        <Dialog
          title={`${exerciseCount(conflicting.conflicts.total)} already in the library`}
          onCancel={() => setConflicting(null)}
          buttons={
            <>
              <DialogButton autoFocus onClick={() => setConflicting(null)}>
                Cancel
              </DialogButton>
              <DialogButton onClick={() => finish(conflicting, 'skip')}>Skip</DialogButton>
              <DialogButton onClick={() => finish(conflicting, 'keepBoth')}>Keep both</DialogButton>
              {conflicting.conflicts.replaceable > 0 && (
                <DialogButton danger onClick={() => finish(conflicting, 'replace')}>
                  Replace
                </DialogButton>
              )}
            </>
          }
        >
          {importQuestion(conflicting.conflicts, conflicting.exercises.length)}
        </Dialog>
      )}
      {refusal && (
        <Dialog
          title="Couldn't import the file"
          onCancel={() => setRefusal(null)}
          buttons={
            <DialogButton autoFocus onClick={() => setRefusal(null)}>
              OK
            </DialogButton>
          }
        >
          {refusal}
        </Dialog>
      )}
    </>
  )
}
