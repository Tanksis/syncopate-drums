import type { ReactNode } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { CloseIcon } from '@/components/icons'
import type { Mark } from '@/core'
import { marksAt, selectedNoteInfo } from '@/core'

/** The marks the phone has room for. The rolls are the desktop's. */
type PhoneMark = Extract<Mark, 'accent' | 'ghost' | 'flam' | 'drag'>

/** A note has only one of the first two, and of the last two. */
const MARKS: { mark: PhoneMark; label: string }[] = [
  { mark: 'accent', label: 'Accent' },
  { mark: 'ghost', label: 'Ghost' },
  { mark: 'flam', label: 'Flam' },
  { mark: 'drag', label: 'Drag' },
]

/** The phone editor's panel under the trays, of the note's options or the darbuka's strokes. */
export const OPTIONS_PANEL = 'mx-2 flex h-13 shrink-0 overflow-hidden rounded-xl'

/** One of its cells, lit while pressed. */
export const OPTION_CELL =
  'flex h-full min-w-0 flex-1 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 border-0 border-l border-solid border-line bg-transparent px-0 first-of-type:border-l-0 text-[11px]/none text-mute select-none active:bg-hover aria-pressed:bg-select aria-pressed:font-semibold aria-pressed:text-ink focus-visible:-outline-offset-2'

/**
 * The selected note's options on a phone, under the squares (beside Play sideways): one panel, its cells drawn as the signs they
 * put on the staff: its marks (the snare's), its hand and Remove. A tap turns a mark on or off, or swaps the
 * hand. With no note selected it says how to add one. It's always there and one height, so selecting a note moves nothing.
 */
export function NoteStrip() {
  const editor = useAppStore(kitEditor)
  const dispatch = useAppStore((s) => s.dispatch)
  const info = selectedNoteInfo(editor)
  const selection = editor.noteSelection
  const marks = selection ? marksAt(editor, selection) : []
  const hand = info?.hand
  const shownHand = hand && (hand.override ?? hand.computed)
  return (
    <section aria-label="Selected note" className={`${OPTIONS_PANEL} items-center ${info ? 'bg-soft' : ''}`}>
      {!info || !selection ? (
        <p className="m-0 flex-1 text-center text-sm text-mute">Tap a square to add a note. Drag a note to hold it.</p>
      ) : (
        <>
          {selection.row === 'snare' ? (
            <>
              <h2 className="sr-only">{info.label}</h2>
              {MARKS.map(({ mark, label }) => {
                const on = marks.includes(mark)
                return (
                  <Tile key={mark} pressed={on} onClick={() => dispatch({ type: 'toggleMark', mark, ...selection })}>
                    <span className={on ? 'text-selection' : 'text-ink'}>
                      <NoteFace mark={mark} />
                    </span>
                    {label}
                  </Tile>
                )
              })}
            </>
          ) : (
            <h2 className="m-0 min-w-0 flex-[4] truncate pl-3 text-sm font-normal text-mute">{info.label}</h2>
          )}
          {hand && (
            <Tile
              label={`Hand: ${shownHand}. Swap it`}
              pressed={hand.override !== undefined}
              onClick={() => {
                const other = shownHand === 'R' ? 'L' : 'R'
                // Back on the hand the sticking gives, the note follows the sticking again.
                dispatch({ type: 'setHand', hand: other === hand.computed ? 'auto' : other })
              }}
            >
              <span className="flex h-7 items-center font-mono text-xl font-bold text-ink">{shownHand}</span>
              Hand
            </Tile>
          )}
          <Tile onClick={() => dispatch({ type: 'deleteNote' })}>
            <span className="flex h-7 items-center text-ink [&>svg]:size-5">
              <CloseIcon />
            </span>
            Remove
          </Tile>
        </>
      )}
    </section>
  )
}

function Tile({ label, pressed, onClick, children }: { label?: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onMouseDown={keepFocus} onClick={onClick} className={OPTION_CELL}>
      {children}
    </button>
  )
}

/** A quarter note with what a mark adds to it on the staff. */
function NoteFace({ mark }: { mark: PhoneMark }) {
  const head = (x: number, size = 1) => (
    <ellipse cx={x} cy={22} rx={4.3 * size} ry={3.2 * size} transform={`rotate(-20 ${x} 22)`} fill="currentColor" stroke="none" />
  )
  const x = mark === 'flam' || mark === 'drag' ? 23 : 16
  return (
    <svg viewBox="0 0 32 28" width="32" height="28" aria-hidden className="block" stroke="currentColor" strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {head(x)}
      <path d={`M${x + 4} 21V${mark === 'accent' ? 10 : 5}`} />
      {mark === 'accent' && <path d="M11 1.5 21 4.5 11 7.5" strokeWidth={1.8} />}
      {mark === 'ghost' && <path d="M8.5 16c-2.5 3.5-2.5 8 0 11.5M24.5 16c2.5 3.5 2.5 8 0 11.5" />}
      {mark === 'flam' && (
        <>
          {head(9, 0.68)}
          <path d="M12 21V10c1 2.5 4 3 3.5 6M8 17l7.5-5" strokeWidth={1.3} />
        </>
      )}
      {mark === 'drag' && (
        <>
          {head(4.5, 0.68)}
          {head(12.5, 0.68)}
          <path d="M7.5 21V11h8v10" strokeWidth={1.3} />
          <path d="M7.5 11.5h8" strokeWidth={2.8} strokeLinecap="butt" />
        </>
      )}
    </svg>
  )
}
