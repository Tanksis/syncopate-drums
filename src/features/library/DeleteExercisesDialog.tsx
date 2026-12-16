import { useAppStore } from '@/app/store'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import type { Exercise } from '@/core'
import { exerciseCount } from './exerciseCount'

/** Asks before deleting exercises for good, naming one or counting several. `onDeleted` hears once they're gone. */
export function DeleteExercisesDialog({ exercises, onDeleted, onCancel }: { exercises: Exercise[]; onDeleted: () => void; onCancel: () => void }) {
  const deleteExercises = useAppStore((s) => s.deleteExercises)
  return (
    <ConfirmDialog
      title={exercises.length === 1 ? `Delete “${exercises[0].name}”?` : `Delete ${exerciseCount(exercises.length)}?`}
      confirmLabel={`Delete ${exerciseCount(exercises.length)}`}
      onConfirm={() => {
        deleteExercises(exercises.map((e) => e.id))
        onDeleted()
      }}
      onCancel={onCancel}
    >
      This can't be undone.
    </ConfirmDialog>
  )
}
