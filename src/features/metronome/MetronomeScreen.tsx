import type { ReactNode } from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { tapTempo } from '@/core'
import { BpmStep } from '@/features/playback/BpmStep'
import { setManualMetronomeBpm, toggleMetronome } from '@/features/playback/transport'
import { BeatBlocks } from './BeatBlocks'
import { DIAL_SIZE, Dial } from './Dial'
import { RhythmSheet } from './RhythmSheet'
import { SoundSheet } from './SoundSheet'
import { MiniClicks } from './Clicks'
import { GapButton } from './Trainer'
import { Flash } from './BeatVisuals'
import { useMetronomeBeat } from './useMetronomeBeat'

/** The − and + beside Play. */
const stepClass = 'size-13 short:size-11 rounded-md border-edge bg-card text-2xl/none active:border-accent active:text-accent'

/**
 * The phone's Metronome screen (ADR 0020), three things on it: the beat blocks with the bounce at
 * the top; the tempo wheel in the middle, − and + beside it; Play in thumb reach, with Tap and Gap beside
 * it. Between the blocks and the wheel, three round buttons open sheets: Meter (the time
 * signature), Clicks (the clicks per beat, shown as a tiny line and dots) and More (sound, volume,
 * visual and trainer). It fits the screen without scrolling: the wheel takes the room the rest leaves, and on a
 * short screen the rest is drawn smaller. Turned sideways (`landscape`), the wheel is on the left,
 * as tall as the screen allows, and the rest is stacked beside it.
 */
export function MetronomeScreen({ landscape = false }: { landscape?: boolean }) {
  const { beat, phase, bpm } = useMetronomeBeat()
  const tap = useTapTempo()
  const [soundOpen, setSoundOpen] = useState(false)
  const [rhythmOpen, setRhythmOpen] = useState(false)
  const buttons = <RoundButtons onRhythm={() => setRhythmOpen(true)} onMore={() => setSoundOpen(true)} />
  const blocks = <BeatBlocks beat={beat} tall={landscape} />
  const steps = (dial: ReactNode) => (
    <div className="flex h-full min-h-0 w-full items-center justify-center gap-1">
      <BpmStep step={-1} tempo="metronome" className={stepClass}>
        <span aria-hidden>−</span>
      </BpmStep>
      {dial}
      <BpmStep step={1} tempo="metronome" className={stepClass}>
        <span aria-hidden>+</span>
      </BpmStep>
    </div>
  )
  const play = (
    <div className={`flex items-center justify-center ${landscape ? 'gap-1.5 min-[760px]:gap-3' : 'gap-3 pb-5 short:pb-3'}`}>
      <TapTempo tap={tap} className={landscape ? 'w-14 min-[760px]:w-22' : 'w-22'}>
        Tap
      </TapTempo>
      <PlayButton />
      <GapButton phase={phase} />
    </div>
  )
  const sheets = (
    <>
      {soundOpen && <SoundSheet onDone={() => setSoundOpen(false)} />}
      {rhythmOpen && <RhythmSheet onDone={() => setRhythmOpen(false)} />}
    </>
  )
  if (landscape)
    return (
      <main aria-label="Metronome" className="relative flex min-h-0 flex-1 items-center gap-2 overflow-auto bg-bg pr-[max(0.5rem,env(safe-area-inset-right))] pl-2 min-[760px]:gap-6 min-[760px]:pl-6">
        <Flash />
        <FitDial beat={beat} bpm={bpm} className="h-full w-[42%] min-w-0 max-w-80" />
        <div className="flex min-w-80 flex-1 flex-col gap-2.5 py-2 [@media(max-height:335px)]:gap-1 [@media(max-height:335px)]:py-1">
          {blocks}
          {buttons}
          <div className="flex items-center justify-center gap-1.5 min-[760px]:gap-3">
            <BpmStep step={-1} tempo="metronome" className={stepClass}>
              <span aria-hidden>−</span>
            </BpmStep>
            {play}
            <BpmStep step={1} tempo="metronome" className={stepClass}>
              <span aria-hidden>+</span>
            </BpmStep>
          </div>
        </div>
        {sheets}
      </main>
    )
  return (
    <main aria-label="Metronome" className="relative flex min-h-0 flex-1 flex-col overflow-auto bg-bg">
      <Flash />
      <div className="px-4 pt-1">{blocks}</div>
      <div className="px-4 pt-3 short:pt-2">{buttons}</div>
      <div className="flex min-h-0 flex-[1_1_0] items-center justify-center px-2">{steps(<FitDial beat={beat} bpm={bpm} className="h-full min-w-0 flex-1 py-3 short:py-2" />)}</div>
      {play}
      {sheets}
    </main>
  )
}

/**
 * Meter, Clicks and More: three round buttons, each showing its value (the time signature, the
 * clicks as a tiny line and dots, a ⋯), under its name. Meter and Clicks open the rhythm's sheet or
 * panel, More the sound, volume and visual.
 */
export function RoundButtons({ onRhythm, onMore, large = false }: { onRhythm: () => void; onMore: () => void; large?: boolean }) {
  const { beats, noteValue, clicks, clickLevels } = useAppStore((s) => s.device.metronome)
  return (
    <div className={`flex justify-center ${large ? 'gap-10' : 'gap-6'}`}>
      <RoundButton label="Meter" large={large} onClick={onRhythm}>
        <b className="font-sans text-base tabular-nums short:text-sm">
          {beats}/{noteValue}
        </b>
      </RoundButton>
      <RoundButton label="Clicks" large={large} onClick={onRhythm}>
        <span className="short:scale-75"><MiniClicks clicks={clicks} clickLevels={clickLevels} /></span>
      </RoundButton>
      <RoundButton label="More" large={large} onClick={onMore}>
        <span aria-hidden className="text-lg/none font-bold">
          ⋯
        </span>
      </RoundButton>
    </div>
  )
}

/** A round button showing its value, its name under it. */
function RoundButton({ label, large, onClick, children }: { label: string; large: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onMouseDown={keepFocus}
        onClick={onClick}
        className={`flex ${large ? 'size-16' : 'size-14 short:size-12'} cursor-pointer touch-manipulation items-center justify-center rounded-full border border-edge bg-card text-ink hover:border-accent active:bg-hover`}
      >
        {children}
      </button>
      <span className="text-xs text-mute">{label}</span>
    </span>
  )
}

/** The smallest the dial is drawn, in px, however short the screen; below it the screen scrolls. */
const MIN_DIAL = 140

/** The dial, as large as the room its box (`className`) leaves allows, up to its full size. */
function FitDial({ beat, bpm, className }: { beat: number | undefined; bpm: number; className: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(DIAL_SIZE)
  useLayoutEffect(() => {
    const el = ref.current!
    const observer = new ResizeObserver(() => {
      const { paddingTop, paddingBottom } = getComputedStyle(el)
      const room = Math.min(el.clientWidth - 32, el.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom))
      setSize(Math.floor(Math.max(MIN_DIAL, Math.min(DIAL_SIZE, room))))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    // Its height is the room left, not the dial's, so the dial never pushes the rest down.
    <div ref={ref} className={`flex items-center justify-center ${className}`}>
      <Dial beat={beat} bpm={bpm} size={size} />
    </div>
  )
}

/** Plays the metronome from beat 1, stopping an exercise that's playing, or stops it; `className` sizes it. */
export function PlayButton({ className = 'size-19 short:size-16' }: { className?: string }) {
  const playing = useAppStore((s) => s.metronomePlaying)
  return (
    <button
      type="button"
      aria-label={playing ? 'Stop' : 'Play'}
      onMouseDown={keepFocus}
      onClick={toggleMetronome}
      className={`flex ${className} shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-play-button-edge bg-play-button text-2xl/none text-on-play-button select-none active:opacity-80`}
    >
      <span aria-hidden>{playing ? '■' : '▶'}</span>
    </button>
  )
}

/** How many taps are kept: tapTempo reads the gaps between the last few. */
const TAPS_KEPT = 5

/** A tap of the tempo: from the second tap on, it sets the tempo from the drummer's taps. */
export function useTapTempo(): () => void {
  const taps = useRef<number[]>([])
  return useCallback(() => {
    taps.current = [...taps.current, performance.now()].slice(-TAPS_KEPT)
    const bpm = tapTempo(taps.current)
    if (bpm !== undefined) setManualMetronomeBpm(bpm)
  }, [])
}

/** The button that taps the tempo (`useTapTempo`'s `tap`). */
export function TapTempo({ tap, className, children }: { tap: () => void; className: string; children: ReactNode }) {
  return (
    <Button
      size="lg"
      // A tap counts as the finger lands, not as it lifts; the keyboard (detail 0) clicks.
      onPointerDown={(e) => e.button === 0 && tap()}
      onClick={(e) => e.detail === 0 && tap()}
      className={className}
    >
      {children}
    </Button>
  )
}
