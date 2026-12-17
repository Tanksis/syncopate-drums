import type { DeviceSettings, Exercise } from '@/core'
import { isKitExercise, isRudiment, loopLabel, patternById, rhythmTip, swingLabel } from '@/core'
import { BASS_DRUM_OPTIONS, HIHAT_FOOT_OPTIONS, LEAD_HANDS, STICKING_MODES } from './SettingsSidebar'

/** The sections of the practice settings, in the desktop's order. */
export const SECTIONS = ['Time', 'Groove', 'Sticking', 'Strokes', 'Playback', 'Practice tip', 'Tempo presets'] as const
export type SectionName = (typeof SECTIONS)[number]

/** A setting that shows its value, and one that is on or off. */
export type ValueRowName = 'Meter' | 'Swing' | 'Pattern' | 'Bass drum' | 'Hi-hat foot' | 'Mode' | 'Lead' | 'Tempo' | 'Loop'
export type SwitchRowName = 'Count-in' | 'Call and response' | 'Click'
export type RowName = ValueRowName | SwitchRowName

/**
 * The sections shown for this exercise, each with its rows, on the desktop and the phone. A rudiment keeps its
 * written pattern and sticking mode. The darbuka has no swing, feet or sticking mode; it has its strokes, and a
 * rhythm its tip.
 */
export function practiceRows(exercise: Exercise): Partial<Record<SectionName, RowName[]>> {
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

/** What a setting's row says it is now. Throws on a darbuka exercise for a setting only the kit has, which `practiceRows` leaves out. */
export function settingValue(name: ValueRowName, exercise: Exercise): string {
  const { practice, timeSignature } = exercise
  switch (name) {
    case 'Meter':
      return timeSignature
    case 'Lead':
      return labelOf(LEAD_HANDS, exercise.leadHand)
    case 'Tempo':
      return `${practice.bpm} BPM`
    case 'Loop':
      return loopLabel(practice.loopRange, exercise.bars.length)
  }
  if (!isKitExercise(exercise)) throw new Error(`The darbuka has no ${name}`)
  switch (name) {
    case 'Swing':
      return swingLabel(exercise.practice.swing, timeSignature)
    case 'Pattern':
      return patternById(exercise.practice.pattern).name
    case 'Bass drum':
      return labelOf(BASS_DRUM_OPTIONS, exercise.practice.bassDrum)
    case 'Hi-hat foot':
      return HIHAT_FOOT_OPTIONS[exercise.practice.hihatFoot].label
    case 'Mode':
      return labelOf(STICKING_MODES, exercise.sticking)
  }
}

/** The label an option table gives a value. */
const labelOf = <T,>(options: readonly { value: T; label: string }[], value: T) => options.find((option) => option.value === value)?.label ?? String(value)

/** The settings that are on or off, kept on the device: how each is read, and the change that sets it. */
export const SWITCH_ROWS: Record<SwitchRowName, { isOn: (device: DeviceSettings) => boolean; set: (on: boolean) => Partial<DeviceSettings> }> = {
  'Count-in': { isOn: (device) => device.countIn, set: (countIn) => ({ countIn }) },
  'Call and response': { isOn: (device) => device.callAndResponse, set: (callAndResponse) => ({ callAndResponse }) },
  Click: { isOn: (device) => !device.clickMuted, set: (on) => ({ clickMuted: !on }) },
}

export const isSwitchRow = (name: RowName): name is SwitchRowName => name in SWITCH_ROWS
