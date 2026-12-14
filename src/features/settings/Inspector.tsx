import { useId, useRef, useState, type ReactNode } from 'react'
import { useAppStore } from '@/app/store'
import { BpmStep } from '@/features/playback/BpmStep'
import { ClickToggle, CountInToggle } from '@/features/playback/TransportControls'
import { LoopChip } from '@/features/playback/LoopChip'
import { Button } from '@/components/Button'
import { ChevronIcon, MinusIcon, PlusIcon } from '@/components/icons'
import { Segmented } from '@/components/Segmented'
import { keepFocus } from '@/components/keepFocus'
import { isRudiment, loopLabel, patternById, swingPreset, tapTempo } from '@/core'
import { Choice, HihatFootChoice, PatternPicker, ResetOverrides, Swing, TimeSignatureChoice } from './SettingsSidebar'

const SECTIONS = ['Time', 'Groove', 'Sticking', 'Playback'] as const
type SectionName = (typeof SECTIONS)[number]
type RowName = 'Meter' | 'Swing' | 'Pattern' | 'Bass drum' | 'Hi-hat foot' | 'Mode' | 'Lead' | 'Tempo' | 'Count-in' | 'Loop' | 'Click'

/** The practice rows available for this exercise; rudiments keep their written pattern and sticking. */
export function practiceInspectorRows(rudiment: boolean): Record<SectionName, RowName[]> {
  return {
    Time: ['Meter', 'Swing'],
    Groove: [...(rudiment ? [] : ['Pattern' as const]), 'Bass drum', 'Hi-hat foot'],
    Sticking: [...(rudiment ? [] : ['Mode' as const]), 'Lead'],
    Playback: ['Tempo', 'Count-in', 'Loop', 'Click'],
  }
}

/** Desktop practice settings, grouped into device-foldable sections and opened from their values. */
export function Inspector() {
  const collapsed = useAppStore((s) => s.device.inspectorCollapsedSections)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const rudiment = useAppStore((s) => isRudiment(s.editor.exercise.id))
  const rows = practiceInspectorRows(rudiment)
  const toggleSection = (section: SectionName) => {
    const next = collapsed.includes(section) ? collapsed.filter((item) => item !== section) : [...collapsed, section]
    setDeviceSettings({ inspectorCollapsedSections: next })
  }
  return (
    <div className="flex flex-col gap-1">
      {SECTIONS.map((section) => (
        <InspectorSection key={section} name={section} collapsed={collapsed.includes(section)} onToggle={() => toggleSection(section)}>
          {section === 'Time' && <TimeRows />}
          {section === 'Groove' && <GrooveRows rows={rows.Groove} />}
          {section === 'Sticking' && <StickingRows rows={rows.Sticking} />}
          {section === 'Playback' && <PlaybackRows />}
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
          <span className={collapsed ? '-rotate-90' : ''}><ChevronIcon /></span>
        </button>
      </h2>
      <div id={id} hidden={collapsed} className="flex flex-col gap-1 pb-2">{children}</div>
    </section>
  )
}

function SettingRow({ name, value, children }: { name: RowName; value: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="px-1">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className="text-sm text-mute">{name}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onMouseDown={keepFocus}
          onClick={() => setOpen((wasOpen) => !wasOpen)}
          className="min-h-8 cursor-pointer rounded-sm border-0 bg-transparent px-2 text-right text-sm font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {value}
        </button>
      </div>
      {open && <div id={id} className="flex flex-col gap-2 py-2">{children}</div>}
    </div>
  )
}

function TimeRows() {
  const signature = useAppStore((s) => s.editor.exercise.timeSignature)
  const swing = useAppStore((s) => s.editor.exercise.practice.swing)
  return (
    <>
      <SettingRow name="Meter" value={signature}><TimeSignatureChoice /></SettingRow>
      <SettingRow name="Swing" value={swingPreset(swing)?.name ?? `${Math.round(swing * 100)}%`}><Swing /></SettingRow>
    </>
  )
}

function GrooveRows({ rows }: { rows: RowName[] }) {
  const practice = useAppStore((s) => s.editor.exercise.practice)
  const pattern = patternById(practice.pattern)
  const footName: Record<string, string> = { off: 'Off', one: '1', quarters: 'Beats', twoAndFour: '2 & 4', ands: '&s' }
  return (
    <>
      {rows.includes('Pattern') && <SettingRow name="Pattern" value={pattern.name}><PatternPicker /></SettingRow>}
      <SettingRow name="Bass drum" value={practice.bassDrum === 'off' ? 'Off' : 'Feathered'}><BassDrumControl /></SettingRow>
      <SettingRow name="Hi-hat foot" value={footName[practice.hihatFoot]}><HihatFootChoice /></SettingRow>
    </>
  )
}

function BassDrumControl() {
  const value = useAppStore((s) => s.editor.exercise.practice.bassDrum)
  const setBassDrum = useAppStore((s) => s.setBassDrum)
  return <Segmented label="Bass drum" fill options={[{ value: 'off' as const, label: 'Off' }, { value: 'feathered' as const, label: 'Feathered' }]} value={value} onChange={setBassDrum} />
}

function StickingRows({ rows }: { rows: RowName[] }) {
  const { sticking, leadHand } = useAppStore((s) => s.editor.exercise)
  return (
    <>
      {rows.includes('Mode') && <SettingRow name="Mode" value={{ natural: 'Natural', alternate: 'Alternate', off: 'Off' }[sticking]}><Choice label="Mode" setting="sticking" options={[{ value: 'natural', label: 'Natural' }, { value: 'alternate', label: 'Alternate' }, { value: 'off', label: 'Off' }]} /></SettingRow>}
      <SettingRow name="Lead" value={leadHand}><Choice label="Lead hand" setting="leadHand" options={[{ value: 'R', label: 'R' }, { value: 'L', label: 'L' }]} /></SettingRow>
      {rows.includes('Mode') && <ResetOverrides />}
    </>
  )
}

function PlaybackRows() {
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const countIn = useAppStore((s) => s.device.countIn)
  const clickMuted = useAppStore((s) => s.device.clickMuted)
  const loop = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const bars = useAppStore((s) => s.editor.exercise.bars.length)
  return (
    <>
      <SettingRow name="Tempo" value={`${bpm} BPM`}><TempoControl /></SettingRow>
      <SettingRow name="Count-in" value={countIn ? 'On' : 'Off'}><CountInToggle /></SettingRow>
      <SettingRow name="Loop" value={loopLabel(loop, bars)}><LoopChip /></SettingRow>
      <SettingRow name="Click" value={clickMuted ? 'Off' : 'On'}><ClickToggle /></SettingRow>
    </>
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
      <BpmStep step={-1} className={stepClass}><MinusIcon /></BpmStep>
      <span aria-live="polite" className="min-w-16 text-center font-mono tabular-nums">{bpm} BPM</span>
      <BpmStep step={1} className={stepClass}><PlusIcon /></BpmStep>
      <Button onPointerDown={(event) => event.button === 0 && tap()} onClick={(event) => event.detail === 0 && tap()}>Tap</Button>
    </div>
  )
}
