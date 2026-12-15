import type { KeyboardEvent, ReactNode } from 'react'
import { useId, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { GuideButton } from '@/features/help/HelpPage'
import { Button } from '@/components/Button'
import { Segmented, type SegmentedOption } from '@/components/Segmented'
import { Menu } from '@/components/Menu'
import { SelectButtonFace, SelectMenu, selectButtonClass } from '@/components/SelectMenu'
import { SettingGroup } from '@/components/SettingGroup'
import { Switch } from '@/components/Switch'
import { FullScreenHeading } from '@/components/Sidebar'
import { Slider } from '@/components/Slider'
import { CloseIcon, SpeakerIcon, SpeakerMutedIcon } from '@/components/icons'
import { ValueField } from '@/components/ValueField'
import { keepFocus } from '@/components/keepFocus'
import { MetronomeVolume } from '@/features/metronome/MetronomeVolume'
import { SOUND_OPTIONS, pickSound } from '@/features/metronome/SoundSheet'
import { BpmStep } from '@/features/playback/BpmStep'
import { BpmInput, CallAndResponseToggle, CountInToggle } from '@/features/playback/TransportControls'
import { fieldClass } from '@/components/ValueField'
import type { BassDrum, ExerciseSettings, Hand, HihatFoot, Layer, PatternSuggestion, StickingMode, Theme, TimeSignature, VolumeSetting } from '@/core'
import {
  DEFAULT_DEVICE_SETTINGS,
  MAX_SWING,
  MAX_VOLUME,
  MIN_SWING,
  SWING_PRESETS,
  THEMES,
  TIME_SIGNATURES,
  hihatFootOptions,
  isRudiment,
  meter,
  overrideCount,
  patternById,
  patternsFor,
  swingPreset,
} from '@/core'

/** Whether a rudiment is open: its hands are the rudiment, so only the Lead hand changes them (ADR 0018). */
const useRudimentOpen = () => useAppStore((s) => isRudiment(s.editor.exercise.id))

/**
 * The Practice screen's own settings, in the desktop's settings sidebar: the time (and swing), the
 * groove and the sticking. On a rudiment, Sticking mode, Reset and Pattern are hidden.
 */
export function PracticeSettings() {
  const rudiment = useRudimentOpen()
  return (
    <>
      <SettingGroup title="Time">
        <TimeSignatureChoice />
        <Swing />
      </SettingGroup>
      <SettingGroup title="Groove">
        <GrooveRows />
      </SettingGroup>
      <SettingGroup title="Sticking">
        {/* Stacked, as its three chips beside the name are wider than the sidebar. */}
        {!rudiment && <Choice label="Mode" setting="sticking" options={STICKING_MODES} stacked />}
        <Choice label="Lead hand" setting="leadHand" options={LEAD_HANDS} />
        {!rudiment && <ResetOverrides />}
      </SettingGroup>
    </>
  )
}

/** The mix of the exercise's playback, on this device: a row for each layer, its volume and its mute. */
export function MixSettings() {
  return (
    <SettingGroup title="Mix">
      <MixRow layer="click" />
      <MixRow layer="exercise" />
      <MixRow layer="groove" />
    </SettingGroup>
  )
}

/** The Metronome screen's click sound and volume, in the panel the desktop header's speaker opens there. */
export function MetronomeSoundSettings() {
  return (
    <SettingGroup title="Metronome sound">
      <MetronomeSound />
      <MetronomeVolume row />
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
    <Labelled label="Sound" stacked={false}>
      <SelectMenu label="Click sound" options={SOUND_OPTIONS} value={sound} onChange={pickSound} />
    </Labelled>
  )
}

const PHONE_TABS = [
  { id: 'groove', name: 'Groove' },
  { id: 'sticking', name: 'Sticking' },
  { id: 'mix', name: 'Mix' },
  { id: 'appearance', name: 'Appearance' },
] as const

type PhoneTab = (typeof PHONE_TABS)[number]['id']

/**
 * The settings over the whole phone screen: the tempo, Count-in and Call and response pinned at the top, then a tab for each
 * section, so one section shows at a time and nothing needs a long scroll. Done closes them.
 */
export function PhoneSettings({ onDone }: { onDone: () => void }) {
  const [tab, setTab] = useState<PhoneTab>('groove')
  const rudiment = useRudimentOpen()
  const id = useId()
  return (
    <aside aria-label="Settings" className="flex w-full flex-col bg-panel">
      <FullScreenHeading name="Settings" onClose={onDone} className="px-4 pt-3.5 pb-2.5" />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3.5">
        <PhoneTempo />
        {/* Under the tempo where there isn't room beside it. */}
        <div className="flex flex-wrap items-start gap-x-2">
          <CountInToggle />
          <div className="flex flex-col items-center">
            <CallAndResponseToggle />
            <GuideButton topic="callAndResponse" />
          </div>
        </div>
      </div>
      <PhoneTabs id={id} tab={tab} onChange={setTab} />
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} className="flex min-h-0 flex-1 flex-col gap-5 overflow-auto px-4 py-5">
        {tab === 'groove' && (
          <>
            <TimeSignatureChoice large />
            <Swing large />
            <hr className="w-full border-0 border-t border-line" />
            <GrooveRows large />
          </>
        )}
        {tab === 'sticking' && (
          <>
            {!rudiment && <Choice label="Mode" setting="sticking" options={STICKING_MODES} stacked large />}
            <Choice label="Lead hand" setting="leadHand" options={LEAD_HANDS} stacked large />
            {!rudiment && <ResetOverrides />}
          </>
        )}
        {tab === 'mix' && (
          <>
            <MixRow layer="click" large />
            <MixRow layer="exercise" large />
            <MixRow layer="groove" large />
          </>
        )}
        {tab === 'appearance' && (
          <>
            <ModeChoice stacked />
            <BeatCountSwitch large />
            <StandFlashSwitch />
          </>
        )}
      </div>
    </aside>
  )
}

/** The tempo, to type or step: on the phone the transport has the presets, and this, its exact BPM. */
function PhoneTempo() {
  const step = 'size-11 rounded-md border-edge bg-card text-xl/none font-semibold active:border-accent active:text-accent'
  return (
    <div className="flex items-center gap-2">
      <BpmStep step={-1} className={step}>
        <span aria-hidden>−</span>
      </BpmStep>
      <label className="flex flex-col items-center">
        {/* 16 px or more, so iOS doesn't zoom in when it's focused. */}
        <BpmInput className={`${fieldClass} w-16 [appearance:textfield] px-1 py-1 text-center text-base font-semibold [&::-webkit-inner-spin-button]:appearance-none`} />
        <span className="text-[11px] text-mute">BPM</span>
      </label>
      <BpmStep step={1} className={step}>
        <span aria-hidden>+</span>
      </BpmStep>
    </div>
  )
}

/** The phone settings' section tabs; the arrow keys, Home and End move between them, as in any tab list. */
function PhoneTabs({ id, tab, onChange }: { id: string; tab: PhoneTab; onChange: (tab: PhoneTab) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const onKeyDown = (e: KeyboardEvent) => {
    const i = PHONE_TABS.findIndex((t) => t.id === tab)
    const n = PHONE_TABS.length
    const keys: Record<string, number> = { ArrowLeft: (i - 1 + n) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }
    const next = keys[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(PHONE_TABS[next].id)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  // Each tab at least as wide as its name, so Appearance isn't cut on a narrow phone.
  return (
    <div ref={list} role="tablist" aria-label="Settings sections" onKeyDown={onKeyDown} className="mx-4 grid grid-cols-[repeat(4,minmax(max-content,1fr))] border-b border-line">
      {PHONE_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${id}-${t.id}`}
          aria-selected={t.id === tab}
          aria-controls={`${id}-panel`}
          tabIndex={t.id === tab ? 0 : -1}
          onClick={() => onChange(t.id)}
          className="-mb-px h-11 cursor-pointer touch-manipulation border-0 border-b-3 border-solid border-transparent bg-transparent font-semibold text-mute aria-selected:border-ink aria-selected:text-ink"
        >
          {t.name}
        </button>
      ))}
    </div>
  )
}

/** A setting's name and its control: side by side, or `stacked` with the name above a full-width control. */
function Labelled({
  label,
  title,
  stacked,
  children,
}: {
  label: string
  /** A tooltip on the whole row, saying what the setting does. */
  title?: string
  stacked: boolean
  children: ReactNode
}) {
  if (stacked)
    return (
      <div className="flex flex-col gap-2" title={title}>
        <span className="font-semibold">{label}</span>
        {/* A row, so a control that grows (flex-1) takes the width rather than the height. */}
        <div className="flex">{children}</div>
      </div>
    )
  return (
    <div className="flex items-center gap-2" title={title}>
      <span className="w-20 shrink-0 text-mute">{label}</span>
      {children}
    </div>
  )
}

/**
 * The exercise's time signature, as chips. A change cuts or pads every bar to the new one's beats,
 * as an undoable edit, so it goes through the editor like the sticking settings.
 */
export function TimeSignatureChoice({ large = false }: { large?: boolean }) {
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const dispatch = useAppStore((s) => s.dispatch)
  return (
    <div className="flex flex-col gap-2" title="Cuts or pads every bar to the new beats; Ctrl+Z undoes it">
      <div className="flex items-baseline justify-between gap-2">
        <span className={large ? 'font-semibold' : 'text-mute'}>Time signature</span>
        {meter(timeSignature).compound && <span className="text-xs text-mute">beats in threes</span>}
      </div>
      <Segmented
        label="Time signature"
        fill
        options={TIME_SIGNATURES.map((ts) => ({ value: ts, label: ts, face: <StackedTimeSignature timeSignature={ts} /> }))}
        value={timeSignature}
        onChange={(ts: TimeSignature) => dispatch({ type: 'setTimeSignature', timeSignature: ts })}
      />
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

/** A setting's name over its control, as in the Time group; `large`, on a phone, the name is bold. */
function Stacked({ label, large, title, children }: { label: string; large: boolean; title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2" title={title}>
      <span className={large ? 'font-semibold' : 'text-mute'}>{label}</span>
      {children}
    </div>
  )
}

/**
 * The pattern played and drawn with the exercise, or none: a select whose menu lists the patterns
 * that fit the time signature, grouped by style, each with a line saying what it plays and a strip
 * of dots, one per eighth. The quiet note under it says what the pick also changed.
 */
export function PatternPicker({ large = false }: { large?: boolean }) {
  const current = useAppStore((s) => s.editor.exercise.practice.pattern)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setPattern = useAppStore((s) => s.setPattern)
  const picked = patternById(current)
  return (
    <Stacked label="Pattern" large={large}>
      <div className="flex">
        <Menu
          label={`Pattern: ${picked.name}`}
          large={large}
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
          buttonClassName={`flex-1 ${selectButtonClass(large)}`}
        />
      </div>
      <PatternNoteLine />
    </Stacked>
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
function PatternNoteLine() {
  const note = useAppStore((s) => s.patternNote)
  const practice = useAppStore((s) => s.editor.exercise.practice)
  const exerciseId = useAppStore((s) => s.editor.exercise.id)
  const undo = useAppStore((s) => s.undoPatternNote)
  const dismiss = useAppStore((s) => s.dismissPatternNote)
  // Gone once the pattern changes another way, such as with the time signature.
  if (!note || note.exerciseId !== exerciseId || note.pattern !== practice.pattern) return null
  const changes = note.suggested.map((setting) => SUGGESTION_NAMES[setting](practice))
  return (
    <p role="status" className="flex items-baseline gap-2 text-xs text-mute">
      <span className="flex-1">Set {changes.join(' and ')}.</span>
      <button type="button" onMouseDown={keepFocus} onClick={undo} className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-accent">
        Undo
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        title="Dismiss"
        onMouseDown={keepFocus}
        onClick={dismiss}
        className="flex cursor-pointer border-0 bg-transparent p-0 text-mute hover:text-ink"
      >
        <CloseIcon />
      </button>
    </p>
  )
}

/** The Feet sub-heading in the Groove group: small and quiet, with a hairline to its right. */
function FeetHeading() {
  return (
    <h4 className="mt-1 flex items-center gap-2 text-xs font-normal text-mute">
      Feet
      <span aria-hidden className="h-px flex-1 bg-line" />
    </h4>
  )
}

export const BASS_DRUM_OPTIONS: SegmentedOption<BassDrum>[] = [
  { value: 'off', label: 'Off' },
  { value: 'feathered', label: 'Feathered', title: 'Softly on every beat' },
]

/** The bass drum under every bar, with any pattern or none: off, or feathered, softly on every beat. */
function BassDrumChoice({ large = false }: { large?: boolean }) {
  const bassDrum = useAppStore((s) => s.editor.exercise.practice.bassDrum)
  const setBassDrum = useAppStore((s) => s.setBassDrum)
  return (
    <Stacked label="Bass drum" large={large}>
      <Segmented label="Bass drum" fill options={BASS_DRUM_OPTIONS} value={bassDrum} onChange={setBassDrum} />
    </Stacked>
  )
}

export const HIHAT_FOOT_OPTIONS: Record<HihatFoot, { label: string; title: string }> = {
  off: { label: 'Off', title: 'No hi-hat foot' },
  one: { label: '1', title: 'On beat 1' },
  quarters: { label: 'Beats', title: 'On every beat' },
  twoAndFour: { label: '2 & 4', title: 'The backbeat' },
  ands: { label: '&s', title: 'The off-beats' },
}

/** The hi-hat foot played in every bar, with any pattern or none, offering only what fits the meter (ADR 0010). */
export function HihatFootChoice({ large = false }: { large?: boolean }) {
  const hihatFoot = useAppStore((s) => s.editor.exercise.practice.hihatFoot)
  const timeSignature = useAppStore((s) => s.editor.exercise.timeSignature)
  const setHihatFoot = useAppStore((s) => s.setHihatFoot)
  return (
    <Stacked label="Hi-hat foot" large={large} title="The hi-hat pedal played under every bar">
      <Segmented
        label="Hi-hat foot"
        fill
        options={hihatFootOptions(timeSignature).map((option) => ({ value: option, ...HIHAT_FOOT_OPTIONS[option] }))}
        value={hihatFoot}
        onChange={setHihatFoot}
      />
    </Stacked>
  )
}

/** The Groove group's rows: the pattern (none on a rudiment, whose hands are busy), then the feet under their sub-heading. */
function GrooveRows({ large = false }: { large?: boolean }) {
  const rudiment = useRudimentOpen()
  return (
    <>
      {!rudiment && <PatternPicker large={large} />}
      <FeetHeading />
      <BassDrumChoice large={large} />
      <HihatFootChoice large={large} />
    </>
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
 * once picked, even when the slider lands on a preset. `large`, on a phone, the name is bold.
 */
export function Swing({ large = false }: { large?: boolean }) {
  const swing = useAppStore((s) => s.editor.exercise.practice.swing)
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
      className={`flex flex-col ${large ? 'gap-2.5' : 'gap-2'}`}
      title={compound ? `Each beat of ${timeSignature} is already three eighths, so nothing is swung` : undefined}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className={large ? 'font-semibold' : 'text-mute'}>Swing</span>
        {compound && <span className="text-xs text-mute">not used in {timeSignature}</span>}
      </div>
      <Segmented label="Swing" fill disabled={compound} options={SWING_CHOICES} value={custom ? 'custom' : preset.swing} onChange={choose} />
      {custom && (
        <div inert={compound} className={`flex items-center gap-2 ${compound ? 'opacity-40' : ''}`}>
          <Slider label="Swing amount" min={MIN_SWING} max={MAX_SWING} step={0.005} value={swing} reset={MIN_SWING} onChange={setSwing} className="flex-1" />
          <ValueField
            label="Swing %"
            value={swing * 100}
            unit="%"
            min={MIN_SWING * 100}
            max={MAX_SWING * 100}
            decimals={1}
            onChange={(percent) => setSwing(swingFromPercent(percent))}
            className="w-16 sm:w-14"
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
 * that mutes it, so the drummer can practise against any combination; both apply while playing.
 * `large`, on a phone, its name and percent sit over the slider and a finger-sized mute.
 */
function MixRow({ layer, large = false }: { layer: Layer; large?: boolean }) {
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
      className={`flex-1 ${muted ? 'opacity-40' : ''}`}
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
      className="w-14 sm:w-12"
    />
  )
  const muteButton = (
    <Button
      variant="ghost"
      icon
      size={large ? 'lg' : 'md'}
      aria-label={`Mute the ${layer}`}
      aria-pressed={muted}
      title={muted ? `Unmute the ${layer}` : `Mute the ${layer}`}
      onClick={() => setDeviceSettings({ [mute]: !muted })}
      className="-mr-1 aria-pressed:text-danger!"
    >
      {muted ? <SpeakerMutedIcon /> : <SpeakerIcon />}
    </Button>
  )
  if (large)
    return (
      <div className="flex flex-col gap-1" title={title}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">{label}</span>
          {percent}
        </div>
        <div className="flex items-center gap-2">
          {slider}
          {muteButton}
        </div>
      </div>
    )
  return (
    <div className="flex items-center gap-2" title={title}>
      <span className="w-14 text-mute">{label}</span>
      {slider}
      {percent}
      {muteButton}
    </div>
  )
}

const MODE_NAMES: Record<Theme, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' }

/** The mode, light or dark on this device, or Auto to follow the device's own setting. */
function ModeChoice({ stacked = false }: { stacked?: boolean }) {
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
function BeatCountSwitch({ large = false }: { large?: boolean }) {
  const beatCount = useAppStore((s) => s.device.beatCount)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <div className="flex items-center justify-between gap-2" title="While an exercise plays, count the beats in the notation's corner">
      <span className={large ? 'font-semibold' : 'text-mute'}>Beat count</span>
      <Switch label="Beat count" labelHidden checked={beatCount} onChange={(on) => setDeviceSettings({ beatCount: on })} />
    </div>
  )
}

function StandFlashSwitch() {
  const flash = useAppStore((s) => s.device.standFlash)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold">Flash on beat 1 in Stand view</span>
      <Switch label="Flash on beat 1 in Stand view" labelHidden checked={flash} onChange={(standFlash) => setDeviceSettings({ standFlash })} />
    </div>
  )
}

const NOTATION_SIZES: SegmentedOption<boolean>[] = [
  { value: true, label: 'Fit' },
  { value: false, label: 'Normal' },
]

/** Clears every sticking override in one undoable step; shown only when there are some. */
export function ResetOverrides() {
  const count = useAppStore((s) => overrideCount(s.editor.exercise))
  const dispatch = useAppStore((s) => s.dispatch)
  if (count === 0) return null
  return (
    <Button onClick={() => dispatch({ type: 'resetOverrides' })} className="self-end">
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

/**
 * A row of buttons choosing one value of an exercise setting; each change is an undoable edit.
 * `stacked`, the name sits over full-width buttons; `large`, on a phone, the name is bold.
 */
export function Choice<K extends keyof ExerciseSettings>({
  label,
  setting,
  options,
  stacked = false,
  large = false,
}: {
  label: string
  setting: K
  options: SegmentedOption<ExerciseSettings[K]>[]
  stacked?: boolean
  large?: boolean
}) {
  const value = useAppStore((s) => s.editor.exercise[setting])
  const dispatch = useAppStore((s) => s.dispatch)
  const buttons = (
    <Segmented
      label={label}
      fill={stacked}
      options={options}
      value={value}
      onChange={(option) => dispatch({ type: 'setExerciseSettings', settings: { [setting]: option } })}
    />
  )
  if (stacked)
    return (
      <Stacked label={label} large={large}>
        {buttons}
      </Stacked>
    )
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-mute">{label}</span>
      {buttons}
    </div>
  )
}
