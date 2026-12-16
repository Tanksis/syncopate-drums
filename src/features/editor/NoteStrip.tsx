import type { ReactNode } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { CloseIcon } from '@/components/icons'
import type { Mark } from '@/core'
import { marksAt, selectedNoteInfo } from '@/core'

/** The marks the phone has room for. The rolls are the desktop's. */
type PhoneMark = Extract<Mark, 'accent' | 'ghost' | 'flam' | 'drag'>

/** Each pair shares a box, as a note has only one of the two. */
const PAIRS: { mark: PhoneMark; label: string }[][] = [
  [
    { mark: 'accent', label: 'Accent' },
    { mark: 'ghost', label: 'Ghost' },
  ],
  [
    { mark: 'flam', label: 'Flam' },
    { mark: 'drag', label: 'Drag' },
  ],
]

const box = 'flex min-w-0 rounded-lg border border-line bg-well p-0.5'
const tile =
  'flex h-[52px] min-w-0 flex-1 cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md border-0 bg-transparent px-0 text-[11px]/none text-mute select-none active:bg-hover aria-pressed:bg-select aria-pressed:font-semibold aria-pressed:text-ink'

/**
 * The selected note's options on a phone held upright, between the squares and the bar's actions, drawn as the signs they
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
    <section aria-label="Selected note" className="flex h-[66px] shrink-0 items-center gap-1.5 border-t border-line px-2">
      {!info || !selection ? (
        <p className="m-0 flex-1 text-center text-sm text-mute">Tap a square to add a note. Drag a note to hold it.</p>
      ) : (
        <>
          {selection.row === 'snare' ? (
            <>
              <h2 className="sr-only">{info.label}</h2>
              {PAIRS.map((pair) => (
                <div key={pair[0].mark} className={`${box} flex-[2]`}>
                  {pair.map(({ mark, label }) => {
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
                </div>
              ))}
            </>
          ) : (
            <h2 className="m-0 min-w-0 flex-1 truncate pl-1 text-sm font-normal text-mute">{info.label}</h2>
          )}
          {hand && (
            <div className={`${box} flex-1`}>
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
            </div>
          )}
          <Tile className="max-w-13" onClick={() => dispatch({ type: 'deleteNote' })}>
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

function Tile({ label, pressed, className = '', onClick, children }: { label?: string; pressed?: boolean; className?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onMouseDown={keepFocus} onClick={onClick} className={`${tile} ${className}`}>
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
