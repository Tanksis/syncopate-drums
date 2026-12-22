import type { MouseEvent, ReactNode } from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { useResolvedTheme } from '@/app/theme'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Segmented } from '@/components/Segmented'
import type { Exercise } from '@/core'
import { drawnAlike, isKitEditor, isKitExercise, limbLanes, meter, playedAsWritten } from '@/core'
import { useTurn } from '@/features/playback/useTurn'
import { BeatCount, useBeatCount } from './BeatCount'
import { LimbsReadout } from './LimbsReadout'
import { followPlayback, scrollLineIntoView } from './followPlayback'
import { linePosition, onLinePosition } from './linePosition'
import type { Drawing, NotationArea } from './staff'
import { drawExercise, notationFontsReady } from './staff'
import { StrokesReadout } from './StrokesReadout'
import { TurnLabel } from './TurnLabel'

const WRITTEN = { value: 'written', label: 'Written', title: 'The line as written: straight, with no pattern or feet' } as const
const PLAYED = { value: 'played', label: 'Played', title: 'The line as played' } as const
const LIMBS = { value: 'limbs', label: 'Limbs', title: 'The line as written, and under each note what every limb plays with it' } as const

/**
 * The notation, scrolling in its own area. Given `corner` (the desktop play button), that's pinned
 * at the top left, in a gutter of its own so it never covers bar 1's number, and stays put as the
 * staff scrolls. Given `coveredBottom` (a CSS length: how much of the view the phone's editor sheet
 * or failed-save message covers), the staff gains that much room at its end, so its last lines can
 * scroll up clear of it, and the cursor's or playing line is kept above it; nothing is laid out again. Given `grow` (the
 * desktop, with Appearance's Notation on Fit), a short exercise grows to fill the view, and the staff
 * is centred in it top to bottom. While an exercise plays, the beat count shows in the top-right
 * corner, and with Call and response on, whose turn it is on the left. The top padding always holds room for them, even when stopped or switched off, so the
 * staff neither covers them nor moves (or is laid out again) when Play starts or the switch changes.
 * When the exercise isn't played as written, a Written | Played switch sits at the top left, in the
 * same padding, and switching moves nothing: each line is laid out for both versions (ADR 0016).
 * A darbuka exercise is always played as written, so it has no switch and no Limbs view.
 * `sliding` (editing on a phone) draws every bar on one line, the bar being edited in the middle, which follows
 * a swipe on the grid under it (`linePosition`). It keeps the view chosen, without the switch, and a tap on
 * another bar goes there.
 */
export function NotationView({ corner, coveredBottom, grow = false, standPage, sliding = false }: {
  corner?: ReactNode
  coveredBottom?: string
  grow?: boolean
  /** Landscape phone playback supplies bar slots and owns the beat display and controls. */
  standPage?: (number | null)[]
  sliding?: boolean
}) {
  const opened = useAppStore((s): Exercise => s.editor.exercise)
  // The tempo, name and clean runs aren't drawn, so changing one keeps the drawing.
  const drawnRef = useRef(opened)
  if (!drawnAlike(drawnRef.current, opened)) drawnRef.current = opened
  const exercise = drawnRef.current
  const kit = isKitExercise(exercise) ? exercise : null
  // The beat the cursor is in: a darbuka's step or a kit's beat.
  const cursorBar = useAppStore((s) => s.editor.cursor.bar)
  const cursorBeat = useAppStore((s) => (isKitEditor(s.editor) ? s.editor.cursor.beat : Math.floor(s.editor.cursor.position / 4)))
  const dispatch = useAppStore((s) => s.dispatch)
  const loopBar = useAppStore((s) => s.loopBar)
  const playing = useAppStore((s) => s.playing)
  const editing = useAppStore((s) => s.editing)
  // The notation reads the tokens as it draws, so it redraws when the mode changes.
  const theme = useResolvedTheme()
  const phone = usePhoneWindow()
  const beatCountOn = useAppStore((s) => s.device.beatCount)
  const beatCount = useBeatCount(beatCountOn && !standPage)
  const turn = useTurn()
  const notationShows = useAppStore((s) => s.device.notationShows)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const asWritten = !kit || playedAsWritten(kit.practice, kit.timeSignature)
  // The Limbs view is the desktop's: the line as written, the limbs under every line of it. A phone shows it as played.
  const limbs = kit !== null && !phone && notationShows === 'limbs'
  const shows = limbs ? 'written' : notationShows === 'limbs' ? 'played' : notationShows
  // Played as written, the switch offers the line and the Limbs view; otherwise all three (two on a phone).
  const showsOptions = phone ? [WRITTEN, PLAYED] : asWritten ? [WRITTEN, LIMBS] : [WRITTEN, PLAYED, LIMBS]
  const showsValue = phone ? shows : asWritten && !limbs ? 'written' : notationShows
  // Worked out whatever shows, as the desktop's lines always have room for the limbs' rows.
  const limbBars = useMemo(() => (phone || !kit ? undefined : kit.bars.map((_, bar) => limbLanes(kit, bar))), [kit, phone])
  const scrollerRef = useRef<HTMLElement>(null)
  const staffRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  /** The staff's width and the notation view's height inside its padding. */
  const [area, setArea] = useState<NotationArea>({ width: 0, height: 0 })
  const [fontsReady, setFontsReady] = useState(false)
  /** Counts the web fonts loaded, so the notation is measured again in the numbers font once it arrives. */
  const [fontsLoaded, setFontsLoaded] = useState(0)
  const drawingRef = useRef<Drawing>(undefined)
  /**
   * While the desktop plays an exercise that doesn't fit, the line in each slot of the page
   * (`standPages`); otherwise null, and the whole exercise is drawn.
   */
  const [page, setPage] = useState<(number | null)[] | null>(null)
  const paged = playing && page !== null

  useEffect(() => {
    let live = true
    notationFontsReady.then(() => live && setFontsReady(true))
    const loaded = () => setFontsLoaded((n) => n + 1)
    document.fonts.addEventListener('loadingdone', loaded)
    return () => {
      live = false
      document.fonts.removeEventListener('loadingdone', loaded)
    }
  }, [])

  useLayoutEffect(() => {
    const scroller = scrollerRef.current!
    const staff = staffRef.current!
    const measure = () => {
      const width = Math.floor(staff.getBoundingClientRect().width)
      // A pixel short, so rounding never makes a fitted staff scroll.
      const { paddingTop, paddingBottom } = getComputedStyle(scroller)
      const height = Math.floor(scroller.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) - 1
      setArea((old) => (old.width === width && old.height === height ? old : { width, height }))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    observer.observe(staff)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!fontsReady || area.width === 0 || ((standPage || sliding) && area.height <= 0)) return
    // The cursor is drawn only while editing. While playing it isn't, so only the playhead line marks
    // the music, and the view follows the playback rather than the cursor.
    const drawing = (drawingRef.current = drawExercise(
      staffRef.current!,
      exercise,
      playing || !editing ? null : { bar: cursorBar, beat: cursorBeat },
      { ...area, grow, standPage, editLine: sliding },
      shows,
      paged ? page : undefined,
      limbBars && !standPage ? { bars: limbBars, shown: limbs } : undefined,
    ))
    if (sliding) return placeLine(scrollerRef.current!, drawing, linePosition())
    // A page is drawn to fit the view, from its top.
    if (paged) scrollerRef.current!.scrollTop = 0
    // Keep the cursor's line in view as typing runs past the bottom.
    if (!playing) scrollLineIntoView(scrollerRef.current!, staffRef.current!, drawing.line(cursorBar), coverRef.current?.offsetHeight)
  }, [exercise, cursorBar, cursorBeat, area, grow, fontsReady, fontsLoaded, playing, editing, theme, phone, shows, limbs, limbBars, paged, page, standPage, sliding])

  useEffect(() => {
    if (!sliding) return
    return onLinePosition((position) => drawingRef.current && placeLine(scrollerRef.current!, drawingRef.current, position))
  }, [sliding])

  /** The bar of the sliding line under a tap, or the one whose number was tapped, which reaches over the barline. */
  const tappedBar = ({ target, clientX }: MouseEvent) => {
    const number = (target as Element).closest<SVGElement>('[data-loop-bar]')
    if (number) return Number(number.dataset.loopBar)
    const { svg, barAt } = drawingRef.current ?? {}
    return svg && barAt ? barAt(clientX - svg.getBoundingClientRect().left) : cursorBar
  }

  useEffect(() => {
    if (!playing) return setPage(null)
    return followPlayback(scrollerRef.current!, staffRef.current!, () => drawingRef.current, phone ? undefined : setPage, () => coverRef.current?.offsetHeight)
  }, [playing, phone])

  return (
    // The desktop's sheet: white in both modes, and everything on it drawn in the light colours. A phone has none.
    <div data-sheet={phone ? undefined : ''} className="@container relative flex min-h-0 flex-1 flex-col text-ink">
      <section
        ref={scrollerRef}
        aria-label="Notation view"
        onClick={(e) => {
          const bar = sliding ? tappedBar(e) : cursorBar
          if (bar !== cursorBar) dispatch({ type: 'moveTo', bar, beat: 0 })
        }}
        className={standPage ? 'flex min-h-0 flex-1 flex-col overflow-hidden bg-paper' : sliding ? 'relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto bg-paper px-4' : `relative min-h-0 flex-1 overflow-auto bg-paper pr-4 ${phone ? 'touch-pan-y pt-10 pb-6 [mask-image:linear-gradient(to_top,transparent,black_1.5rem)]' : 'pt-14 pb-2.5'} ${corner ? 'pl-14' : 'pl-4'} ${grow ? 'flex flex-col' : ''}`}
      >
        {/* Grown, the staff is centred in what height is left; a staff taller than the view starts at its top. */}
        {/* A page starts at the top, where the whole exercise it's part of started. */}
        <div className={`relative ${standPage || sliding || (grow && !paged) ? 'my-auto' : ''}`}>
          <div
            ref={staffRef}
            // Shift+click on a bar number would otherwise select text.
            className={standPage ? 'pointer-events-none select-none' : 'select-none'}
            onClick={(e) => {
              if (standPage || (sliding && tappedBar(e) !== cursorBar)) return
              // A click on a bar number loops that bar (Shift extends the loop), on a hand flips its
              // sticking (while editing, so practicing never changes the exercise), and on a note
              // moves the cursor to its beat.
              const barNumber = (e.target as Element).closest<SVGElement>('[data-loop-bar]')
              if (barNumber) return sliding ? undefined : loopBar(Number(barNumber.dataset.loopBar), { extend: e.shiftKey })
              const handGroup = (e.target as Element).closest<SVGElement>('[data-note-id]')
              if (handGroup && editing) return dispatch({ type: 'flipOverride', note: { id: handGroup.dataset.noteId! } })
              const note = (e.target as Element).closest<SVGElement>('[data-bar]')
              if (note) dispatch({ type: 'moveTo', bar: Number(note.dataset.bar), beat: Number(note.dataset.beat) })
            }}
          />
        </div>
        {coveredBottom && <div ref={coverRef} aria-hidden className="shrink-0" style={{ height: coveredBottom }} />}
      </section>
      {corner && <div className="absolute top-2.5 left-2.5 z-10">{corner}</div>}
      {!standPage && !sliding && (
        <>
          {turn && (
            <TurnLabel
              turn={turn}
              className={`absolute z-10 leading-[1.05] ${corner ? 'left-16' : 'left-4'} ${phone ? 'top-3 text-[23px]' : 'top-[15px] text-[29px]'}`}
            />
          )}
          {beatCount && (
            <div className={`pointer-events-none absolute z-10 ${phone ? 'top-2 right-3' : 'top-3 right-5'}`}>
              <BeatCount count={beatCount} small={phone} />
            </div>
          )}
        </>
      )}
      {limbs && limbBars && <LimbsReadout bars={limbBars} compound={meter(exercise.timeSignature).compound} />}
      {!isKitExercise(exercise) && <StrokesReadout bars={exercise.bars} />}
      {kit && !standPage && !sliding && (!asWritten || !phone) && (
        <Segmented
          label="Show the line"
          options={showsOptions}
          value={showsValue}
          onChange={(value) => setDeviceSettings({ notationShows: value })}
          small
          // Leave both ends clear for the cue and count on sheets wide enough for all three.
          className={`absolute z-10 ${turn ? 'top-2.5 left-1/2 -translate-x-1/2 @max-[560px]:hidden' : corner ? 'top-4.5 left-16' : 'top-2.5 left-4'}`}
        />
      )}
    </div>
  )
}

/**
 * Scrolls the sliding line to a position in bars. A bar rests in the middle of the view, or as near as the
 * line's ends allow, and between two bars the line is as far between where they rest.
 */
function placeLine(scroller: HTMLElement, drawing: Drawing, position: number) {
  const end = scroller.scrollWidth - scroller.clientWidth
  const inset = parseFloat(getComputedStyle(scroller).paddingLeft)
  const rest = (bar: number) => Math.max(0, Math.min(end, inset + drawing.barCentre(bar) - scroller.clientWidth / 2))
  const from = Math.floor(position)
  scroller.scrollLeft = rest(from) + (rest(from + 1) - rest(from)) * (position - from)
}
