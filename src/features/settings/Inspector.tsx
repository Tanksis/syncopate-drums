import { useId, useRef, useState, type ReactNode } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import { BpmStep } from '@/features/playback/BpmStep'
import { Switch } from '@/components/Switch'
import { NoteInspector } from '@/features/editor/NoteInspector'
import { StepInspector } from '@/features/editor/StepInspector'
import { TempoPresetRows } from '@/features/playback/TempoPresets'
import { Button } from '@/components/Button'
import { ChevronIcon, MinusIcon, PlusIcon } from '@/components/icons'
import { Segmented } from '@/components/Segmented'
import { keepFocus } from '@/components/keepFocus'
import type { Exercise } from '@/core'
import { isKitExercise, isRudiment, loopLabel, patternById, rhythmTip, swingLabel, tapTempo } from '@/core'
import {
  BASS_DRUM_OPTIONS,
  HIHAT_FOOT_OPTIONS,
  HihatFootChoice,
  LEAD_HANDS,
  LeadHandChoice,
  PatternPicker,
  ResetOverrides,
  STICKING_MODES,
  StickingModeChoice,
  Swing,
  TimeSignatureChoice,
} from './SettingsSidebar'
import { StrokeButtons } from './StrokeButtons'

const SECTIONS = ['Time', 'Groove', 'Sticking', 'Strokes', 'Playback', 'Practice tip', 'Tempo presets'] as const
type SectionName = (typeof SECTIONS)[number]
type RowName = 'Meter' | 'Swing' | 'Pattern' | 'Bass drum' | 'Hi-hat foot' | 'Mode' | 'Lead' | 'Tempo' | 'Count-in' | 'Loop' | 'Call and response' | 'Click'

/**
 * The sections shown for this exercise, each with its rows. A rudiment keeps its written pattern and
 * sticking mode. The darbuka has no swing, feet or sticking mode; it has its strokes, and a rhythm its tip.
 */
export function practiceInspectorRows(exercise: Exercise): Partial<Record<SectionName, RowName[]>> {
  // The presets' rows are their own (`TempoPresetRows`), as are the strokes' buttons and the tip.
  const playing = { Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'] satisfies RowName[], 'Tempo presets': [] }
  if (!isKitExercise(exercise)) {
    return { Time: ['Meter'], Strokes: ['Lead'], ...playing, ...(rhythmTip(exercise.id) && { 'Practice tip': [] }) }
  }
  const rudiment = isRudiment(exercise.id)
  return {
    Time: ['Meter', 'Swing'],
    Groove: [...(rudiment ? [] : ['Pattern' as const]), 'Bass drum', 'Hi-hat foot'],
    Sticking: [...(rudiment ? [] : ['Mode' as const]), 'Lead'],
    ...playing,
  }
}

/**
 * The practice settings as label-and-value rows in sections that fold (remembered on the device).
 * A row's value opens its control in place.
 */
export function Inspector() {
  const stored = useAppStore((s) => s.device.inspectorCollapsedSections)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const exercise = useAppStore((s) => s.editor.exercise)
  const editing = useAppStore((s) => s.editing)
  // While editing, the practice sections fold under the note and the bar; one opened then stays
  // open until editing ends, and the folds kept for practising are left as they were.
  const [openedWhileEditing, setOpenedWhileEditing] = useState<readonly SectionName[]>([])
  if (!editing && openedWhileEditing.length > 0) setOpenedWhileEditing([])
  const rows = practiceInspectorRows(exercise)
  const collapsed = (section: SectionName) => (editing ? !openedWhileEditing.includes(section) : stored.includes(section))
  const toggleSection = (section: SectionName) => {
    if (editing) {
      setOpenedWhileEditing((opened) => (opened.includes(section) ? opened.filter((item) => item !== section) : [...opened, section]))
      return
    }
    const next = stored.includes(section) ? stored.filter((item) => item !== section) : [...stored, section]
    setDeviceSettings({ inspectorCollapsedSections: next })
  }
  return (
    <div className="flex flex-col gap-1">
      {editing && (isKitExercise(exercise) ? <NoteInspector /> : <StepInspector />)}
      {SECTIONS.filter((section) => rows[section]).map((section) => (
        <InspectorSection key={section} name={section} collapsed={collapsed(section)} onToggle={() => toggleSection(section)}>
          {rows[section]?.map((row) => (
            <InspectorRow key={row} name={row} />
          ))}
          {/* Under Mode, which the changed hands depart from. */}
          {section === 'Sticking' && rows.Sticking?.includes('Mode') && <ResetOverrides />}
          {section === 'Strokes' && <StrokeButtons />}
          {section === 'Tempo presets' && <TempoPresetRows />}
          {section === 'Practice tip' && <p className="m-0 px-1 text-sm text-mute">{rhythmTip(exercise.id)}</p>}
        </InspectorSection>
      ))}
    </div>
  )
}

function InspectorSection({ name, collapsed, onToggle, children }: { name: SectionName; collapsed: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId()
  return (
    <section className="border-b border-line py-1">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={id}
          onMouseDown={keepFocus}
          onClick={onToggle}
          className="flex h-9 w-full cursor-pointer items-center justify-between border-0 bg-transparent px-1 text-left text-[13px] font-semibold text-ink"
        >
          {name}
          <span className={collapsed ? '-rotate-90' : ''}>
            <ChevronIcon />
          </span>
        </button>
      </h2>
      <div id={id} hidden={collapsed} className="flex flex-col gap-1 pb-2">
        {children}
      </div>
    </section>
  )
}

/** One setting's row: its value, read from the exercise or the device, and the control it opens. */
function InspectorRow({ name }: { name: RowName }) {
  switch (name) {
    case 'Swing':
    case 'Pattern':
    case 'Bass drum':
    case 'Hi-hat foot':
    case 'Mode':
      return <KitRow name={name} />
    default:
      return <PracticeRow name={name} />
  }
}

type KitRowName = 'Swing' | 'Pattern' | 'Bass drum' | 'Hi-hat foot' | 'Mode'

/** A row only a kit exercise has. */
function KitRow({ name }: { name: KitRowName }) {
  const { practice, sticking, timeSignature } = useAppStore((s) => kitEditor(s).exercise)
  switch (name) {
    case 'Swing':
      return <SettingRow name={name} value={swingLabel(practice.swing, timeSignature)} control={<Swing />} />
    case 'Pattern':
      return <SettingRow name={name} value={patternById(practice.pattern).name} control={<PatternPicker />} />
    case 'Bass drum':
      return <SettingRow name={name} value={labelOf(BASS_DRUM_OPTIONS, practice.bassDrum)} control={<BassDrumControl />} />
    case 'Hi-hat foot':
      return <SettingRow name={name} value={HIHAT_FOOT_OPTIONS[practice.hihatFoot].label} control={<HihatFootChoice />} />
    case 'Mode':
      return <SettingRow name={name} value={labelOf(STICKING_MODES, sticking)} control={<StickingModeChoice />} />
  }
}

/** A row either instrument's exercise has. */
function PracticeRow({ name }: { name: Exclude<RowName, KitRowName> }) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const countIn = useAppStore((s) => s.device.countIn)
  const callAndResponse = useAppStore((s) => s.device.callAndResponse)
  const clickMuted = useAppStore((s) => s.device.clickMuted)
  const { practice, timeSignature } = exercise
  switch (name) {
    case 'Meter':
      // Set when a darbuka exercise is made, so it has nothing to open.
      if (!isKitExercise(exercise)) return <FixedRow name={name} value={timeSignature} />
      return <SettingRow name={name} value={timeSignature} control={<TimeSignatureChoice />} />
    case 'Lead':
      return <SettingRow name={name} value={labelOf(LEAD_HANDS, exercise.leadHand)} control={<LeadHandChoice />} />
    case 'Tempo':
      return <SettingRow name={name} value={`${practice.bpm} BPM`} control={<TempoControl />} />
    case 'Count-in':
      return <Switch row label={name} checked={countIn} onChange={(on) => setDeviceSettings({countIn: on})} />
    case 'Loop':
      return <SettingRow name={name} value={loopLabel(practice.loopRange, exercise.bars.length)} control={<LoopControl />} />
    case 'Call and response':
      return <Switch row label={name} checked={callAndResponse} onChange={(on) => setDeviceSettings({ callAndResponse: on })} />
    case 'Click':
      return <Switch row label={name} checked={!clickMuted} onChange={(on) => setDeviceSettings({clickMuted: !on})} />
  }
}

/** The loop is set on the bar ruler; here it can only go back to all bars. */
function LoopControl() {
  const looping = useAppStore((s) => s.editor.exercise.practice.loopRange !== null)
  const loopAll = useAppStore((s) => s.loopAll)
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-mute">Drag across the bar ruler over the sheet to loop bars, or click one bar. A double-click there loops all bars.</p>
      <Button size="sm" disabled={!looping} onClick={loopAll}>
        All bars
      </Button>
    </div>
  )
}

/** The label an option table gives a value. */
const labelOf = <T,>(options: readonly { value: T; label: string }[], value: T) => options.find((option) => option.value === value)?.label ?? String(value)

/** A row that only says its value, placed as `SettingRow` does. */
function FixedRow({ name, value }: { name: RowName; value: string }) {
  return (
    <div className="px-1">
      <div className="flex min-h-9 items-center justify-between gap-2 text-sm">
        <span className="text-mute">{name}</span>
        <span className="px-2 font-semibold text-ink">{value}</span>
      </div>
    </div>
  )
}

/** A setting's name and its value; the value, named for its setting, opens the control under the row. */
function SettingRow({ name, value, control }: { name: RowName; value: string; control: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="px-1">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className="text-sm text-mute">{name}</span>
        <button
          type="button"
          aria-label={`${name}: ${value}`}
          aria-expanded={open}
          aria-controls={id}
          onMouseDown={keepFocus}
          onClick={() => setOpen((wasOpen) => !wasOpen)}
          className="min-h-8 cursor-pointer rounded-sm border-0 bg-transparent px-2 text-right text-sm font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {value}
        </button>
      </div>
      {open && (
        <div id={id} className="flex flex-col gap-2 py-2">
          {control}
        </div>
      )}
    </div>
  )
}

function BassDrumControl() {
  const value = useAppStore((s) => kitEditor(s).exercise.practice.bassDrum)
  const setBassDrum = useAppStore((s) => s.setBassDrum)
  return <Segmented label="Bass drum" fill options={BASS_DRUM_OPTIONS} value={value} onChange={setBassDrum} />
}

function TempoControl() {
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const tapTimes = useRef<number[]>([])
  const tap = () => {
    tapTimes.current = [...tapTimes.current, performance.now()].slice(-5)
    const next = tapTempo(tapTimes.current)
    if (next !== undefined) useAppStore.getState().setBpm(next)
  }
  const stepClass = 'size-8 rounded-md border border-edge bg-card text-ink hover:text-accent'
  return (
    <div className="flex items-center gap-2">
      <BpmStep step={-1} className={stepClass}>
        <MinusIcon />
      </BpmStep>
      <span aria-live="polite" className="min-w-16 text-center font-mono tabular-nums">
        {bpm} BPM
      </span>
      <BpmStep step={1} className={stepClass}>
        <PlusIcon />
      </BpmStep>
      <Button onPointerDown={(event) => event.button === 0 && tap()} onClick={(event) => event.detail === 0 && tap()}>
        Tap
      </Button>
    </div>
  )
}
