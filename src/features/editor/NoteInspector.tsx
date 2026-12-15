import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { Segmented } from '@/components/Segmented'
import { MinusIcon, PlusIcon } from '@/components/icons'
import type { HandChoice, Mark } from '@/core'
import { ROWS, barRange, canTieOverBarline, editorBeatViews, marksAt, meter, selectedNoteInfo } from '@/core'

/** The marks that share a field, each field's options in order: the first, None or Normal, is no mark. */
export const MARK_FIELDS: readonly { name: string; none: string; marks: readonly { mark: Mark; label: string }[] }[] = [
  { name: 'Dynamic', none: 'Normal', marks: [{ mark: 'accent', label: 'Accent' }, { mark: 'ghost', label: 'Ghost' }] },
  { name: 'Grace', none: 'None', marks: [{ mark: 'flam', label: 'Flam' }, { mark: 'drag', label: 'Drag' }] },
  { name: 'Roll', none: 'None', marks: [{ mark: 'double', label: 'Double' }, { mark: 'buzz', label: 'Buzz' }] },
]

/**
 * The top of the inspector while editing (ADR 0020): the selected note, named by its row and
 * place, with its fields (Hand, Dynamic, Grace, Roll, Hold; a kick has only Hold), then the bar
 * being edited: each beat's grid, the tie over the barline into it, and its actions. With nothing
 * selected, it says how to select a note.
 */
export function NoteInspector() {
  return (
    <div className="flex flex-col gap-1 border-b border-line pb-2">
      <SelectedNote />
      <BarSection />
    </div>
  )
}

function SelectedNote() {
  const editor = useAppStore((s) => s.editor)
  const dispatch = useAppStore((s) => s.dispatch)
  const info = selectedNoteInfo(editor)
  const selection = editor.noteSelection
  if (!info || !selection) {
    return (
      <section aria-label="Selected note" className="px-1 py-2">
        <h2 className="m-0 text-[13px] font-semibold text-ink">Note</h2>
        <p className="m-0 mt-1 text-sm text-mute">Click a hit to select it. Click it again to remove it.</p>
      </section>
    )
  }
  const marks = marksAt(editor, selection)
  const snare = selection.row === 'snare'
  const hand = info.hand
  const handValue: HandChoice = hand?.override ?? 'auto'
  return (
    <section aria-label="Selected note" className="flex flex-col gap-2 px-1 py-2">
      <div className="flex flex-col">
        <span className="text-[10px] tracking-wider text-mute uppercase">Selected note</span>
        <h2 className="m-0 text-[13px] font-semibold text-ink">{info.label}</h2>
      </div>
      {hand && (
        <Field name="Hand">
          <Segmented
            label="Hand"
            small
            fill
            options={[
              { value: 'auto' as const, label: `Auto (${hand.computed})`, title: 'The hand the sticking gives it' },
              { value: 'R' as const, label: 'R' },
              { value: 'L' as const, label: 'L' },
            ]}
            value={handValue}
            onChange={(choice) => dispatch({ type: 'setHand', hand: choice })}
          />
        </Field>
      )}
      {snare &&
        MARK_FIELDS.map((field) => {
          const on = field.marks.find((m) => marks.includes(m.mark))?.mark ?? 'none'
          return (
            <Field key={field.name} name={field.name}>
              <Segmented
                label={field.name}
                small
                fill
                options={[{ value: 'none' as const, label: field.none }, ...field.marks.map((m) => ({ value: m.mark, label: m.label }))]}
                value={on}
                // A mark toggles: picking another replaces the one on; picking None takes it off.
                onChange={(next) => dispatch({ type: 'toggleMark', mark: next === 'none' ? (on as Mark) : next, ...selection })}
              />
            </Field>
          )
        })}
      <Field name="Hold">
        <div className="flex items-center gap-2">
          <Button size="sm" icon aria-label="Shorter" title="Shorter by a grid position" disabled={!info.canShorten} onClick={() => dispatch({ type: 'changeHold', by: -1 })}>
            <MinusIcon />
          </Button>
          <span className="min-w-24 text-center font-mono text-sm text-ink tabular-nums">{info.holdLabel}</span>
          <Button size="sm" icon aria-label="Longer" title="Longer by a grid position" disabled={!info.canLengthen} onClick={() => dispatch({ type: 'changeHold', by: 1 })}>
            <PlusIcon />
          </Button>
        </div>
      </Field>
    </section>
  )
}

/** The bar being edited: each beat's grid, the ties over the barline into it, and its actions. */
function BarSection() {
  const editor = useAppStore((s) => s.editor)
  const dispatch = useAppStore((s) => s.dispatch)
  const bar = editor.cursor.bar
  const beats = editorBeatViews(editor)[bar] ?? []
  const { compound } = meter(editor.exercise.timeSignature)
  const ties = ROWS.filter((row) => canTieOverBarline(editor, bar, row))
  const { first, last } = editor.selection ?? { first: bar, last: bar }
  return (
    <section aria-label={`Bar ${bar + 1}`} className="flex flex-col gap-2 px-1 py-2">
      <h2 className="m-0 text-[13px] font-semibold text-ink">Bar {bar + 1}</h2>
      {!compound && (
        <Field name="Grid">
          <div className="flex flex-col gap-1">
            {beats.map((view, beat) => (
              <div key={beat} className="flex items-center gap-2">
                <span className="w-12 text-xs text-mute">Beat {beat + 1}</span>
                <Segmented
                  label={`Beat ${beat + 1} grid`}
                  small
                  fill
                  options={[
                    { value: false, label: '16ths' },
                    { value: true, label: 'Triplets' },
                  ]}
                  value={view.triplet}
                  onChange={(triplet) => dispatch({ type: 'setBeatGrid', bar, beat, triplet })}
                  className="flex-1"
                />
              </div>
            ))}
          </div>
        </Field>
      )}
      {ties.map((row) => (
        <label key={row} className="flex items-center justify-between gap-2 text-sm text-mute">
          Tie the {row} in over the barline
          <input
            type="checkbox"
            checked={beats[0]?.[row].tiedInto ?? false}
            onChange={() => dispatch({ type: 'tieOverBarline', bar, row })}
            className="size-4 accent-[var(--selection)]"
          />
        </label>
      ))}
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
          variant="danger"
          disabled={editor.exercise.bars.length === 1}
          onClick={() => dispatch({ type: 'deleteBar' })}
          title={`Delete ${barRange(first, last)} (Ctrl+Backspace)`}
        >
          Delete
        </Button>
      </div>
    </section>
  )
}

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-mute">{name}</span>
      {children}
    </div>
  )
}
