import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { barRange, selectedBars } from '@/core'

/** The inspector's Duplicate, Copy, Paste over and Delete, for the bar being edited or the selected bars, on either instrument. */
export function BarButtons() {
  const editor = useAppStore((s) => s.editor)
  const dispatch = useAppStore((s) => s.dispatch)
  const { first, last } = selectedBars(editor)
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size="sm" onClick={() => dispatch({ type: 'duplicateBar' })} title="Duplicate the bar (Ctrl+D)">
        Duplicate
      </Button>
      <Button size="sm" onClick={() => dispatch({ type: 'copyBars' })} title={`Copy ${barRange(first, last)} (Ctrl+C)`}>
        Copy
      </Button>
      <Button size="sm" disabled={editor.clipboard === null} onClick={() => dispatch({ type: 'pasteBars' })} title="Paste over from this bar (Ctrl+V)">
        Paste over
      </Button>
      <Button
        size="sm"
        className="text-danger! enabled:hover:border-danger!"
        disabled={editor.exercise.bars.length === 1}
        onClick={() => dispatch({ type: 'deleteBar' })}
        title={`Delete ${barRange(first, last)} (Ctrl+Backspace)`}
      >
        Delete
      </Button>
    </div>
  )
}
