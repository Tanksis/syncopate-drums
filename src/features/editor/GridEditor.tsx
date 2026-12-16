import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { darbukaEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { useCoarsePointer } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { DoneButton } from '@/components/DoneButton'
import { keepFocus } from '@/components/keepFocus'
import { usePullDown } from '@/components/usePullDown'
import { SLIDE_MS, slideTransition } from '@/components/useSlide'
import { useSwipe } from '@/components/useSwipe'
import { isKitEditor } from '@/core'
import { BarActions } from './BarActions'
import { BarDots, BarTabs } from './BarTabs'
import { BarEditor } from './BarEditor'
import { BeatStrip } from './BeatStrip'
import { CheatSheet } from './CheatSheet'
import { DarbukaBarEditor, DarbukaSteps, StrokeChoices } from './DarbukaBar'
import { EditorHint } from './EditorHint'
import { NoteSheet } from './NoteSheet'
import { useEditorKeys } from './useEditorKeys'

/**
 * The bar editor: the bar tabs, undo, redo and the bar menu over the cursor bar's beat cards. Given
 * `onDone`, it's the phone layout's sheet over the lower part of the screen, its transport and tab
 * bars too: a grab handle, the beat cards two to a row (on most phones they fit; else they scroll),
 * or all four in a row with the phone turned sideways (`orientation`), with a small ‹ and › either side, and a row at its foot, in the thumb's reach, of undo, redo, the
 * bar dots and +, the bin, the bar menu and Done. Going to another bar slides its cards in; the
 * Done, or a drag down on the handle or the cards, closes the sheet (`onDone`). It is drawn in place
 * while `open`, and below the screen, to slide in and out, while not. Otherwise it's docked under
 * the notation. It is absent while practising and appears below the notation while editing.
 */
/**
 * How tall the phone's editor sheet is, from the bottom of the screen. Turned sideways the screen is
 * short, so the sheet takes more of it, leaving a strip of the notation over it.
 */
export const EDITOR_SHEET_HEIGHT: Record<PhoneOrientation, string> = { portrait: '62dvh', landscape: '76dvh' }

/** The kit's bar editor's height (`BarEditor`: its toolbar, the gap and the grid in its border), for the darbuka's. */
const BAR_EDITOR_HEIGHT = 'h-[calc(13.5rem+2px)]'

/** The gap, in px, between one bar's cards and the next's as they slide past each other. */
const SLIDE_GAP = 32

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
}: {
  orientation: PhoneOrientation
  open: boolean
  pull: number
  onDone: () => void
}) {
  const swipe = useSwipe({ down: onDone })
  const cards = useRef<HTMLDivElement>(null)
  const cardsPull = usePullDown(cards, onDone)
  const drag = swipe.offset.y || cardsPull
  const slide = useBarSlide()
  const portrait = orientation === 'portrait'
  const kit = useAppStore((s) => isKitEditor(s.editor))
  const noteSelection = useAppStore((s) => (portrait && isKitEditor(s.editor) ? s.editor.noteSelection : null))
  // A note selected below the fold is brought into view over the sheet that opens for it.
  const selectedKey = noteSelection && JSON.stringify(noteSelection)
  useEffect(() => {
    if (selectedKey) cards.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedKey])
  // Made once, so following a finger moves the sheet without drawing its contents again.
  const strip = useMemo(() => (kit ? <BeatStrip phone={orientation} /> : <DarbukaSteps phone={orientation} />), [kit, orientation])
  const row = useMemo(
    () => (
      // Most of the home indicator's room is left out, so the cards fit: on the iPhone in Chrome the browser's bar sits under the sheet anyway.
      <div className="flex shrink-0 items-center border-t border-line px-2 pt-0.5 pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-1.375rem))]">
        <BarActions large noUndo={portrait} dots={<BarDots />} />
        {/* Held upright, Done is in the header, with Undo. */}
        {!portrait && <DoneButton quiet label="Done editing" onClick={onDone} />}
      </div>
    ),
    [onDone, portrait],
  )
  const transform = open ? `translateY(${drag}px)` : `translateY(max(0px, calc(100% + ${Math.min(0, pull)}px)))`
  return (
    <section
      aria-label="Grid editor"
      aria-hidden={!open || undefined}
      // Sideways, it covers the screen beside the rail (48 px), not the rail, and keeps clear of a notch on the right.
      className={`fixed right-0 bottom-0 z-20 flex flex-col rounded-t-2xl ${
        orientation === 'landscape' ? 'left-[calc(3rem+env(safe-area-inset-left))] pr-[env(safe-area-inset-right)]' : 'left-0'
      } border-t border-line bg-panel shadow-[0_-6px_18px_color-mix(in_srgb,var(--shade)_8%,transparent)] ${drag || pull ? '' : slideTransition}`}
      style={{ height: EDITOR_SHEET_HEIGHT[orientation], transform }}
    >
      <div {...swipe.props} className="flex h-[18px] shrink-0 touch-pan-x items-center justify-center select-none">
        <span aria-hidden className="h-1 w-10 rounded-full bg-edge/60" />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* The beat cards, centred between the ‹ and ›. While going to another bar, the bar left
            behind is drawn beside them, and the two slide across together. */}
        <div ref={cards} className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-2 ${portrait ? 'px-2.5' : 'px-6'}`}>
          <div className={kit || portrait ? '' : 'flex gap-3'}>
            <div className="mb-2 empty:hidden">{kit ? <EditorHint tap /> : <StrokeChoices phone={orientation} />}</div>
            {/* Sideways, the bars slide beside the darbuka's strokes, not over them. */}
            <div className={kit || portrait ? '' : 'min-w-0 flex-1 overflow-x-clip px-1'}>
              <div
                className={`flex items-start ${slide && slide.running ? slideTransition : ''} ${slide?.forward ? 'flex-row-reverse' : ''}`}
                style={{ gap: SLIDE_GAP, transform: slide ? `translateX(${slide.offset})` : undefined }}
              >
                <div className="w-full shrink-0">{strip}</div>
                {slide && (
                  <div aria-hidden className="pointer-events-none w-full shrink-0">
                    {kit ? <BeatStrip phone={orientation} bar={slide.from} /> : <DarbukaSteps phone={orientation} bar={slide.from} />}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        {/* Held upright the blocks take the width; the ruler over the notation and the dots move between bars. */}
        {!portrait && <BarStep side="left" />}
        {!portrait && <BarStep side="right" />}
      </div>
      {noteSelection ? <NoteSheet /> : row}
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

/**
 * When the cursor goes to another bar (by the ‹ ›, a dot or the + on the phone), the bar it left
 * slides out and the new one in, from the side they lie on, `SLIDE_GAP` apart. `from` is the bar
 * left behind, `forward` whether it lies before the new one, and `offset` where to draw the pair:
 * first with the old bar in view, then, `running`, sliding to the new one.
 */
function useBarSlide() {
  const current = useAppStore((s) => s.editor.cursor.bar)
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const exerciseId = useAppStore((s) => s.editor.exercise.id)
  const [slide, setSlide] = useState<{ from: number; forward: boolean; running: boolean } | null>(null)
  const last = useRef({ bar: current, exerciseId })
  // Before the screen is drawn, so the new bar never shows in place before it slides in.
  useLayoutEffect(() => {
    const was = last.current
    last.current = { bar: current, exerciseId }
    // Only a move between two bars that are both still there: not a bar deleted, nor another exercise.
    if (was.bar === current || was.exerciseId !== exerciseId || was.bar >= barCount) return
    setSlide({ from: was.bar, forward: was.bar < current, running: false })
  }, [current, exerciseId, barCount])
  const started = slide !== null && !slide.running
  useEffect(() => {
    if (!started) return
    // Two frames: one drawing the old bar in place, then the slide.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setSlide((s) => s && { ...s, running: true }))
    })
    return () => cancelAnimationFrame(frame)
  }, [started])
  const running = slide?.running ?? false
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setSlide(null), SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [running])
  if (!slide) return null
  // The new bar is laid out in view, the old one beside it on its side (before it, going forward: reversed),
  // so the pair starts a bar and the gap over, showing the old one, and slides to rest.
  const over = slide.forward ? `calc(100% + ${SLIDE_GAP}px)` : `calc(-100% - ${SLIDE_GAP}px)`
  return { ...slide, offset: slide.running ? '0px' : over }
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
}: {
  onDone?: () => void
  orientation?: PhoneOrientation
  open?: boolean
  pull?: number
}) {
  const [helpOpen, setHelpOpen] = useState(false)
  const toggleHelp = useCallback(() => setHelpOpen((open) => !open), [])
  useEditorKeys(toggleHelp)
  // A touch screen shows no keyboard hints.
  const touch = useCoarsePointer()
  const kit = useAppStore((s) => isKitEditor(s.editor))
  if (onDone) return <EditorSheet orientation={orientation} open={open} pull={pull} onDone={onDone} />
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
