import { useAppStore } from '@/app/store'
import { MinusIcon, PlusIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import type { gapPhase } from '@/core'
import { BpmStep } from '@/features/playback/BpmStep'
import { CellFace, Lamp, cellClass, panelClass, panelStepClass } from '@/features/playback/PracticePanel'
import { MiniClicks } from './Clicks'
import { PlayButton, tapPress } from './MetronomeScreen'

/**
 * The phone's foot on the Metronome, the same panel as Practice's (ADR 0023): Play, then Tap in the
 * display beside it, over a strip of Meter, Clicks and Gap, each its name over its value. Meter and
 * Clicks open the rhythm sheet; Gap switches the trainer's gap. `steps` puts − and + either side of
 * Tap, for a phone held sideways, where the dial has no room beside it for them.
 */
export function MetronomePanel({ tap, phase, onRhythm, steps = false }: { tap: () => void; phase: ReturnType<typeof gapPhase>; onRhythm: () => void; steps?: boolean }) {
  const { beats, noteValue, clicks, clickLevels } = useAppStore((s) => s.device.metronome)
  return (
    <div aria-label="Metronome controls" role="toolbar" className={panelClass}>
      <div className="flex gap-1.5 p-1.5">
        <PlayButton className="h-11 w-17 text-lg/none" />
        <div className="flex h-11 min-w-0 flex-1 items-center rounded-md bg-display">
          {steps && (
            <BpmStep step={-1} tempo="metronome" className={panelStepClass}>
              <MinusIcon />
            </BpmStep>
          )}
          <button
            type="button"
            {...tapPress(tap)}
            onMouseDown={keepFocus}
            className="h-11 min-w-0 flex-1 cursor-pointer touch-manipulation rounded-md border-0 bg-transparent font-semibold text-ink select-none active:text-accent [-webkit-touch-callout:none]"
          >
            Tap
          </button>
          {steps && (
            <BpmStep step={1} tempo="metronome" className={panelStepClass}>
              <PlusIcon />
            </BpmStep>
          )}
        </div>
      </div>
      {/* Gap's is the widest, for its bar count as it plays. */}
      <div className="grid grid-cols-[1fr_1fr_1.5fr] border-t border-line">
        <button type="button" aria-haspopup="dialog" onMouseDown={keepFocus} onClick={onRhythm} className={`${cellClass} bg-transparent text-ink`}>
          <CellFace name="Meter" value={`${beats}/${noteValue}`} />
        </button>
        <button type="button" aria-haspopup="dialog" onMouseDown={keepFocus} onClick={onRhythm} className={`${cellClass} bg-transparent text-ink`}>
          {/* A line high, as the other cells' values are, so the names line up. */}
          <CellFace name="Clicks" value={<span className="flex h-[1.25em] items-center"><MiniClicks clicks={clicks} clickLevels={clickLevels} /></span>} />
          <span className="sr-only">{clicks} per beat</span>
        </button>
        <GapCell phase={phase} />
      </div>
    </div>
  )
}

/** Gap, on or off, with a lamp lit while it's on; as it plays, whether the bar is clicked or silent and which of how many it is. */
function GapCell({ phase }: { phase: ReturnType<typeof gapPhase> }) {
  const enabled = useAppStore((s) => s.device.metronome.gap)
  const setMetronome = useAppStore((s) => s.setMetronome)
  return (
    <button
      type="button"
      aria-pressed={enabled}
      title="Alternate bars of click and silence. Set the lengths under Trainer in Metronome settings."
      onMouseDown={keepFocus}
      onClick={() => setMetronome({ gap: !enabled })}
      className={`${cellClass} bg-transparent ${enabled ? 'text-ink' : 'text-mute'}`}
    >
      <CellFace
        name="Gap"
        value={
          <>
            <Lamp on={enabled} />
            {phase ? `${phase.silent ? 'Silent' : 'On'} ${phase.bar}/${phase.total}` : enabled ? 'On' : 'Off'}
          </>
        }
      />
    </button>
  )
}
