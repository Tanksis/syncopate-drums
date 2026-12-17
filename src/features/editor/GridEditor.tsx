import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { darbukaEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { useCoarsePointer } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { LeaveButton } from '@/components/LeaveButton'
import { keepFocus } from '@/components/keepFocus'
import { usePullDown } from '@/components/usePullDown'
import { slideTransition } from '@/components/useSlide'
import { useSwipe } from '@/components/useSwipe'
import { isKitEditor } from '@/core'
import { BarActions } from './BarActions'
import { BarDots, BarTabs } from './BarTabs'
import { BarEditor } from './BarEditor'
import { BarPager } from './BarPager'
import { CheatSheet } from './CheatSheet'
import { DarbukaBarEditor, StrokeChoices } from './DarbukaBar'
import { EditorHint } from './EditorHint'
import { NoteStrip } from './NoteStrip'
import { PlayBar } from './PlayBar'
import { useEditorKeys } from './useEditorKeys'

/**
 * The bar editor: the bar tabs, undo, redo and the bar menu over the cursor bar's beat cards. Given
 * `onDone`, it's the phone layout's sheet over the lower part of the screen, its transport and tab
 * bars too. Held upright, the kit's is as tall as what it holds: the beat cards two to a row (on most phones they fit;
 * else they scroll) on the phone's one ground, the selected note's options, and Play, the bin and bar menu, with the header and the bar numbers over the
 * notation. The darbuka's, and either turned sideways (`orientation`), is a panel with a grab handle and a fixed height, the cards
 * in one row with a small ‹ and › either side when sideways, and a row at its foot of the bar dots and +, the bin and the
 * bar menu, with undo, redo and a cross there too when sideways. A swipe on the cards goes to another bar (`BarPager`).
 * The cross, the back arrow in the upright phone's header, or a drag down on the handle or the cards, closes the sheet (`onDone`). It is drawn in place
 * while `open`, and below the screen, to slide in and out, while not. `onHeight` hears how tall it is. Otherwise it's docked under
 * the notation. It is absent while practicing and appears below the notation while editing.
 */
/**
 * How tall the phone's editor sheet is, from the bottom of the screen, but for the kit's held upright. Turned sideways the screen is
 * short, so the sheet takes more of it, leaving a strip of the notation over it.
 */
const EDITOR_SHEET_HEIGHT: Record<PhoneOrientation, string> = { portrait: '62dvh', landscape: '76dvh' }

/** The kit's held upright is never so tall that the header, the bar numbers and a small line of notation don't fit over it. */
const KIT_SHEET_MOST = 'calc(100dvh - 12.75rem - env(safe-area-inset-top))'

/** The upright kit's cards: 8 px of ground round them, over which they fade as they scroll under the notation or the note's options. A note brought into view stops clear of the fade. */
const FADED = 'scroll-py-2 px-2 pt-2 [mask-image:linear-gradient(transparent,black_0.5rem,black_calc(100%-0.5rem),transparent)]'

/** The kit's bar editor's height (`BarEditor`: its toolbar, the gap and the grid in its border), for the darbuka's. */
const BAR_EDITOR_HEIGHT = 'h-[calc(13.5rem+2px)]'

/**
 * The phone's editor sheet: see `GridEditor`. Fixed to the screen's foot, as the full-screen panels
 * are. It follows a drag down on its handle, or on the beat cards while they're scrolled to the top,
 * and closes past a little way or on a flick. While closed, `pull` (px, up is negative) is a finger
 * pulling it up from below.
 */
function EditorSheet({
  orientation,
  open,
  pull,
  onDone,
  onHeight,
}: {
  orientation: PhoneOrientation
  open: boolean
  pull: number
  onDone: () => void
  onHeight?: (height: number) => void
}) {
  const swipe = useSwipe({ down: onDone })
  const sheet = useRef<HTMLElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  const cardsPull = usePullDown(cards, onDone)
  const drag = swipe.offset.y || cardsPull
  const portrait = orientation === 'portrait'
  const kit = useAppStore((s) => isKitEditor(s.editor))
  const kitUpright = kit && portrait
  // Before the screen is drawn, so the notation over it is laid out once.
  useLayoutEffect(() => {
    const el = sheet.current
    if (!el || !onHeight) return
    const tell = () => onHeight(el.offsetHeight)
    tell()
    const observer = new ResizeObserver(tell)
    observer.observe(el)
    return () => observer.disconnect()
  }, [onHeight])
  const noteSelection = useAppStore((s) => (portrait && isKitEditor(s.editor) ? s.editor.noteSelection : null))
  // A note selected below the fold, on a short screen, is brought into view.
  const selectedKey = noteSelection && JSON.stringify(noteSelection)
  useEffect(() => {
    if (selectedKey) cards.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedKey])
  // Made once, so following a finger moves the sheet without drawing its contents again.
  const pager = useMemo(() => <BarPager orientation={orientation} />, [orientation])
  const row = useMemo(
    () => (
      // Most of the home indicator's room is left out, so the cards fit: on the iPhone in Chrome the browser's bar sits under the sheet anyway.
      <div className={`flex shrink-0 items-center px-2 pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-1.375rem))] ${kitUpright ? 'pt-2' : 'border-t border-line pt-0.5'}`}>
        {kitUpright && (
          <div className="flex-1">
            <PlayBar />
          </div>
        )}
        {/* One, whichever way the phone is held, so turning it keeps a pattern being typed. */}
        <BarActions large noHistory={portrait} dots={kitUpright ? undefined : <BarDots />} />
        {/* Held upright, the way back is in the header, with Undo and Redo. */}
        {!portrait && <LeaveButton way="close" label="Close the editor" onClick={onDone} />}
      </div>
    ),
    [onDone, portrait, kitUpright],
  )
  const transform = open ? `translateY(${drag}px)` : `translateY(max(0px, calc(100% + ${Math.min(0, pull)}px)))`
  return (
    <section
      ref={sheet}
      aria-label="Grid editor"
      aria-hidden={!open || undefined}
      // Sideways, it covers the screen beside the rail (48 px), not the rail, and keeps clear of a notch on the right.
      className={`fixed right-0 bottom-0 z-20 flex flex-col ${
        kitUpright ? 'bg-bg' : 'rounded-t-2xl border-t border-line bg-panel shadow-[0_-6px_18px_color-mix(in_srgb,var(--shade)_8%,transparent)]'
      } ${
        orientation === 'landscape' ? 'left-[calc(3rem+env(safe-area-inset-left))] pr-[env(safe-area-inset-right)]' : 'left-0'
      } ${drag || pull ? '' : slideTransition}`}
      style={{ ...(kitUpright ? { maxHeight: KIT_SHEET_MOST } : { height: EDITOR_SHEET_HEIGHT[orientation] }), transform }}
    >
      {!kitUpright && (
        <div {...swipe.props} className="flex h-[18px] shrink-0 touch-pan-x items-center justify-center select-none">
          <span aria-hidden className="h-1 w-10 rounded-full bg-edge/60" />
        </div>
      )}
      <div className={`relative flex min-h-0 flex-col ${kitUpright ? '' : 'flex-1'}`}>
        {/* The beat cards, centred between the ‹ and ›. The kit's upright fade out over its 8 px margins, seen only where they scroll. */}
        <div ref={cards} className={`min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain pb-2 ${kitUpright ? FADED : `flex-1 ${portrait ? 'px-2.5' : 'px-6'}`}`}>
          <div className={kit || portrait ? '' : 'flex gap-3'}>
            {!kitUpright && <div className="mb-2 empty:hidden">{kit ? <EditorHint tap /> : <StrokeChoices phone={orientation} />}</div>}
            {/* Sideways, the bars slide beside the darbuka's strokes, not over them. */}
            <div className={kit || portrait ? '' : 'min-w-0 flex-1 overflow-x-clip px-1'}>{pager}</div>
          </div>
        </div>
        {/* Held upright the cards take the width; the numbers over the notation, or the darbuka's ruler and dots, move between bars. */}
        {!portrait && <BarStep side="left" />}
        {!portrait && <BarStep side="right" />}
      </div>
      {kitUpright && <NoteStrip />}
      {row}
    </section>
  )
}

/**
 * The phone's small ‹ or ›, beside the beat cards, which goes to the bar before or after. It has only the
 * cards' margin to sit in, so it reaches up and down for a finger instead.
 */
function BarStep({ side }: { side: 'left' | 'right' }) {
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const current = useAppStore((s) => s.editor.cursor.bar)
  const dispatch = useAppStore((s) => s.dispatch)
  const to = side === 'left' ? current - 1 : current + 1
  const label = side === 'left' ? 'Previous bar' : 'Next bar'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={to < 0 || to >= barCount}
      tabIndex={-1}
      onMouseDown={keepFocus}
      onClick={() => dispatch({ type: 'moveTo', bar: to, beat: 0 })}
      className={`absolute top-1/2 flex h-24 w-6 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center text-xl/none text-mute hover:text-accent disabled:cursor-default disabled:opacity-25 disabled:hover:text-mute ${
        side === 'left' ? 'left-0' : 'right-0'
      }`}
    >
      <span aria-hidden>{side === 'left' ? '‹' : '›'}</span>
    </button>
  )
}

/** The darbuka's, beside the keys: the phone has it in the bar menu. */
function ClearBar() {
  const { exercise, cursor } = useAppStore(darbukaEditor)
  const dispatch = useAppStore((s) => s.dispatch)
  return (
    <Button disabled={exercise.bars[cursor.bar].attacks.length === 0} title={`Clear every stroke in bar ${cursor.bar + 1}`} onClick={() => dispatch({ type: 'clearBar' })} className="text-xs">
      Clear bar
    </Button>
  )
}

export function GridEditor({
  onDone,
  orientation = 'portrait',
  open = true,
  pull = 0,
  onHeight,
}: {
  onDone?: () => void
  orientation?: PhoneOrientation
  open?: boolean
  pull?: number
  onHeight?: (height: number) => void
}) {
  const [helpOpen, setHelpOpen] = useState(false)
  const toggleHelp = useCallback(() => setHelpOpen((open) => !open), [])
  useEditorKeys(toggleHelp)
  // A touch screen shows no keyboard hints.
  const touch = useCoarsePointer()
  const kit = useAppStore((s) => isKitEditor(s.editor))
  if (onDone) return <EditorSheet orientation={orientation} open={open} pull={pull} onDone={onDone} onHeight={onHeight} />
  return (
    <section
      aria-label="Grid editor"
      className="flex max-h-[52dvh] min-h-[30dvh] flex-col gap-3 overflow-auto border-t border-line bg-panel px-4 py-2"
    >
      <div className="flex flex-wrap items-center gap-3">
        <BarTabs />
        <BarActions />
        <div className="ml-auto flex items-center gap-2">
          {!kit && <ClearBar />}
          {!touch && (
            <Button aria-pressed={helpOpen} title="Keys (?)" onClick={toggleHelp} className="text-xs aria-pressed:bg-select aria-pressed:text-ink">
              ? keys
            </Button>
          )}
        </div>
      </div>
      {helpOpen && !touch && <CheatSheet onClose={toggleHelp} />}
      {/* The darbuka's editor fills the kit's room, its hint's too, so the notation stays put when the instrument changes. */}
      <div className="relative flex shrink-0 flex-col gap-3">
        <EditorHint tap={touch} />
        {kit ? <BarEditor /> : <div className={BAR_EDITOR_HEIGHT} />}
        {!kit && (
          <div className="absolute inset-0">
            <DarbukaBarEditor />
          </div>
        )}
      </div>
    </section>
  )
}
