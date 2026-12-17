import type { ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { FixedRow, SettingsGroup, SettingsList, StepperRow, SwitchRow, ValueRow, stepperClass, stepperNumberClass } from '@/components/SettingsList'
import { FullScreenHeading } from '@/components/Sidebar'
import { MinusIcon, PlusIcon } from '@/components/icons'
import type { Layer } from '@/core'
import { isKitExercise, rhythmTip } from '@/core'
import { BpmStep } from '@/features/playback/BpmStep'
import { BpmInput } from '@/features/playback/TransportControls'
import {
  BassDrumChoice,
  HihatFootChoice,
  LeadHandChoice,
  MixRow,
  PatternList,
  ResetOverrides,
  StickingModeChoice,
  Swing,
  TimeSignatureChoice,
} from './SettingsSidebar'
import { StrokeButtons } from './StrokeButtons'
import { SWITCH_ROWS, isSwitchRow, practiceRows, settingValue, type RowName, type SectionName, type ValueRowName } from './practiceRows'

/** The desktop's sections, with Playback first. The tempo presets are set from Practice's panel. */
const PHONE_SECTIONS: readonly SectionName[] = ['Playback', 'Time', 'Groove', 'Sticking', 'Strokes', 'Practice tip']

/** Set in Practice's panel, under Play, so left out here. */
const IN_THE_PANEL: readonly RowName[] = ['Loop', 'Click']

/** What each row opens. The tempo is set in its own row, and the loop in Practice's panel. */
const CONTROLS: Record<Exclude<ValueRowName, 'Tempo' | 'Loop'>, ReactNode> = {
  Meter: <TimeSignatureChoice phone />,
  Swing: <Swing phone />,
  Pattern: <PatternList />,
  'Bass drum': <BassDrumChoice phone />,
  'Hi-hat foot': <HihatFootChoice phone />,
  Mode: <StickingModeChoice phone />,
  Lead: <LeadHandChoice phone />,
}

/**
 * Practice's settings over the whole phone screen: one scrolling list of the desktop's sections, then the
 * Mix and Display. A row shows its value and opens in place. The back arrow closes them.
 */
export function PhoneSettings({ onDone }: { onDone: () => void }) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const rows = practiceRows(exercise)
  return (
    <aside aria-label="Settings" className="flex w-full flex-col">
      <FullScreenHeading name="Settings" back="Practice" onBack={onDone} />
      {/* Another exercise's settings start with every row shut. */}
      <SettingsList key={exercise.id}>
        {PHONE_SECTIONS.filter((section) => rows[section]).map((section) => (
          <SettingsGroup key={section} title={section}>
            {rows[section]?.filter((row) => !IN_THE_PANEL.includes(row)).map((row) => <PracticeRow key={row} name={row} />)}
            {section === 'Sticking' && rows.Sticking?.includes('Mode') && <ResetOverrides phone />}
            {section === 'Strokes' && <StrokeButtons large />}
            {section === 'Practice tip' && <p className="m-0 pt-1 pb-2.5 text-[15px] text-mute">{rhythmTip(exercise.id)}</p>}
          </SettingsGroup>
        ))}
        <SettingsGroup title="Mix">
          <LayerRow name="Click" layer="click" />
          <LayerRow name="Line" layer="exercise" />
          {isKitExercise(exercise) && <LayerRow name="Groove" layer="groove" />}
        </SettingsGroup>
        <DisplayGroup />
      </SettingsList>
    </aside>
  )
}

function PracticeRow({ name }: { name: RowName }) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const device = useAppStore((s) => s.device)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  if (isSwitchRow(name)) {
    const { isOn, set } = SWITCH_ROWS[name]
    return <SwitchRow name={name} checked={isOn(device)} onChange={(on) => setDeviceSettings(set(on))} />
  }
  if (name === 'Tempo') return <TempoRow />
  if (name === 'Loop') return null
  const value = settingValue(name, exercise)
  // Set when a darbuka exercise is made, so it has nothing to open.
  if (name === 'Meter' && !isKitExercise(exercise)) return <FixedRow name={name} value={value} />
  return (
    <ValueRow name={name} value={value}>
      {CONTROLS[name]}
    </ValueRow>
  )
}

/** The tempo, to type or step. */
function TempoRow() {
  return (
    <StepperRow name="Tempo">
      <BpmStep step={-1} className={stepperClass}>
        <MinusIcon />
      </BpmStep>
      <BpmInput selectOnFocus className={`${stepperNumberClass} w-12`} />
      <BpmStep step={1} className={stepperClass}>
        <PlusIcon />
      </BpmStep>
    </StepperRow>
  )
}

/** A layer of the Mix: its volume, or Off while it's muted. */
function LayerRow({ name, layer }: { name: string; layer: Layer }) {
  const volume = useAppStore((s) => s.device[`${layer}Volume`])
  const muted = useAppStore((s) => s.device[`${layer}Muted`])
  return (
    <ValueRow name={name} value={muted ? 'Off' : `${Math.round(volume * 100)}%`}>
      <MixRow layer={layer} phone />
    </ValueRow>
  )
}

function DisplayGroup() {
  const { beatCount, standFlash } = useAppStore((s) => s.device)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <SettingsGroup title="Display">
      <SwitchRow name="Beat count" checked={beatCount} onChange={(on) => setDeviceSettings({ beatCount: on })} />
      <SwitchRow name="Flash on beat 1 in Stand view" checked={standFlash} onChange={(on) => setDeviceSettings({ standFlash: on })} />
    </SettingsGroup>
  )
}
