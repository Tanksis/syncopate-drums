import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { SettingGroup } from '@/components/SettingGroup'
import { Sheet } from '@/components/Sheet'
import { MAX_BEATS, NOTE_VALUES, withTimeSignature } from '@/core'
import { ClicksPerBeatEditor } from './Clicks'

/**
 * The phone's Rhythm sheet: the time signature between its beats and note-value steppers (a change
 * resets the blocks) and the clicks per beat.
 */
export function RhythmSheet({ onDone }: { onDone: () => void }) {
  return (
    <Sheet title="Rhythm" onDone={onDone} scrollBody>
      <TimeSignature />
      <ClicksPerBeatEditor />
    </Sheet>
  )
}

/**
 * The time signature, with the beats' stepper on its left and the note value's on its right.
 * `compact` draws it smaller, for the desktop's settings sidebar and a mouse, headed as its groups are.
 */
export function TimeSignature({ compact = false }: { compact?: boolean }) {
  const metronome = useAppStore((s) => s.device.metronome)
  const setMetronome = useAppStore((s) => s.setMetronome)
  const { beats, noteValue } = metronome
  const noteIndex = NOTE_VALUES.indexOf(noteValue)
  const change = (nextBeats: number, nextNoteValue = noteValue) => setMetronome(withTimeSignature(metronome, nextBeats, nextNoteValue))
  const card = (
    <div className={`grid grid-cols-3 items-center rounded-2xl border border-line bg-card ${compact ? 'p-2' : 'p-3'}`}>
      <Stepper
        compact={compact}
        label="Beats"
        more={{ name: 'More beats', disabled: beats >= MAX_BEATS, onClick: () => change(beats + 1) }}
        fewer={{ name: 'Fewer beats', disabled: beats <= 1, onClick: () => change(beats - 1) }}
      />
      <div
        role="img"
        aria-label={`Time signature ${beats}/${noteValue}`}
        className={`flex flex-col items-center font-sans font-bold tabular-nums ${compact ? 'text-[40px]/[0.95]' : 'text-5xl/[0.95]'}`}
      >
        <span>{beats}</span>
        <span>{noteValue}</span>
      </div>
      <Stepper
        compact={compact}
        label="Note"
        more={{ name: 'Shorter note value', disabled: noteIndex === NOTE_VALUES.length - 1, onClick: () => change(beats, NOTE_VALUES[noteIndex + 1]) }}
        fewer={{ name: 'Longer note value', disabled: noteIndex === 0, onClick: () => change(beats, NOTE_VALUES[noteIndex - 1]) }}
      />
    </div>
  )
  if (compact) return <SettingGroup title="Time signature">{card}</SettingGroup>
  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold">Time signature</span>
      {card}
    </div>
  )
}

interface Step {
  name: string
  disabled: boolean
  onClick: () => void
}

/** + over its label over −. */
function Stepper({ label, more, fewer, compact }: { label: string; more: Step; fewer: Step; compact: boolean }) {
  const step = (s: Step, glyph: ReactNode) => (
    <Button
      size={compact ? 'md' : 'lg'}
      aria-label={s.name}
      disabled={s.disabled}
      onClick={s.onClick}
      className={`rounded-xl border-edge ${compact ? 'h-8 w-10 text-lg/none' : 'w-12 text-xl'}`}
    >
      <span aria-hidden>{glyph}</span>
    </Button>
  )
  return (
    <div className="flex flex-col items-center gap-1">
      {step(more, '+')}
      <span className="text-xs text-mute">{label}</span>
      {step(fewer, '−')}
    </div>
  )
}
