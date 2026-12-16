import type { ReactNode } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { Segmented } from '@/components/Segmented'
import { TrashIcon } from '@/components/icons'
import { useSwipe } from '@/components/useSwipe'
import type { HandChoice, Mark } from '@/core'
import { marksAt, selectedNoteInfo } from '@/core'
import { MARK_FIELDS } from './NoteInspector'

/** The fields the phone's sheet has room for: the hand, then Dynamic and Grace. */
const PHONE_FIELDS = MARK_FIELDS.filter((field) => field.name === 'Dynamic' || field.name === 'Grace')

/** Each choice tall enough for a finger. */
const fingerSized = '[&>button]:h-10 [&>button]:text-[15px]'

/**
 * The phone's selected-note sheet (ADR 0020), at the editor sheet's foot in place of its row of
 * actions while a note is selected: the note's name and Delete, then Hand (a kick has none),
 * Dynamic and Grace (the snare's). A swipe down, or Done, deselects the note and puts the row back.
 */
export function NoteSheet() {
  const editor = useAppStore(kitEditor)
  const dispatch = useAppStore((s) => s.dispatch)
  const deselect = () => dispatch({ type: 'selectNote', at: null })
  const swipe = useSwipe({ down: deselect })
  const info = selectedNoteInfo(editor)
  const selection = editor.noteSelection
  if (!info || !selection) return null
  const marks = marksAt(editor, selection)
  const hand = info.hand
  return (
    <section
      aria-label="Selected note"
      {...swipe.props}
      style={{ transform: `translateY(${Math.max(0, swipe.offset.y)}px)` }}
      className="flex shrink-0 touch-pan-x flex-col gap-2 rounded-t-xl border-t border-line bg-card px-3 pt-1 pb-[max(0.5rem,calc(env(safe-area-inset-bottom)-1rem))] shadow-[0_-4px_12px_color-mix(in_srgb,var(--shade)_8%,transparent)]"
    >
      <span aria-hidden className="mx-auto h-1 w-10 rounded-full bg-edge/60" />
      <div className="flex items-center gap-2">
        <h2 className="m-0 min-w-0 flex-1 truncate text-base font-semibold text-ink">{info.label}</h2>
        <Button size="lg" onClick={() => dispatch({ type: 'deleteNote' })} className="gap-1.5 active:border-danger active:text-danger">
          <TrashIcon />
          Delete
        </Button>
        <Button size="lg" variant="ghost" onClick={deselect}>
          Done
        </Button>
      </div>
      {hand && (
        <Field name="Hand">
          <Segmented
            label="Hand"
            fill
            options={[
              { value: 'auto' as const, label: `Auto (${hand.computed})`, title: 'The hand the sticking gives it' },
              { value: 'R' as const, label: 'R' },
              { value: 'L' as const, label: 'L' },
            ]}
            value={(hand.override ?? 'auto') as HandChoice}
            onChange={(choice) => dispatch({ type: 'setHand', hand: choice })}
            className={fingerSized}
          />
        </Field>
      )}
      {selection.row === 'snare' &&
        PHONE_FIELDS.map((field) => {
          const on = field.marks.find((m) => marks.includes(m.mark))?.mark ?? 'none'
          return (
            <Field key={field.name} name={field.name}>
              <Segmented
                label={field.name}
                fill
                options={[{ value: 'none' as const, label: field.none }, ...field.marks.map((m) => ({ value: m.mark, label: m.label }))]}
                value={on}
                // A mark toggles: picking another replaces the one on; picking None takes it off.
                onChange={(next) => dispatch({ type: 'toggleMark', mark: next === 'none' ? (on as Mark) : next, ...selection })}
                className={fingerSized}
              />
            </Field>
          )
        })}
    </section>
  )
}

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
      <span className="text-sm text-mute">{name}</span>
      {children}
    </div>
  )
}
