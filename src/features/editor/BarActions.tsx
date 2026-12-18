import type { ReactNode } from 'react'
import { useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button, buttonClass } from '@/components/Button'
import { Menu } from '@/components/Menu'
import { PatternDialog } from '@/components/PatternDialog'
import { RedoIcon, TrashIcon, UndoIcon } from '@/components/icons'
import { barRange, isBuiltIn, isKitEditor, selectedBars } from '@/core'

/**
 * Undo, redo and the bar menu, for editing without the keyboard. The menu's items are the bar keys'
 * commands, so they act on the cursor bar, or on the bars Shift+arrows selected. A built-in exercise, which
 * can't be changed, has none of them. `large`, the phone's, at the foot of its editor sheet: a bin, which deletes the bars as the
 * menu's last item does, and the menu, quiet buttons without a border, big enough for a finger, with Undo and Redo in the header.
 */
export function BarActions({ large = false }: { large?: boolean }) {
  const editor = useAppStore((s) => s.editor)
  const dispatch = useAppStore((s) => s.dispatch)
  // The bar "Fill with pattern…" fills, kept from when the dialog opened; null while it's closed.
  const [filling, setFilling] = useState<number | null>(null)
  if (isBuiltIn(editor.exercise.id)) return null
  const { first, last } = selectedBars(editor)
  const kit = isKitEditor(editor)
  const { bar } = editor.cursor
  const cursorBar = `bar ${bar + 1}`
  const bars = barRange(first, last)
  // A paste writes the whole clipboard from the cursor bar on, up to the end of the exercise.
  const pasted = barRange(bar, Math.min(bar + (editor.clipboard?.bars.length ?? 1), editor.exercise.bars.length) - 1)
  const deleteBars = { label: `Delete ${bars}`, disabled: editor.exercise.bars.length === 1, onSelect: () => dispatch({ type: 'deleteBar' }) }
  return (
    <div className={`flex items-center ${large ? '' : 'gap-1'}`}>
      {!large && (
        <>
          <HistoryButton label="Undo (Ctrl+Z)" disabled={editor.history.undo.length === 0} onClick={() => dispatch({ type: 'undo' })}>
            <UndoIcon />
          </HistoryButton>
          <HistoryButton label="Redo (Ctrl+Shift+Z)" disabled={editor.history.redo.length === 0} onClick={() => dispatch({ type: 'redo' })}>
            <RedoIcon />
          </HistoryButton>
        </>
      )}
      {large && (
        <Button variant="ghost" size="lg" icon aria-label={deleteBars.label} title={deleteBars.label} disabled={deleteBars.disabled} onClick={deleteBars.onSelect} className="text-ink!">
          <span aria-hidden className="flex [&>svg]:size-5">
            <TrashIcon />
          </span>
        </Button>
      )}
      <Menu
        label="Bar menu"
        large={large}
        buttonClassName={large ? `${buttonClass({ variant: 'ghost', size: 'lg', icon: true })} text-ink!` : undefined}
        items={[
          { label: `Add a bar after ${cursorBar}`, onSelect: () => dispatch({ type: 'addBar' }) },
          { label: `Duplicate ${cursorBar}`, onSelect: () => dispatch({ type: 'duplicateBar' }) },
          { label: `Copy ${bars}`, onSelect: () => dispatch({ type: 'copyBars' }) },
          // On the desktop the bar editor's toolbar fills the bar and puts kicks in its gaps.
          ...(large && kit
            ? [
                { label: `Fill ${cursorBar} with pattern…`, onSelect: () => setFilling(bar) },
                { label: `Kicks in the gaps: ${cursorBar}`, onSelect: () => dispatch({ type: 'kicksInGaps', bar }) },
              ]
            : []),
          ...(kit
            ? [{ label: 'Kicks in the gaps: every bar', onSelect: () => dispatch({ type: 'kicksInGaps', bar: 'all' }) }]
            : [{ label: `Clear ${cursorBar}`, disabled: editor.exercise.bars[bar].attacks.length === 0, onSelect: () => dispatch({ type: 'clearBar' }) }]),
          {
            label: `Paste over ${pasted}`,
            disabled: editor.clipboard === null,
            onSelect: () => dispatch({ type: 'pasteBars' }),
          },
          deleteBars,
        ]}
      />
      {filling !== null && (
        <PatternDialog
          title={`Fill bar ${filling + 1} with a pattern`}
          submitLabel="Fill"
          onCancel={() => setFilling(null)}
          onSubmit={({ steps, grid }) => {
            dispatch({ type: 'fillPattern', bar: filling, pattern: steps, grid })
            setFilling(null)
          }}
        />
      )}
    </div>
  )
}


/** The desktop's Undo or Redo, greyed out when there's nothing to take back or redo. */
function HistoryButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      icon
      aria-label={label}
      title={label}
      disabled={disabled}
      tabIndex={-1}
      onClick={onClick}
    >
      <span aria-hidden className="flex [&>svg]:size-3.5">
        {children}
      </span>
    </Button>
  )
}
