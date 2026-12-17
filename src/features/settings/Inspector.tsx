import { useId, useRef, useState, type ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { BpmStep } from '@/features/playback/BpmStep'
import { Switch } from '@/components/Switch'
import { NoteInspector } from '@/features/editor/NoteInspector'
import { StepInspector } from '@/features/editor/StepInspector'
import { TempoPresetRows } from '@/features/playback/TempoPresets'
import { Button } from '@/components/Button'
import { ChevronIcon, MinusIcon, PlusIcon } from '@/components/icons'
import { keepFocus } from '@/components/keepFocus'
import { isKitExercise, rhythmTip, tapTempo } from '@/core'
import {
  BassDrumChoice,
  HihatFootChoice,
  LeadHandChoice,
  PatternPicker,
  ResetOverrides,
  StickingModeChoice,
  Swing,
  TimeSignatureChoice,
} from './SettingsSidebar'
import { SECTIONS, SWITCH_ROWS, isSwitchRow, practiceRows, settingValue, type RowName, type SectionName, type ValueRowName } from './practiceRows'
import { StrokeButtons } from './StrokeButtons'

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
  // open until editing ends, and the folds kept for practicing are left as they were.
  const [openedWhileEditing, setOpenedWhileEditing] = useState<readonly SectionName[]>([])
  if (!editing && openedWhileEditing.length > 0) setOpenedWhileEditing([])
  const rows = practiceRows(exercise)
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

/** What each row opens. */
const CONTROLS: Record<ValueRowName, ReactNode> = {
  Meter: <TimeSignatureChoice />,
  Swing: <Swing />,
  Pattern: <PatternPicker />,
  'Bass drum': <BassDrumChoice />,
  'Hi-hat foot': <HihatFootChoice />,
  Mode: <StickingModeChoice />,
  Lead: <LeadHandChoice />,
  Tempo: <TempoControl />,
  Loop: <LoopControl />,
}

/** One setting's row: its value, read from the exercise or the device, and the control it opens. */
function InspectorRow({ name }: { name: RowName }) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const device = useAppStore((s) => s.device)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  if (isSwitchRow(name)) {
    const { isOn, set } = SWITCH_ROWS[name]
    return <Switch row label={name} checked={isOn(device)} onChange={(on) => setDeviceSettings(set(on))} />
  }
  const value = settingValue(name, exercise)
  // Set when a darbuka exercise is made, so it has nothing to open.
  if (name === 'Meter' && !isKitExercise(exercise)) return <FixedRow name={name} value={value} />
  return <SettingRow name={name} value={value} control={CONTROLS[name]} />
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
