import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { darbukaEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { useCoarsePointer } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { usePullDown } from '@/components/usePullDown'
import { slideTransition } from '@/components/useSlide'
import { isKitEditor } from '@/core'
import { BarActions } from './BarActions'
import { BarTabs } from './BarTabs'
import { BarEditor } from './BarEditor'
import { BarPager } from './BarPager'
import { CheatSheet } from './CheatSheet'
import { DarbukaBarEditor, StrokePanel } from './DarbukaBar'
import { EditorHint } from './EditorHint'
import { NoteStrip } from './NoteStrip'
import { PlayBar } from './PlayBar'
import { useEditorKeys } from './useEditorKeys'

/** Held upright the sheet leaves room over it for the header, the bar numbers and a short line of notation, and sideways for the header and the line. */
const SHEET_MOST: Record<PhoneOrientation, string> = {
  portrait: 'calc(100dvh - 12.75rem - env(safe-area-inset-top))',
  landscape: 'calc(100dvh - 7rem - env(safe-area-inset-top))',
}

/** The kit's bar editor's height (`BarEditor`: its toolbar, the gap and the grid in its border), for the darbuka's. */
const BAR_EDITOR_HEIGHT = 'h-[calc(13.5rem+2px)]'

/** The trays: 8 px of ground round them, over which they fade as they scroll under the notation or the panel under them. A note brought into view stops clear of the fade. */
const FADED = 'scroll-py-2 px-2 pt-2 [mask-image:linear-gradient(transparent,black_0.5rem,black_calc(100%-0.5rem),transparent)]'

/**
 * The phone's editor sheet: see `GridEditor`. Fixed to the screen's foot, as the full-screen panels
 * are, as tall as what it holds. It follows a drag down on the trays while they're scrolled to the top,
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
  const sheet = useRef<HTMLElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  const drag = usePullDown(cards, onDone)
  const portrait = orientation === 'portrait'
  const kit = useAppStore((s) => isKitEditor(s.editor))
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
  const noteSelection = useAppStore((s) => (isKitEditor(s.editor) ? s.editor.noteSelection : null))
  // A note selected below the fold, on a short screen, is brought into view.
  const selectedKey = noteSelection && JSON.stringify(noteSelection)
  useEffect(() => {
    if (selectedKey) cards.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedKey])
  // Made once, so following a finger moves the sheet without drawing its contents again.
  const pager = useMemo(() => <BarPager orientation={orientation} />, [orientation])
  const panel = useMemo(() => (kit ? <NoteStrip /> : <StrokePanel />), [kit])
  const row = useMemo(
    () => (
      // Upright, most of the home indicator's room is left out, so the trays fit: on the iPhone in Chrome the browser's bar sits under
      // the sheet anyway. Sideways the indicator sits over the middle of the row, so it gets all of it.
      <div
        className={`flex shrink-0 items-center gap-2 px-2 ${
          portrait ? 'pt-2 pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-1.375rem))]' : 'pb-[max(0.25rem,env(safe-area-inset-bottom))]'
        }`}
      >
        <div className={portrait ? 'flex-1' : ''}>
          <PlayBar />
        </div>
        {/* Sideways the panel goes between Play and the bar's actions, leaving the notation room. */}
        {!portrait && <div className="min-w-0 flex-1 [&>*]:mx-0">{panel}</div>}
        <BarActions large />
      </div>
    ),
    [portrait, panel],
  )
  const transform = open ? `translateY(${drag}px)` : `translateY(max(0px, calc(100% + ${Math.min(0, pull)}px)))`
  return (
    <section
      ref={sheet}
      aria-label="Grid editor"
      aria-hidden={!open || undefined}
      // Sideways it keeps clear of the camera, at either side.
      className={`fixed inset-x-0 bottom-0 z-20 flex flex-col bg-bg ${portrait ? '' : 'pr-[var(--safe-right)] pl-[var(--safe-left)]'} ${drag || pull ? '' : slideTransition}`}
      style={{ maxHeight: SHEET_MOST[orientation], transform }}
    >
      <div ref={cards} className={`min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain pb-2 ${FADED}`}>
        {pager}
      </div>
      {portrait && panel}
      {row}
    </section>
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

/**
 * The bar editor: the bar tabs, undo, redo and the bar menu over the cursor bar's beat cards. Given
 * `onDone`, it's the phone layout's sheet over the lower part of the screen, its transport and tab bars too, either way the
 * phone is held and on either instrument, on the phone's one ground (ADR 0023). It is as tall as what it holds: a tray for each
 * beat (the kit's, two to a row upright, else they scroll; the darbuka's steps), the selected note's options or the strokes to
 * choose from, and Play bar, the bin and the bar menu. Sideways the trays are in one row and the options sit beside Play.
 * The header over the notation holds the back arrow, the name, the bar numbers (over the notation upright) and Undo and Redo.
 * A swipe on the trays goes to another bar (`BarPager`). The back arrow, or a drag down on the trays, closes the sheet
 * (`onDone`). It is drawn in place while `open`, and below the screen, to slide in and out, while not. `onHeight` hears how
 * tall it is. Otherwise it's docked under the notation. It is absent while practicing and appears below the notation while editing.
 */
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
