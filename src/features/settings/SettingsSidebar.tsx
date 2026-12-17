import type { ReactNode } from 'react'
import { useState } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { Segmented, type SegmentedOption } from '@/components/Segmented'
import { Menu } from '@/components/Menu'
import { SelectButtonFace, SelectMenu, selectButtonClass } from '@/components/SelectMenu'
import { SettingGroup } from '@/components/SettingGroup'
import { Switch } from '@/components/Switch'
import { Slider } from '@/components/Slider'
import { CloseIcon, SpeakerIcon, SpeakerMutedIcon } from '@/components/icons'
import { ValueField, phoneFieldClass } from '@/components/ValueField'
import { keepFocus } from '@/components/keepFocus'
import { MetronomeVolume } from '@/features/metronome/MetronomeVolume'
import { SOUND_OPTIONS, pickSound } from '@/features/metronome/PhoneMetronomeSettings'
import type { BassDrum, Hand, HihatFoot, Layer, PatternSuggestion, StickingMode, Theme, TimeSignature, VolumeSetting } from '@/core'
import {
  DEFAULT_DEVICE_SETTINGS,
  MAX_SWING,
  MAX_VOLUME,
  MIN_SWING,
  SWING_PRESETS,
  THEMES,
  TIME_SIGNATURES,
  hihatFootOptions,
  isKitExercise,
  meter,
  overrideCount,
  patternById,
  patternsFor,
  swingPreset,
} from '@/core'

/** Whether a kit exercise is open: the darbuka has no groove, so no Groove in the Mix. */
const useKitOpen = () => useAppStore((s) => isKitExercise(s.editor.exercise))

/** The mix of the exercise's playback, on this device: a row for each layer its instrument has, its volume and its mute. */
export function MixSettings() {
  const kit = useKitOpen()
  return (
    <SettingGroup title="Mix">
      <MixRow layer="click" />
      <MixRow layer="exercise" />
      {kit && <MixRow layer="groove" />}
    </SettingGroup>
  )
}

/** The Metronome screen's click sound and volume, in the panel the desktop header's speaker opens there. */
export function MetronomeSoundSettings() {
  return (
    <SettingGroup title="Metronome sound">
      <MetronomeSound />
      <MetronomeVolume />
    </SettingGroup>
  )
}

/** How the app looks on this device, on either screen: the mode, the notation's size and the beat count. */
export function AppearanceSettings() {
  return (
    <SettingGroup title="Appearance">
      <ModeChoice />
      <FitNotationChoice />
      <BeatCountSwitch />
    </SettingGroup>
  )
}

/** The metronome's click sound, picked from a menu and heard at once. */
function MetronomeSound() {
  const sound = useAppStore((s) => s.device.metronome.sound)
  return (
    <Labelled label="Sound">
      <SelectMenu label="Click sound" options={SOUND_OPTIONS} value={sound} onChange={pickSound} />
    </Labelled>
  )
}

/** A setting's name and its control, side by side. */
function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-mute">{label}</span>
      {children}
    </div>
  )
}

interface ControlLook {
  /** Under a row of a phone's settings, which names it: only the control, big enough for a finger. */
  phone?: boolean
}

/**
 * The exercise's time signature, as chips. A change cuts or pads every bar to the new one's beats,
 * as an undoable edit, so it goes through the editor like the sticking settings.
 */
export function TimeSignatureChoice({ phone = false }: ControlLook) {
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const dispatch = useAppStore((s) => s.dispatch)
  const choice = (
    <Segmented
      label="Time signature"
      fill
      phone={phone}
      options={TIME_SIGNATURES.map((ts) => ({ value: ts, label: ts, face: <StackedTimeSignature timeSignature={ts} /> }))}
      value={timeSignature}
      onChange={(ts: TimeSignature) => dispatch({ type: 'setTimeSignature', timeSignature: ts })}
    />
  )
  if (phone) return choice
  return (
    <div className="flex flex-col gap-2" title="Cuts or pads every bar to the new beats; Ctrl+Z undoes it">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-mute">Time signature</span>
        {meter(timeSignature).compound && <span className="text-xs text-mute">beats in threes</span>}
      </div>
      {choice}
    </div>
  )
}

/** A time signature as a fraction, one number over the other with a short line between, in the chip's text colour. */
function StackedTimeSignature({ timeSignature }: { timeSignature: TimeSignature }) {
  const [top, bottom] = timeSignature.split('/')
  return (
    <span className="inline-flex flex-col items-center py-0.5 leading-none tabular-nums">
      <span>{top}</span>
      <span aria-hidden className="my-0.5 h-px w-[calc(100%+4px)] bg-current" />
      <span>{bottom}</span>
    </span>
  )
}

/** A setting's name over its control, as in the Time group. */
function Stacked({ label, title, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2" title={title}>
      <span className="text-mute">{label}</span>
      {children}
    </div>
  )
}

/**
 * The pattern played and drawn with the exercise, or none: a select whose menu lists the patterns
 * that fit the time signature, grouped by style, each with a line saying what it plays and a strip
 * of dots, one per eighth. The quiet note under it says what the pick also changed.
 */
export function PatternPicker() {
  const current = useAppStore((s) => kitEditor(s).exercise.practice.pattern)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setPattern = useAppStore((s) => s.setPattern)
  const picked = patternById(current)
  return (
    <Stacked label="Pattern">
      <div className="flex">
        <Menu
          label={`Pattern: ${picked.name}`}
          items={patternsFor(timeSignature).flatMap(({ family, patterns }) =>
            patterns.map((p) => ({
              label: p.name,
              detail: p.description,
              aside: p.strip && <PatternStrip strip={p.strip} />,
              group: family ?? undefined,
              checked: p.id === current,
              onSelect: () => setPattern(p.id),
            })),
          )}
          icon={
            <SelectButtonFace
              text={
                <>
                  {picked.name}
                  {picked.family && <span className="text-mute"> · {picked.family}</span>}
                </>
              }
            />
          }
          buttonClassName={`flex-1 ${selectButtonClass()}`}
        />
      </div>
      <PatternNoteLine />
    </Stacked>
  )
}

/** The same patterns in the phone's settings, listed in place: each its name and its strip. */
export function PatternList() {
  const current = useAppStore((s) => kitEditor(s).exercise.practice.pattern)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setPattern = useAppStore((s) => s.setPattern)
  const options = patternsFor(timeSignature).flatMap(({ patterns }) =>
    patterns.map((p) => ({
      value: p.id,
      label: p.name,
      title: p.description,
      face: (
        <span className="flex items-center justify-between px-2.5">
          {p.name}
          {p.strip && <PatternStrip strip={p.strip} />}
        </span>
      ),
    })),
  )
  return (
    <>
      <Segmented label="Pattern" fill phone className="flex-col" options={options} value={current} onChange={setPattern} />
      <PatternNoteLine phone />
    </>
  )
}

/** A pattern's bar as dots, one per eighth: a hit dark, a silent eighth faint. */
function PatternStrip({ strip }: { strip: string }) {
  return (
    <span aria-hidden className="flex gap-[3px]">
      {[...strip].map((c, i) => (
        <span key={i} className={`size-[5px] rounded-full ${c === 'x' ? 'bg-ink/70' : 'bg-line'}`} />
      ))}
    </span>
  )
}

/** How the pattern note names each setting it changed, as it is now. */
const SUGGESTION_NAMES: Record<PatternSuggestion, (practice: { swing: number; hihatFoot: HihatFoot }) => string> = {
  swing: ({ swing }) => `the swing to ${swingPreset(swing)?.name ?? 'Custom'}`,
  hihatFoot: ({ hihatFoot }) => `the hi-hat foot to ${HIHAT_FOOT_OPTIONS[hihatFoot].label}`,
}

/** What picking the pattern also changed, in a quiet line, with Undo (putting it back) and ✕. */
function PatternNoteLine({ phone = false }: ControlLook) {
  const note = useAppStore((s) => s.patternNote)
  const practice = useAppStore((s) => kitEditor(s).exercise.practice)
  const exerciseId = useAppStore((s) => s.editor.exercise.id)
  const undo = useAppStore((s) => s.undoPatternNote)
  const dismiss = useAppStore((s) => s.dismissPatternNote)
  // Gone once the pattern changes another way, such as with the time signature.
  if (!note || note.exerciseId !== exerciseId || note.pattern !== practice.pattern) return null
  const changes = note.suggested.map((setting) => SUGGESTION_NAMES[setting](practice))
  return (
    <p role="status" className={`flex gap-2 text-mute ${phone ? 'items-center text-[13px]' : 'items-baseline text-xs'}`}>
      <span className="flex-1">Set {changes.join(' and ')}.</span>
      <button type="button" onMouseDown={keepFocus} onClick={undo} className={`cursor-pointer border-0 bg-transparent font-semibold text-accent ${phone ? 'h-11 px-2' : 'p-0'}`}>
        Undo
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        title="Dismiss"
        onMouseDown={keepFocus}
        onClick={dismiss}
        className={`flex cursor-pointer border-0 bg-transparent p-0 text-mute hover:text-ink ${phone ? '-mr-3 size-11 items-center justify-center' : ''}`}
      >
        <CloseIcon />
      </button>
    </p>
  )
}

export const BASS_DRUM_OPTIONS: SegmentedOption<BassDrum>[] = [
  { value: 'off', label: 'Off' },
  { value: 'feathered', label: 'Feathered', title: 'Softly on every beat' },
]

/** The bass drum under every bar, with any pattern or none: off, or feathered, softly on every beat. */
export function BassDrumChoice({ phone }: ControlLook) {
  const bassDrum = useAppStore((s) => kitEditor(s).exercise.practice.bassDrum)
  const setBassDrum = useAppStore((s) => s.setBassDrum)
  return <Segmented label="Bass drum" fill phone={phone} options={BASS_DRUM_OPTIONS} value={bassDrum} onChange={setBassDrum} />
}

export const HIHAT_FOOT_OPTIONS: Record<HihatFoot, { label: string; title: string }> = {
  off: { label: 'Off', title: 'No hi-hat foot' },
  one: { label: '1', title: 'On beat 1' },
  quarters: { label: 'Beats', title: 'On every beat' },
  twoAndFour: { label: '2 & 4', title: 'The backbeat' },
  ands: { label: '&s', title: 'The off-beats' },
}

/** The hi-hat foot played in every bar, with any pattern or none, offering only what fits the meter (ADR 0010). */
export function HihatFootChoice({ phone = false }: ControlLook) {
  const hihatFoot = useAppStore((s) => kitEditor(s).exercise.practice.hihatFoot)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setHihatFoot = useAppStore((s) => s.setHihatFoot)
  const choice = (
    <Segmented
      label="Hi-hat foot"
      fill
      phone={phone}
      options={hihatFootOptions(timeSignature).map((option) => ({ value: option, ...HIHAT_FOOT_OPTIONS[option] }))}
      value={hihatFoot}
      onChange={setHihatFoot}
    />
  )
  if (phone) return choice
  return (
    <Stacked label="Hi-hat foot" title="The hi-hat pedal played under every bar">
      {choice}
    </Stacked>
  )
}

/** A swing chip: one of the presets' amounts, or Custom, which shows the slider and the %. */
type SwingChoice = number | 'custom'

const SWING_CHOICES: SegmentedOption<SwingChoice>[] = [
  ...SWING_PRESETS.map((preset) => ({ value: preset.swing, label: preset.name })),
  { value: 'custom', label: 'Custom', title: 'Any amount from 50% to 75%' },
]

/** A typed swing, as an amount; one that shows as a preset (66.7% is triplet) is that preset. */
const swingFromPercent = (percent: number) =>
  SWING_PRESETS.find((preset) => Math.abs(preset.swing * 100 - percent) < 0.05)?.swing ?? percent / 100

/**
 * The swing amount, as chips: Straight, Triplet, Dotted, or Custom, which shows a slider and the %
 * under them. An amount that isn't a preset reads as Custom, and Custom stays open on this exercise
 * once picked, even when the slider lands on a preset.
 */
export function Swing({ phone = false }: ControlLook) {
  const swing = useAppStore((s) => kitEditor(s).exercise.practice.swing)
  const exerciseId = useAppStore((s) => s.editor.exercise.id)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setSwing = useAppStore((s) => s.setSwing)
  // The exercise Custom was picked on, so it closes again when another one opens.
  const [customFor, setCustomFor] = useState<string | null>(null)
  // Compound time's beats are already three eighths, so nothing is swung (ADR 0015). The rows stay,
  // dimmed, so the settings under them keep their place when the time signature changes.
  const compound = meter(timeSignature).compound
  const preset = swingPreset(swing)
  const custom = !preset || customFor === exerciseId
  const choose = (choice: SwingChoice) => {
    if (choice === 'custom') return setCustomFor(exerciseId)
    setCustomFor(null)
    setSwing(choice)
  }
  return (
    <div
      className="flex flex-col gap-2"
      title={compound ? `Each beat of ${timeSignature} is already three eighths, so nothing is swung` : undefined}
    >
      {(!phone || compound) && (
        <div className="flex items-baseline justify-between gap-2">
          {!phone && <span className="text-mute">Swing</span>}
          {compound && <span className="text-xs text-mute">{phone ? 'Not' : 'not'} used in {timeSignature}</span>}
        </div>
      )}
      <Segmented label="Swing" fill phone={phone} disabled={compound} options={SWING_CHOICES} value={custom ? 'custom' : preset.swing} onChange={choose} />
      {custom && (
        <div inert={compound} className={`flex items-center gap-2 ${compound ? 'opacity-40' : ''}`}>
          <Slider label="Swing amount" min={MIN_SWING} max={MAX_SWING} step={0.005} value={swing} reset={MIN_SWING} onChange={setSwing} className={`flex-1 ${phone ? 'h-11' : ''}`} />
          <ValueField
            label="Swing %"
            value={swing * 100}
            unit="%"
            min={MIN_SWING * 100}
            max={MAX_SWING * 100}
            decimals={1}
            onChange={(percent) => setSwing(swingFromPercent(percent))}
            className={phone ? `w-16 ${phoneFieldClass}` : 'w-14'}
          />
        </div>
      )}
    </div>
  )
}

/** What a layer's volume sets, where its name alone doesn't say: a tooltip on its whole row (the mute keeps its own). */
const MIX_TITLES: Partial<Record<Layer, string>> = {
  exercise: "How loud the exercise's own notes play",
}

/**
 * A playback layer in the mix: its volume on this device, 100% being its usual level, and a button
 * that mutes it, so the drummer can practice against any combination; both apply while playing.
 */
export function MixRow({ layer, phone = false }: { layer: Layer } & ControlLook) {
  const setting: VolumeSetting = `${layer}Volume`
  const mute = `${layer}Muted` as const
  const label = layer[0].toUpperCase() + layer.slice(1)
  const title = MIX_TITLES[layer]
  const volume = useAppStore((s) => s.device[setting])
  const muted = useAppStore((s) => s.device[mute])
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const setVolume = (value: number, dragging = false) =>
    setDeviceSettings({ [setting]: value }, { dragging })
  const slider = (
    <Slider
      label={`${label} volume`}
      min={0}
      max={MAX_VOLUME}
      step={0.01}
      value={volume}
      reset={DEFAULT_DEVICE_SETTINGS[setting]}
      onChange={(value, { dragging }) => setVolume(value, dragging)}
      className={`flex-1 ${phone ? 'h-11' : ''} ${muted ? 'opacity-40' : ''}`}
    />
  )
  const percent = (
    <ValueField
      label={`${label} volume %`}
      value={volume * 100}
      unit="%"
      min={0}
      max={MAX_VOLUME * 100}
      decimals={0}
      onChange={(percent) => setVolume(percent / 100)}
      className={phone ? `w-14 ${phoneFieldClass}` : 'w-12'}
    />
  )
  const muteButton = (
    <Button
      variant="ghost"
      icon
      size={phone ? 'lg' : 'md'}
      aria-label={`Mute the ${layer}`}
      aria-pressed={muted}
      title={muted ? `Unmute the ${layer}` : `Mute the ${layer}`}
      onClick={() => setDeviceSettings({ [mute]: !muted })}
      className={`aria-pressed:text-danger! ${phone ? '-mr-3 [&>svg]:size-5' : '-mr-1'}`}
    >
      {muted ? <SpeakerMutedIcon /> : <SpeakerIcon />}
    </Button>
  )
  return (
    <div className="flex items-center gap-2" title={title}>
      {!phone && <span className="w-14 text-mute">{label}</span>}
      {slider}
      {percent}
      {muteButton}
    </div>
  )
}

const MODE_NAMES: Record<Theme, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' }

/** The mode, light or dark on this device, or Auto to follow the device's own setting. */
export function ModeChoice({ stacked = false }: { stacked?: boolean }) {
  const theme = useAppStore((s) => s.device.theme)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <div className={stacked ? 'flex flex-col gap-2' : 'flex items-center justify-between gap-2'}>
      <span className={stacked ? 'font-semibold' : 'text-mute'}>Mode</span>
      <Segmented
        label="Mode"
        fill={stacked}
        options={THEMES.map((option) => ({ value: option, label: MODE_NAMES[option] }))}
        value={theme}
        onChange={(option) => setDeviceSettings({ theme: option })}
      />
    </div>
  )
}

/** Whether a short exercise grows to fill the desktop's notation card (Fit) or is drawn at its usual size, on this device. */
function FitNotationChoice() {
  const fitNotation = useAppStore((s) => s.device.fitNotation)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <div className="flex items-center justify-between gap-2" title="Fit draws a short exercise larger, to fill the card">
      <span className="text-mute">Notation</span>
      <Segmented
        label="Notation"
        options={NOTATION_SIZES}
        value={fitNotation}
        onChange={(fit) => setDeviceSettings({ fitNotation: fit })}
      />
    </div>
  )
}

/** Whether the notation card counts the beats while an exercise plays, on this device. */
function BeatCountSwitch() {
  const beatCount = useAppStore((s) => s.device.beatCount)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <div className="flex items-center justify-between gap-2" title="While an exercise plays, count the beats in the notation's corner">
      <span className="text-mute">Beat count</span>
      <Switch label="Beat count" labelHidden checked={beatCount} onChange={(on) => setDeviceSettings({ beatCount: on })} />
    </div>
  )
}

const NOTATION_SIZES: SegmentedOption<boolean>[] = [
  { value: true, label: 'Fit' },
  { value: false, label: 'Normal' },
]

/** Clears every sticking override in one undoable step; shown only when there are some. */
export function ResetOverrides({ phone = false }: ControlLook) {
  const count = useAppStore((s) => overrideCount(kitEditor(s).exercise))
  const dispatch = useAppStore((s) => s.dispatch)
  if (count === 0) return null
  return (
    <Button
      size={phone ? 'lg' : 'sm'}
      onClick={() => dispatch({ type: 'resetOverrides' })}
      className={phone ? 'mt-1 mb-2 w-full border-transparent! bg-bg!' : 'self-end'}
    >
      Reset {count} changed {count === 1 ? 'hand' : 'hands'}
    </Button>
  )
}

/** The sticking modes by name, in order; the stored values stay lowercase. */
const STICKING_MODE_LABELS: Record<StickingMode, string> = { natural: 'Natural', alternate: 'Alternate', off: 'Off' }

export const STICKING_MODES: SegmentedOption<StickingMode>[] = Object.entries(STICKING_MODE_LABELS).map(([value, label]) => ({
  value: value as StickingMode,
  label,
}))

/** The lead hands, named by their letters as on the staff. */
export const LEAD_HANDS: SegmentedOption<Hand>[] = [
  { value: 'R', label: 'R' },
  { value: 'L', label: 'L' },
]

/** The sticking mode; a change is an undoable edit. */
export function StickingModeChoice(look: ControlLook) {
  const sticking = useAppStore((s) => kitEditor(s).exercise.sticking)
  const dispatch = useAppStore((s) => s.dispatch)
  return (
    <Choice
      label="Mode"
      options={STICKING_MODES}
      value={sticking}
      onChange={(mode) => dispatch({ type: 'setExerciseSettings', settings: { sticking: mode } })}
      {...look}
    />
  )
}

/** The hand an exercise leads with, on either instrument. On the darbuka it swaps the hands of every stroke. */
export function LeadHandChoice(look: ControlLook) {
  const leadHand = useAppStore((s) => s.editor.exercise.leadHand)
  const setLeadHand = useAppStore((s) => s.setLeadHand)
  return <Choice label="Lead hand" options={LEAD_HANDS} value={leadHand} onChange={setLeadHand} {...look} />
}

/** A row of buttons choosing one value of an exercise setting, beside its name. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  phone = false,
}: { label: string; options: SegmentedOption<T>[]; value: T; onChange: (value: T) => void } & ControlLook) {
  const buttons = <Segmented label={label} fill={phone} phone={phone} options={options} value={value} onChange={onChange} />
  if (phone) return buttons
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-mute">{label}</span>
      {buttons}
    </div>
  )
}
