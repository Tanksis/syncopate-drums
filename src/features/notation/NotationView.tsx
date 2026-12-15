import type { ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { useResolvedTheme } from '@/app/theme'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Segmented } from '@/components/Segmented'
import { playedAsWritten } from '@/core'
import { BeatCount, useBeatCount } from './BeatCount'
import { LimbsPanel } from './LimbsPanel'
import { followPlayback, scrollLineIntoView } from './followPlayback'
import type { Drawing, NotationArea } from './staff'
import { drawExercise, notationFontsReady } from './staff'

const WRITTEN = { value: 'written', label: 'Written', title: 'The line as written: straight, with no pattern or feet' } as const
const PLAYED = { value: 'played', label: 'Played', title: 'The line as played' } as const
const LIMBS = { value: 'limbs', label: 'Limbs', title: 'The line as written, and under it what each limb plays in the bar being played' } as const

/**
 * The notation, scrolling in its own area. Given `corner` (the desktop play button), that's pinned
 * at the top left, in a gutter of its own so it never covers bar 1's number, and stays put as the
 * staff scrolls. Given `coveredBottom` (a CSS length: how much of the view the phone's editor sheet
 * covers), the staff gains that much room at its end, so its last lines can scroll up clear of the
 * sheet, and the cursor's line is kept above it; nothing is laid out again. Given `grow` (the
 * desktop, with Appearance's Notation on Fit), a short exercise grows to fill the view, and the staff
 * is centred in it top to bottom. While an exercise plays, the beat count shows in the top-right
 * corner. The top padding always holds room for it, even when stopped or switched off, so the
 * staff neither covers it nor moves (or is laid out again) when Play starts or the switch changes.
 * When the exercise isn't played as written, a Written | Played switch sits at the top left, in the
 * same padding, and switching moves nothing: each line is laid out for both versions (ADR 0016).
 */
export function NotationView({ corner, coveredBottom, grow = false, standPage }: {
  corner?: ReactNode
  coveredBottom?: string
  grow?: boolean
  /** Landscape phone playback supplies bar slots and owns the beat display and controls. */
  standPage?: (number | null)[]
}) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const cursor = useAppStore((s) => s.editor.cursor)
  const dispatch = useAppStore((s) => s.dispatch)
  const loopBar = useAppStore((s) => s.loopBar)
  const playing = useAppStore((s) => s.playing)
  const editing = useAppStore((s) => s.editing)
  // The notation reads the tokens as it draws, so it redraws when the mode changes.
  const theme = useResolvedTheme()
  const phone = usePhoneWindow()
  const beatCountOn = useAppStore((s) => s.device.beatCount)
  const beatCount = useBeatCount(beatCountOn && !standPage)
  const notationShows = useAppStore((s) => s.device.notationShows)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const asWritten = playedAsWritten(exercise.practice, exercise.timeSignature)
  // The Limbs view is the desktop's: the line as written, the limbs under it. A phone shows it as played.
  const limbs = !phone && notationShows === 'limbs'
  const shows = limbs ? 'written' : notationShows === 'limbs' ? 'played' : notationShows
  // Played as written, the switch offers the line and the Limbs view; otherwise all three (two on a phone).
  const showsOptions = phone ? [WRITTEN, PLAYED] : asWritten ? [WRITTEN, LIMBS] : [WRITTEN, PLAYED, LIMBS]
  const showsValue = phone ? shows : asWritten && !limbs ? 'written' : notationShows
  // The Limbs panel's height: the room at the foot of the notation it covers.
  const [limbsHeight, setLimbsHeight] = useState(0)
  const limbsRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = limbsRef.current
    if (!limbs || !panel) return setLimbsHeight(0)
    const observer = new ResizeObserver(() => setLimbsHeight(panel.offsetHeight))
    observer.observe(panel)
    return () => observer.disconnect()
  }, [limbs])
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
    if (!fontsReady || area.width === 0 || (standPage && area.height <= 0)) return
    // While playing, the cursor isn't drawn, so only the playhead line marks the music, and the view
    // follows the playback rather than the cursor.
    const drawing = (drawingRef.current = drawExercise(
      staffRef.current!,
      exercise,
      playing ? null : cursor,
      { ...area, grow, standPage },
      shows,
      paged ? page : undefined,
    ))
    // A page is drawn to fit the view, from its top.
    if (paged) scrollerRef.current!.scrollTop = 0
    // Keep the cursor's line in view as typing runs past the bottom.
    if (!playing) scrollLineIntoView(scrollerRef.current!, staffRef.current!, drawing.line(cursor.bar), coverRef.current?.offsetHeight)
  }, [exercise, cursor, area, grow, fontsReady, fontsLoaded, playing, theme, shows, paged, page, standPage])

  useEffect(() => {
    if (!playing) return setPage(null)
    return followPlayback(scrollerRef.current!, staffRef.current!, () => drawingRef.current, phone ? undefined : setPage)
  }, [playing, phone])

  return (
    // The sheet: white in both modes, and everything on it drawn in the light colours.
    <div data-sheet className="relative flex min-h-0 flex-1 flex-col text-ink">
      <section
        ref={scrollerRef}
        aria-label="Notation view"
        className={standPage ? 'flex min-h-0 flex-1 flex-col overflow-hidden bg-paper' : `relative min-h-0 flex-1 overflow-auto bg-paper pr-4 pb-2.5 ${phone ? 'pt-10' : 'pt-14'} ${corner ? 'pl-14' : 'pl-4'} ${grow ? 'flex flex-col' : ''}`}
        // The Limbs panel covers the foot of the view: page turns leave it clear.
        data-covered={limbs ? limbsHeight : undefined}
      >
        {/* Grown, the staff is centred in what height is left; a staff taller than the view starts at its top. */}
        {/* A page starts at the top, where the whole exercise it's part of started. */}
        <div className={`relative ${standPage || (grow && !paged) ? 'my-auto' : ''}`}>
          {/* Room to scroll the last line up clear of the Limbs panel, taking no room in the layout, so nothing moves. */}
          {limbs && <div aria-hidden className="pointer-events-none absolute top-full left-0 w-px" style={{ height: limbsHeight + 10 }} />}
          <div
            ref={staffRef}
            // Shift+click on a bar number would otherwise select text.
            className={standPage ? 'pointer-events-none select-none' : 'select-none'}
            onClick={(e) => {
              if (standPage) return
              // A click on a bar number loops that bar (Shift extends the loop), on a hand flips its
              // sticking (while editing, so practising never changes the exercise), and on a note
              // moves the cursor to its beat.
              const barNumber = (e.target as Element).closest<SVGElement>('[data-loop-bar]')
              if (barNumber) return loopBar(Number(barNumber.dataset.loopBar), { extend: e.shiftKey })
              const handGroup = (e.target as Element).closest<SVGElement>('[data-note-id]')
              if (handGroup && editing) return dispatch({ type: 'flipOverride', note: { id: handGroup.dataset.noteId! } })
              const note = (e.target as Element).closest<SVGElement>('[data-bar]')
              if (note) dispatch({ type: 'moveTo', bar: Number(note.dataset.bar), beat: Number(note.dataset.beat) })
            }}
          />
        </div>
        {coveredBottom && <div ref={coverRef} aria-hidden style={{ height: coveredBottom }} />}
      </section>
      {corner && <div className="absolute top-2.5 left-2.5 z-10">{corner}</div>}
      {beatCount && <BeatCount count={beatCount} small={phone} />}
      {limbs && (
        <div ref={limbsRef} className="absolute inset-x-0 bottom-0 z-10">
          <LimbsPanel />
        </div>
      )}
      {!standPage && (!asWritten || !phone) && (
        <Segmented
          label="Show the line"
          options={showsOptions}
          value={showsValue}
          onChange={(value) => setDeviceSettings({ notationShows: value })}
          small
          // Beside the play button, centred on it.
          className={`absolute z-10 ${corner ? 'top-4.5 left-16' : 'top-2.5 left-4'}`}
        />
      )}
    </div>
  )
}
