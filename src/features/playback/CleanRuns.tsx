import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cleanRunsOf, useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { CloseIcon, TrashIcon, TrophyIcon } from '@/components/icons'
import { Menu } from '@/components/Menu'
import { Popover } from '@/components/Popover'
import { Sheet } from '@/components/Sheet'
import type { CleanRun } from '@/core'
import { bestCleanBpm, cleanRunDay, newestFirst, oldestFirst } from '@/core'

const PANEL_TITLE = 'Clean runs'

/** The open exercise's clean runs. */
const useOpenCleanRuns = () => useAppStore((s) => cleanRunsOf(s, s.editor.exercise))

/** A clean run's day, as the history lists it: "28 Oct 2026". */
const dayOf = (run: CleanRun) => new Date(run.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** The trophy is the accent's once the exercise has a clean run, the same size either way. */
const trophyClass = (logged: boolean) => (logged ? 'text-accent' : '')

/**
 * Hides the chips that don't fit in the strip's list, oldest first, so none is cut in half, and shows
 * the list's first item, the "+N" button, when any are hidden. Returns how many are hidden. A hidden
 * chip is out of the Tab order and isn't read out.
 */
function fitChips(list: HTMLUListElement): number {
  const more = list.firstElementChild as HTMLElement
  const chips = [...list.querySelectorAll<HTMLElement>('[data-run]')]
  for (const item of [more, ...chips]) item.hidden = false
  const gap = parseFloat(getComputedStyle(list).columnGap)
  const widths = chips.map((chip) => chip.getBoundingClientRect().width)
  const room = list.clientWidth + 0.5
  let hidden = 0
  if (widths.reduce((sum, width) => sum + gap + width, -gap) > room) {
    // From the newest back, in the room the button leaves.
    let used = more.getBoundingClientRect().width
    hidden = chips.length
    while (hidden > 0 && used + gap + widths[hidden - 1] <= room) used += gap + widths[--hidden]
  }
  more.hidden = hidden === 0
  for (const chip of chips.slice(0, hidden)) chip.hidden = true
  return hidden
}

/**
 * The clean runs under the sheet (ADR 0020): a chip per run, "64 · 5 Dec", oldest first, the best
 * in the selection blue, each with a menu to remove it, then "Played it clean at 72", logging one
 * at the tempo now. When the runs don't all fit, the newest are shown, after a "+N" button for the
 * older ones that opens the list of them all. In a narrow row (its container, the row under the
 * sheet) the words are cut short, to leave room for Edit.
 */
export function CleanRunsStrip() {
  const runs = useOpenCleanRuns()
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const logCleanRun = useAppStore((s) => s.logCleanRun)
  const removeCleanRun = useAppStore((s) => s.removeCleanRun)
  const best = bestCleanBpm(runs)
  const now = Date.now()
  const list = useRef<HTMLUListElement>(null)
  const [hidden, setHidden] = useState(0)
  // Before paint, after every render, as a chip's words may have changed.
  useLayoutEffect(() => setHidden(fitChips(list.current!)))
  // And when the list's width changes, which its chips don't affect, or the fonts arrive.
  useLayoutEffect(() => {
    const el = list.current!
    const fit = () => setHidden(fitChips(el))
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    void document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [])
  const older = `${hidden} older clean ${hidden === 1 ? 'run' : 'runs'}`
  // The focus ring is drawn inside a chip, as the list clips what's outside it.
  const chip = 'flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2 font-mono text-xs whitespace-nowrap tabular-nums focus-visible:-outline-offset-2'
  return (
    <div className="flex h-8 min-w-0 items-center gap-2">
      <span className="flex shrink-0 items-center gap-1 text-xs text-mute [&>svg]:size-3.5">
        <TrophyIcon />
        <span className="hidden @min-[56rem]:inline">Clean runs</span>
      </span>
      <ul ref={list} aria-label="Clean runs, oldest first" className="m-0 flex h-7 min-w-0 flex-1 list-none items-center gap-1.5 overflow-hidden p-0">
        <li className="shrink-0">
          {/* One width whatever the count, so the chips' room doesn't depend on it. */}
          <Popover label={older} panelLabel={PANEL_TITLE} icon={`+${hidden}`} buttonClassName={`${chip} w-11 justify-center border-edge bg-card text-mute hover:border-accent`}>
            <CleanRunsPanel />
          </Popover>
        </li>
        {runs.length === 0 && <li className="text-xs whitespace-nowrap text-mute">None yet</li>}
        {oldestFirst(runs).map((run) => (
          <li key={run.at} data-run="" className="shrink-0">
            <Menu
              label={`${run.bpm} BPM, ${dayOf(run)}${run.bpm === best ? ', the best' : ''}`}
              align="left"
              icon={
                <>
                  <span className="font-semibold">{run.bpm}</span>
                  <span className={run.bpm === best ? '' : 'text-mute'}>· {cleanRunDay(run.at, now)}</span>
                </>
              }
              buttonClassName={`${chip} ${run.bpm === best ? 'border-selection bg-select text-selection' : 'border-edge bg-card text-ink hover:border-accent'}`}
              items={[{ label: 'Remove', detail: 'Logged by mistake', onSelect: () => removeCleanRun(run.at) }]}
            />
          </li>
        ))}
      </ul>
      <Button size="sm" onClick={logCleanRun} title="Log a clean run at the tempo now" className="shrink-0 gap-1.5">
        <span className="hidden @min-[56rem]:inline">Played it clean at {bpm}</span>
        <span className="@min-[56rem]:hidden">Clean at {bpm}</span>
      </Button>
    </div>
  )
}

/**
 * The phone's clean runs, in a sheet opened by the button `children` draws, given what opens it and
 * the trophy to show, the accent's once the exercise has a clean run.
 */
export function CleanRunsSheet({ children }: { children: (open: () => void, tick: ReactNode) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const logged = useOpenCleanRuns().length > 0
  return (
    <>
      {children(
        () => setOpen(true),
        <span className={trophyClass(logged)}>
          <TrophyIcon />
        </span>,
      )}
      {open && (
        <Sheet title={PANEL_TITLE} onDone={() => setOpen(false)}>
          <CleanRunsPanel large />
        </Sheet>
      )}
    </>
  )
}

/**
 * Logs a clean run at the tempo now, and lists the runs logged, newest first, the best marked, each
 * with × to drop one logged by mistake. `large` for a finger, with a bin, as the phone's sheet has a cross to close it.
 */
function CleanRunsPanel({ large = false }: { large?: boolean }) {
  const runs = useOpenCleanRuns()
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const logCleanRun = useAppStore((s) => s.logCleanRun)
  const removeCleanRun = useAppStore((s) => s.removeCleanRun)
  const best = bestCleanBpm(runs)
  return (
    <div className={`flex flex-col gap-2 ${large ? 'w-full' : 'w-64 text-sm'}`}>
      <Button variant="primary" size={large ? 'lg' : 'md'} onClick={logCleanRun} className="gap-2">
        <TrophyIcon />
        Played it clean at {bpm} BPM
      </Button>
      {runs.length === 0 ? (
        <p className="m-0 text-mute">Played it through without a slip? Log the tempo, and see how it climbs.</p>
      ) : (
        <ul aria-label="Clean runs, newest first" className="m-0 flex max-h-60 list-none flex-col overflow-auto p-0">
          {newestFirst(runs).map((run) => (
            <li key={run.at} className={`flex items-center gap-2 border-t border-line first:border-t-0 ${large ? 'py-1.5' : 'py-0.5'}`}>
              <span className="w-16 font-semibold tabular-nums">{run.bpm} BPM</span>
              <span className="flex-1 text-mute">{dayOf(run)}</span>
              {run.bpm === best && <span className="text-xs font-semibold text-accent">best</span>}
              <Button variant="ghost" size={large ? 'lg' : 'sm'} icon aria-label={`Remove the clean run at ${run.bpm} BPM on ${dayOf(run)}`} title="Remove" onClick={() => removeCleanRun(run.at)}>
                {large ? <TrashIcon /> : <CloseIcon />}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** A small trophy and the best clean BPM, beside an exercise in a list; nothing before its first clean run. */
export function BestCleanBpm({ runs }: { runs: readonly CleanRun[] | undefined }) {
  const best = bestCleanBpm(runs)
  if (best === undefined) return null
  return (
    <span title={`Played cleanly at up to ${best} BPM`} className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-accent tabular-nums [&>svg]:size-3">
      <TrophyIcon />
      {best}
    </span>
  )
}
