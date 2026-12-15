import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { SettingGroup } from '@/components/SettingGroup'
import { keepFocus } from '@/components/keepFocus'
import type { ClickLevel, ClicksPerBeat } from '@/core'
import { CLICKS_PER_BEAT, CLICK_SHORTCUTS, TICKS_PER_BEAT, clickPatternName, clickSyllables, cycleClickLevel, plainClicks } from '@/core'
import { playhead } from '@/features/playback/engine'

/**
 * How many clicks each beat has, then the beat drawn as a line to the next with a dot where each
 * click falls, under its counting syllable. The first mark is the beat itself, a small numbered
 * square, set by its block; each other dot is tapped to cycle Soft (small), Normal (large) and Off
 * (a dashed ring). The click being heard is lit while it plays. Under it, the rhythm's name when it
 * is a common one, and the Start from shortcuts, each a tiny line and dots. `compact` for the
 * desktop's settings sidebar and a mouse, headed as its groups are.
 */
export function ClicksPerBeatEditor({ compact = false }: { compact?: boolean }) {
  const { clicks, clickLevels } = useAppStore((s) => s.device.metronome)
  const setMetronome = useAppStore((s) => s.setMetronome)
  const heard = useHeardClick()
  const name = clickPatternName(clicks, clickLevels)
  const syllables = clickSyllables(clicks)
  const setLevel = (i: number, level: ClickLevel) => setMetronome({ clickLevels: clickLevels.map((l, j) => (j === i ? level : l)) })

  const body = (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Clicks per beat" className="grid grid-cols-5 gap-1.5">
        {CLICKS_PER_BEAT.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === clicks}
            onMouseDown={keepFocus}
            onClick={() => n !== clicks && setMetronome(plainClicks(n))}
            className={`flex ${compact ? 'h-8' : 'h-11'} cursor-pointer touch-manipulation items-center justify-center rounded-lg border font-mono text-sm tabular-nums ${
              n === clicks ? 'border-ink bg-select font-semibold text-ink' : 'border-line bg-card text-mute hover:text-ink'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {/* The beat, as a line from this beat to the next: the dots sit on it where the clicks fall. */}
      <div role="group" aria-label="The clicks in one beat" className={`relative mx-3 ${compact ? 'h-14' : 'h-16'}`}>
        <span aria-hidden className="absolute top-4 right-0 left-0 h-px bg-edge" />
        {/* The next beat, faint, where the line ends. */}
        <span aria-hidden className="absolute top-4 right-0 size-2 translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-edge" />
        {syllables.map((syllable, i) => {
          const left = `${(i / clicks) * 100}%`
          const lit = heard === i
          if (i === 0)
            return (
              <span key={i} className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1.5" style={{ left }}>
                <span
                  aria-label="The beat, set by its block"
                  className={`mt-1.5 flex size-5 items-center justify-center rounded-[3px] font-mono text-[11px] font-bold ${lit ? 'bg-selection text-on-accent' : 'bg-ink text-bg'}`}
                >
                  1
                </span>
                <span className="text-xs text-mute">{syllable}</span>
              </span>
            )
          const level = clickLevels[i - 1] ?? 'soft'
          return (
            <span key={i} className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1.5" style={{ left }}>
              <button
                type="button"
                aria-label={`Click ${i + 1}, ${syllable}: ${level}`}
                title="Soft, Normal or Off"
                onMouseDown={keepFocus}
                onClick={() => setLevel(i - 1, cycleClickLevel(level))}
                className="flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-full border-0 bg-transparent"
              >
                <ClickDot level={level} lit={lit} />
              </button>
              <span className="-mt-1.5 text-xs text-mute">{syllable}</span>
            </span>
          )
        })}
      </div>
      <p aria-live="polite" className="m-0 min-h-5 text-sm text-mute">
        {name ? `This is ${name}.` : ' '}
      </p>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-mute">Start from</span>
        <div className="grid grid-cols-4 gap-1.5">
          {CLICK_SHORTCUTS.map((shortcut) => {
            const on = shortcut.clicks === clicks && shortcut.clickLevels.every((l, i) => l === clickLevels[i])
            return (
              <button
                key={shortcut.name}
                type="button"
                aria-pressed={on}
                onMouseDown={keepFocus}
                onClick={() => setMetronome({ clicks: shortcut.clicks, clickLevels: [...shortcut.clickLevels] })}
                className={`flex ${compact ? 'h-12' : 'h-14'} cursor-pointer touch-manipulation flex-col items-center justify-center gap-1 rounded-lg border text-[11px] ${
                  on ? 'border-ink bg-select text-ink' : 'border-line bg-card text-mute hover:text-ink'
                }`}
              >
                <MiniClicks clicks={shortcut.clicks} clickLevels={shortcut.clickLevels} />
                {shortcut.name}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
  if (compact)
    return (
      <SettingGroup title="Clicks per beat" aside={<span className="font-mono text-xs text-mute">{clicks}</span>}>
        {body}
      </SettingGroup>
    )
  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold">Clicks per beat</span>
      {body}
    </div>
  )
}

/** A click's dot on the line: Soft small, Normal large, Off a dashed ring; lit in the selection blue as it is heard. */
function ClickDot({ level, lit }: { level: ClickLevel; lit: boolean }) {
  if (level === 'off') return <span className="size-3.5 rounded-full border-[1.5px] border-dashed border-edge" />
  const size = level === 'normal' ? 'size-4' : 'size-2.5'
  return <span className={`${size} rounded-full ${lit ? 'bg-selection' : 'bg-ink'}`} />
}

/** A beat's clicks drawn tiny, as on the shortcuts and the phone's Clicks button: the beat a square, the others dots or rings. */
export function MiniClicks({ clicks, clickLevels }: { clicks: ClicksPerBeat; clickLevels: readonly ClickLevel[] }) {
  return (
    <span aria-hidden className="relative block h-3 w-12">
      <span className="absolute top-1/2 right-0 left-0 h-px bg-edge" />
      {Array.from({ length: clicks }, (_, i) => {
        const level = i === 0 ? 'beat' : (clickLevels[i - 1] ?? 'soft')
        const look =
          level === 'beat'
            ? 'size-2 rounded-[1px] bg-ink'
            : level === 'off'
              ? 'size-1.5 rounded-full border border-dashed border-edge'
              : level === 'normal'
                ? 'size-2 rounded-full bg-ink'
                : 'size-1.5 rounded-full bg-ink'
        return <span key={i} className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${look}`} style={{ left: `${(i / clicks) * 100}%` }} />
      })}
    </span>
  )
}

/** Which click of the beat is heard now, counted from 0 (the beat), while the metronome plays; undefined otherwise. */
function useHeardClick(): number | undefined {
  const playing = useAppStore((s) => s.metronomePlaying)
  const clicks = useAppStore((s) => s.device.metronome.clicks)
  const [click, setClick] = useState<number | undefined>(undefined)
  useEffect(() => {
    setClick(undefined)
    if (!playing) return
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      setClick(head ? Math.floor(((head.position.tick % TICKS_PER_BEAT) * clicks) / TICKS_PER_BEAT) : undefined)
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, clicks])
  return click
}
