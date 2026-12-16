// The Console layout: one header across the window, and under it Browser | practice desk | Inspector.
// Either sidebar collapses to a rail; below 1000 px both open over the notation, and at 1024 px and
// below Practice's settings are drawers. The editor appears only in editing mode below the notation.
// The header's switch shows the Metronome beside the settings, without the Browser.
// Below 640 px, the phone layout: a column of header, notation, transport bar and tab bar, with the
// editor sheet sliding up over the foot of it, and the sidebars sliding in over the whole screen.
// Turned sideways, the header and tab bar give way to a rail of icons down the left.

import type { ReactNode, RefObject } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BarNumbers } from '@/features/editor/BarNumbers'
import { GridEditor } from '@/features/editor/GridEditor'
import { useExitEditing, useUndoKeys } from '@/features/editor/useEditorKeys'
import { HelpPage } from '@/features/help/HelpPage'
import { ExampleNotice } from '@/features/library/ExampleNotice'
import { SaveFailed } from '@/features/library/SaveFailed'
import { Browser } from '@/features/library/Browser'
import { MetronomePage } from '@/features/metronome/MetronomePage'
import { MetronomeScreen } from '@/features/metronome/MetronomeScreen'
import { ScreenTabs } from '@/features/metronome/ScreenTabs'
import { PhoneMetronomeSettings } from '@/features/metronome/PhoneMetronomeSettings'
import { ExampleLinks, FirstRunSheet, useFirstRun } from '@/features/library/FirstRun'
import { homeTopClass, useHomeDrop } from '@/features/library/useHomeDrop'
import { BarRuler } from '@/features/notation/BarRuler'
import { NotationView } from '@/features/notation/NotationView'
import { TurnAnnouncer } from '@/features/notation/TurnLabel'
import { StandView } from '@/features/notation/StandView'
import { stopExercise } from '@/features/playback/transport'
import { PlayButton } from '@/features/playback/PlayButton'
import { PracticeTransport, TransportBar } from '@/features/playback/TransportBar'
import { PhoneEditingHeader, PhonePracticeHeader } from '@/app/PhoneHeader'
import { CleanRunsSheet, CleanRunsStrip } from '@/features/playback/CleanRuns'
import { DarbukaSoundsMessage } from '@/features/playback/DarbukaSoundsMessage'
import { HeaderMix } from '@/features/playback/HeaderMix'
import { TempoPresetPills, TempoPresetRow } from '@/features/playback/TempoPresets'
import { TransportDisplay } from '@/features/playback/TransportDisplay'
import { usePlaybackKeys } from '@/features/playback/usePlaybackKeys'
import { PhoneSettings } from '@/features/settings/SettingsSidebar'
import { AppearanceButton, SoundButton } from '@/features/settings/SettingsPopovers'
import { SettingsSidebar } from '@/app/SettingsSidebar'
import { useAppStore } from '@/app/store'
import { type PhoneOrientation, useNarrowWindow, usePhoneOrientation, usePhoneWindow, useSettingsDrawerWindow } from '@/app/useMediaQuery'
import type { SidebarId, SidebarPlace, WorkstationLayout } from '@/app/workstation'
import { workstationLayout } from '@/app/workstation'
import { Wordmark } from '@/components/Logo'
import { NameInput } from '@/components/NameInput'
import type { Side } from '@/components/Sidebar'
import { SidebarFullScreen, SidebarOverlay, SidebarRail } from '@/components/Sidebar'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { useSlide } from '@/components/useSlide'
import { useSwipe } from '@/components/useSwipe'
import { HelpIcon, PencilIcon, SettingsIcon } from '@/components/icons'
import { isBuiltIn, isKitExercise } from '@/core'

export function App() {
  const layout = useWorkstationLayout()
  const sidebars = useSidebars(layout)
  const phone = usePhoneWindow()
  const onMetronome = useAppStore((s) => s.device.screen === 'metronome')
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const editing = useAppStore((s) => s.editing)
  const home = useAppStore((s) => phone && s.browsing)
  useExitEditing()
  useUndoKeys(!editing && !onMetronome && !home)
  usePlaybackKeys(!onMetronome && !home)
  // The Help page, over the rest; app state, like the sheets, so no route.
  const [helpOpen, setHelpOpen] = useState(false)
  const openHelp = useCallback(() => setHelpOpen(true), [])
  const help = helpOpen && <HelpPage onClose={() => setHelpOpen(false)} />
  if (phone)
    return (
      <>
        <PhoneLayout settings={sidebars.settings} onHelp={openHelp} />
        <TurnAnnouncer />
        {help}
      </>
    )
  return (
    <div className="flex h-dvh flex-col">
      {/* One header on both screens: the name and the switch first, so they never move when the screen does. On
          Practice, Play, the transport display and the Mix row follow. */}
      <header className="flex shrink-0 items-center gap-1.5 border-b border-line bg-card px-2 min-[900px]:gap-3 min-[900px]:px-4">
        <Wordmark />
        <ScreenTabs place="header" />
        {!onMetronome && (
          <>
            <PlayButton />
            <TransportDisplay />
          </>
        )}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 min-[900px]:gap-3">
          {/* Under 1200 px the Mix row folds into the speaker's panel. */}
          {!onMetronome && <HeaderMix className="hidden min-[1200px]:flex" />}
          <div className={onMetronome ? 'contents' : 'contents min-[1200px]:hidden'}>
            <SoundButton />
          </div>
          <Button size="md" icon aria-label="Help" title="Help and about" onClick={openHelp}>
            <HelpIcon />
          </Button>
          <AppearanceButton />
          <SettingsToggle {...sidebars.settings} />
        </div>
      </header>
      <NotSaving className="border-b border-line bg-card px-4 py-1" />
      <TurnAnnouncer />
      {help}

      {/* The sidebars stay put under it on both screens; an overlay opens over this, below the header. */}
      <div className={`relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${layout.library === 'hidden' ? 'grid-cols-[1fr_auto]' : 'grid-cols-[auto_1fr_auto]'}`}>
        {layout.library !== 'hidden' && (
          <SidebarSlot name="Collections" side="left" {...sidebars.library}>
            <Browser onCollapse={sidebars.library.onCollapse} />
          </SidebarSlot>
        )}

        {onMetronome ? (
          <div className="flex min-h-0 min-w-0 flex-col">
            <SaveFailed className="border-b border-line bg-card px-4 py-1.5" />
            <MetronomePage onPanel={sidebars.settings.onOpen} />
          </div>
        ) : (
          <main className="flex min-h-0 min-w-0 flex-col">
            {/* The exercise's bar: its name, and at the right, in the same height, a save that failed. */}
            <div className="flex h-12 items-center gap-3 border-b border-line px-4">
              <div className="flex min-w-[10ch] flex-1">
                <ExerciseName />
              </div>
              <SaveFailed className="max-w-3/4 min-w-0" />
            </div>
            <ExampleNotice />
            {/* Practice keeps the sheet in place; editing adds the bar editor below it. */}
            <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
              <BarRuler />
              <div data-sheet className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-line bg-paper text-ink">
                <NotationView grow={layout.growNotation} />
                <FirstRunSheet />
                {!kit && <DarbukaSoundsMessage />}
              </div>
              <UnderSheet />
            </div>
            {editing && <GridEditor />}
          </main>
        )}

        <SidebarSlot name="Settings" side="right" {...sidebars.settings}>
          <SettingsSidebar wide={sidebars.settings.state !== 'open'} onCollapse={sidebars.settings.onCollapse} />
        </SidebarSlot>
      </div>
    </div>
  )
}

/** How tall the failed-save message is on a phone held upright, where it lies over the notation's foot. */
const SAVE_FAILED_HEIGHT = '3rem'

type PhoneProps = { settings: SidebarControl; onHelp: () => void }

/** A landscape performance takes the screen. Keep an editor preview or an open drawer in place. */
function PhoneLayout(props: PhoneProps) {
  const orientation = usePhoneOrientation()
  const playingPractice = useAppStore((s) => s.playing && s.device.screen === 'practice' && !s.browsing && !s.editing)
  if (playingPractice && orientation === 'landscape' && props.settings.state !== 'overlay') return <StandView />
  return <PhoneDesk {...props} orientation={orientation} />
}

/** Home's foot, at the top of the upright phone's tab bar (`ScreenTabs`). Its shadow is clipped there too, so it falls only on the screen beside it. */
const ABOVE_TAB_BAR = 'bottom-[calc(3.75rem+env(safe-area-inset-bottom))] [clip-path:inset(0_-3rem_0_0)]'

/**
 * The phone layout (ADR 0022): Practice or the Metronome, with Home over it, all on one ground, with no bars
 * drawn behind the header and the tabs (ADR 0023). Home shows the exercises,
 * with Help beside the instrument switch. It slides in from the left, from its tab or under the finger on a
 * swipe right, and leaves the tab bar clear; another tab, or a swipe back, returns to the screen under it.
 * The exercise plays on until Home is all the way in. Pulling Home's list down, or the arrow by its last line,
 * takes it down off Practice instead. Practice's header holds the name over its book, time signature and
 * best clean tempo (which opens the clean runs), Edit and settings; then the notation;
 * then Click, Play and Loop, and the tempo presets. The screen's settings slide in from the right over the whole
 * screen, from their button or on a swipe left, and a swipe back closes them. Edit slides the grid editor up as a
 * sheet over the transport and tab bars, which the back arrow or a drag down closes. A built-in exercise, which can't be changed, has
 * no read-only notice; Copy takes Edit's place instead, and opens an editable copy.
 *
 * Turned sideways, the screen is short, so the header and tab bar go: a rail down the left holds
 * the tabs and the screen's clean runs and settings, the exercise's name sits over the notation,
 * and the transport bar is drawn slimmer. Turning the phone keeps the screen, the open sheet and the
 * cursor bar, since it is this same layout either way.
 */
function PhoneDesk({ settings, onHelp, orientation }: PhoneProps & { orientation: PhoneOrientation }) {
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const copyToLibrary = useAppStore((s) => s.duplicateOpenExercise)
  const metronomeChosen = useAppStore((s) => s.device.screen === 'metronome')
  const landscape = orientation === 'landscape'
  const editing = useAppStore((s) => s.editing)
  const setEditing = useAppStore((s) => s.setEditing)
  const browsing = useAppStore((s) => s.browsing)
  const setBrowsing = useAppStore((s) => s.setBrowsing)
  const screenSwipe = useSwipe({ left: settings.onOpen, right: () => setBrowsing(true) })
  const [selecting, setSelecting] = useState(false)
  const homeScroller = useRef<HTMLDivElement>(null)
  const homeDrop = useHomeDrop(homeScroller, { open: browsing, enabled: !selecting, swipingIn: screenSwipe.offset.x > 0 })
  // Home comes down into Practice, whichever screen it was over.
  const onMetronome = metronomeChosen && !homeDrop.pulled
  const practicing = !onMetronome
  // Built-ins are read-only; changing screens also leaves the editing mode.
  useEffect(() => {
    if (builtIn || !practicing) setEditing(false)
  }, [builtIn, practicing, setEditing])
  const openEditor = useCallback(() => setEditing(true), [setEditing])
  const closeEditor = useCallback(() => setEditing(false), [setEditing])
  // A swipe up on the transport or tab bar pulls the sheet up, as Edit opens it.
  const footerSwipe = useSwipe({ up: builtIn || !practicing || browsing ? undefined : openEditor })
  const pull = Math.min(0, footerSwipe.offset.y)
  const sheet = useSlide(editing, pull !== 0)
  const [footer, footerHeight] = useHeight()
  // Made once, so following a finger doesn't draw the cards again.
  const { practice } = homeDrop
  const home = useMemo(
    () => <Browser fullScreen onHelp={onHelp} selecting={selecting} onSelecting={setSelecting} scroller={homeScroller} onPractice={practice} />,
    [onHelp, selecting, practice],
  )
  // Sideways the rail's tabs still leave Home.
  if (selecting && !browsing) setSelecting(false)
  const [sheetHeight, setSheetHeight] = useState(0)
  // The sheet floats over the screen and moves nothing under it (but the kit's sliding line, below); the
  // notation only gains room at its end, so its last lines can still scroll up clear of the sheet.
  const underSheet = `${Math.max(0, sheetHeight - footerHeight)}px`
  // So does the failed-save message, held upright. Once made, its room stays, as taking it away could scroll the notation.
  const saveFailed = useAppStore((s) => s.failedSaves.length > 0)
  const [messageRoom, setMessageRoom] = useState(false)
  if (saveFailed && !messageRoom) setMessageRoom(true)
  // Editing the kit held upright, the notation is one sliding line under the bar numbers, in what room the sheet leaves.
  const sliding = editing && !landscape && kit
  const room = [editing && underSheet, messageRoom && !landscape && SAVE_FAILED_HEIGHT].filter(Boolean).join(' + ')
  return (
    <div className="relative flex h-dvh overflow-hidden">
      {landscape && (
        <nav aria-label="Screens" className="flex w-[calc(3rem+env(safe-area-inset-left))] shrink-0 flex-col items-center gap-1 pt-1 pb-1.5 pl-[env(safe-area-inset-left)]">
          <ScreenTabs place="rail" />
          {/* These are the screen's own, so not over Home. */}
          {practicing && !browsing && (
            <CleanRunsSheet>
              {(open, tick) => (
                <PhoneHeaderButton label="Clean runs" expanded={false} onClick={open} rail className="mt-auto">
                  {tick}
                </PhoneHeaderButton>
              )}
            </CleanRunsSheet>
          )}
          {!browsing && (
            <PhoneHeaderButton label="Open settings" expanded={settings.state === 'overlay'} onClick={settings.onOpen} rail className={onMetronome ? 'mt-auto' : ''}>
              <SettingsIcon />
            </PhoneHeaderButton>
          )}
        </nav>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div inert={browsing} className="contents">
          {!landscape && practicing && editing && <PhoneEditingHeader name={<ExerciseName plain className="w-full justify-start! text-left" />} onBack={closeEditor} />}
          {!landscape && practicing && !editing && (
            <PhonePracticeHeader
              name={<ExerciseName plain className="w-full justify-start! text-left" />}
              onEdit={openEditor}
              onCopy={copyToLibrary}
              onSettings={settings.onOpen}
              settingsOpen={settings.state === 'overlay'}
            />
          )}
          {!landscape && onMetronome && (
            <header className="flex shrink-0 items-center gap-1 px-1 pt-[env(safe-area-inset-top)]">
              <h1 className="m-0 min-w-0 flex-1 pl-3 text-lg font-semibold">Metronome</h1>
              <PhoneHeaderButton label="Open settings" expanded={settings.state === 'overlay'} onClick={settings.onOpen}>
                <SettingsIcon />
              </PhoneHeaderButton>
            </header>
          )}
          <NotSaving className="border-b border-line bg-card px-3 py-1 text-xs" />
          {!practicing && <SaveFailed className="border-b border-line bg-card py-1.5 pr-[max(0.75rem,env(safe-area-inset-right))] pl-3" />}
          {/* Sideways there's no header: the name sits over the notation, and the rail's lit icon names the Metronome. */}
          {landscape && practicing && (
            <div className="flex shrink-0 gap-3 pt-1.5 pr-[max(1rem,env(safe-area-inset-right))] pl-3 text-sm text-ink">
              <ExerciseName className="max-w-full" />
              {/* Shorter than the name, so the row keeps its height; its buttons stand out over the notation's top margin. */}
              <SaveFailed className="relative z-10 ml-auto h-5 max-w-3/4 min-w-0" />
            </div>
          )}
          {/* Swipe left for settings or right for Home, but not over the sliding line, which a swipe on the grid moves. */}
          <div {...(sliding ? {} : screenSwipe.props)} className="relative flex min-h-0 flex-1 touch-pan-y flex-col">
            {onMetronome ? (
              <MetronomeScreen landscape={landscape} />
            ) : (
              <>
                {sliding && <BarNumbers />}
                {/* The ruler picks the bar of the darbuka's the sheet edits. It lies across the notation's top
                    margin, so the staff doesn't move. */}
                {editing && !landscape && !kit && (
                  <div className="absolute inset-x-0 top-0 z-10 bg-bg px-2 py-1.5">
                    <BarRuler />
                  </div>
                )}
                <NotationView sliding={sliding} coveredBottom={room && !sliding ? `calc(${room})` : undefined} />
                {/* The sliding line is drawn to fit over them, so nothing on it is covered. */}
                {sliding && <div aria-hidden className="shrink-0" style={{ height: `calc(${room})` }} />}
                {/* Over the notation's foot, above the transport bar or the editor sheet. */}
                {!landscape && (
                  <div className="absolute inset-x-0 z-10" style={{ bottom: editing ? underSheet : 0, height: saveFailed ? SAVE_FAILED_HEIGHT : 0 }}>
                    <SaveFailed className="h-full border-t border-line bg-card px-3" />
                  </div>
                )}
                <FirstRunSheet examples />
                {/* Over the failed-save message, when that's there too. */}
                {!kit && <DarbukaSoundsMessage className={saveFailed && !landscape ? 'bottom-15' : 'bottom-3'} />}
              </>
            )}
          </div>
        </div>
        {/* Under the sheet while it is up, so out of reach. */}
        <div ref={footer} {...footerSwipe.props} inert={editing} className="flex shrink-0 touch-pan-x flex-col">
          <div inert={browsing} className="contents">
            {practicing && landscape && (
              <TransportBar slim onEdit={builtIn || editing ? undefined : openEditor} onCopy={builtIn ? copyToLibrary : undefined} />
            )}
            {practicing && !landscape && (
              <>
                <PracticeTransport />
                <div className="px-3 pb-2">
                  <TempoPresetPills />
                </div>
              </>
            )}
          </div>
          {/* Under the actions while selecting exercises on Home. */}
          <div inert={selecting} className="contents">
            {!landscape && <ScreenTabs />}
          </div>
        </div>
        {/* Over the editor sheet too, as that slides away. */}
        <SidebarFullScreen
          side="left"
          open={browsing}
          pull={Math.max(0, screenSwipe.offset.x)}
          // Selecting exercises, a stray swipe would lose the ticks; Cancel is the way out.
          onClose={selecting ? undefined : () => setBrowsing(false)}
          onOpened={stopExercise}
          staysPut={homeDrop.dropped}
          className={`absolute inset-x-0 top-0 z-25 pt-[env(safe-area-inset-top)] ${landscape ? 'bottom-0 pr-[env(safe-area-inset-right)]' : selecting ? 'bottom-0' : ABOVE_TAB_BAR} ${homeDrop.uncovered ? 'bg-transparent! shadow-none!' : ''}`}
        >
          <div {...homeDrop.props} className="group/home flex min-h-0 min-w-0 flex-1 flex-col">
            <NotSaving className={`border-b border-line bg-card px-3 py-1 text-xs ${homeTopClass}`} />
            {/* The screen's own is under this one, and a failed save is why a change of instrument stays where it is. */}
            <SaveFailed className={`shrink-0 border-b border-line bg-card px-3 py-1.5 ${homeTopClass}`} />
            <div className="flex min-h-0 flex-1">{home}</div>
          </div>
        </SidebarFullScreen>
      </div>
      {sheet.present && <GridEditor orientation={orientation} open={sheet.atOpen} pull={pull} onDone={closeEditor} onHeight={setSheetHeight} />}

      {/* The current screen's settings, on a swipe left too. */}
      <SidebarFullScreen side="right" open={settings.state === 'overlay'} pull={Math.min(0, screenSwipe.offset.x)} onClose={settings.onCollapse}>
        {onMetronome ? <PhoneMetronomeSettings onDone={settings.onCollapse} /> : <PhoneSettings onDone={settings.onCollapse} />}
      </SidebarFullScreen>
    </div>
  )
}

/** A ref for an element, and its height in px, kept up to date as it changes. */
function useHeight(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, height]
}

/** A header button on a phone, for the exercises or settings: its icon drawn larger, big enough for a finger. */
function PhoneHeaderButton({
  label,
  expanded,
  onClick,
  rail = false,
  className = '',
  children,
}: {
  label: string
  expanded: boolean
  onClick: () => void
  /** On the rail down the side of a phone turned sideways, where it's as small as the screen tabs beside it. */
  rail?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <Button
      variant="ghost"
      size="lg"
      icon
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className={`active:bg-hover ${rail ? 'size-10! text-mute' : ''} ${className}`}
    >
      <span aria-hidden className="flex [&>svg]:size-5">
        {children}
      </span>
    </Button>
  )
}

/** The header's button that shows the settings sidebar or hides it, on either screen, lit while it shows. */
function SettingsToggle({ state, onOpen, onCollapse }: SidebarControl) {
  const shown = state !== 'rail'
  return (
    <Button
      size="md"
      icon
      aria-label="Settings"
      aria-expanded={shown}
      title={shown ? 'Hide settings' : 'Show settings'}
      onClick={state === 'open' ? onCollapse : onOpen}
    >
      <SettingsIcon />
    </Button>
  )
}

/** The warning shown when storage failed, so changes won't survive a reload. */
function NotSaving({ className = '' }: { className?: string }) {
  const saving = useAppStore((s) => s.saving)
  if (saving) return null
  return (
    <span className={`font-semibold text-danger ${className}`} title="This browser blocked storage, or it failed to open">
      Not saving: changes will be lost on reload
    </span>
  )
}

/** How a sidebar shows: in its column, as a rail, or as a rail with the sidebar over the notation. */
type SidebarState = 'open' | 'rail' | 'overlay'

interface SidebarControl {
  state: SidebarState
  onOpen: () => void
  onCollapse: () => void
}

const STORED_OPEN = { library: 'librarySidebarOpen', settings: 'settingsSidebarOpen' } as const

/** The desktop Workstation's layout for the screen showing, the window's width and the device settings. */
function useWorkstationLayout(): WorkstationLayout {
  const narrow = useNarrowWindow()
  const settingsDrawer = useSettingsDrawerWindow()
  const screen = useAppStore((s) => s.device.screen)
  const fitNotation = useAppStore((s) => s.device.fitNotation)
  return workstationLayout(screen, { narrow, settingsDrawer }, { fitNotation })
}

/** Edit in the accent, so it's found at a glance. */
const EDIT_CLASS = 'border-accent! bg-card! text-accent! hover:bg-select! hover:text-ink!'

/**
 * Edit, at the right end of the row under the sheet, over where the editor opens; built-ins offer
 * their copy action in the same place.
 */
function EditModeButton() {
  const editing = useAppStore((s) => s.editing)
  const setEditing = useAppStore((s) => s.setEditing)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const copyToLibrary = useAppStore((s) => s.duplicateOpenExercise)
  if (builtIn)
    return (
      <Button size="md" title="Copy this built-in exercise to your Library to edit it" onClick={copyToLibrary} className={EDIT_CLASS}>
        <PencilIcon />
        <span className="hidden min-[1400px]:inline">Copy to Library to edit</span>
        <span className="min-[1400px]:hidden">Copy to edit</span>
      </Button>
    )
  return (
    <Button
      size="md"
      aria-pressed={editing}
      title={editing ? 'Done editing' : 'Edit this exercise'}
      onClick={() => setEditing(!editing)}
      className={editing ? 'border-accent! bg-accent! text-on-accent! hover:opacity-90' : EDIT_CLASS}
    >
      {!editing && <PencilIcon />}
      {editing ? 'Done editing' : 'Edit'}
    </Button>
  )
}

/**
 * Each sidebar's state and its open and collapse actions, by its place in the `layout`. Docked,
 * whether it's open is the stored device setting. As a drawer it's a rail, and at most one drawer
 * shows as an overlay, which isn't stored, and which `Esc`, a click outside, opening an exercise or a
 * change of layout closes; a change of instrument leaves it open, to pick an exercise from. On a phone
 * only the settings open this way, over the whole screen; Home has the exercises.
 */
function useSidebars(layout: WorkstationLayout): Record<SidebarId, SidebarControl> {
  const device = useAppStore((s) => s.device)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const openId = useAppStore((s) => s.editor.exercise.id)
  const instrument = useAppStore((s) => s.editor.exercise.instrument)
  const [overlay, setOverlay] = useState<SidebarId | null>(null)
  const phone = usePhoneWindow()
  const place = (id: SidebarId): SidebarPlace => (phone ? 'drawer' : layout[id])

  // An overlay closes when its sidebar docks or goes, and when an exercise is opened from it.
  const places = `${place('library')} ${place('settings')}`
  const lastInstrument = useRef(instrument)
  useEffect(() => {
    if (lastInstrument.current === instrument) setOverlay(null)
    lastInstrument.current = instrument
  }, [places, openId, instrument])

  useEffect(() => {
    if (!overlay) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // A text field or a dialog in the sidebar, or an open menu anywhere, has its own Escape.
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return
      if (document.querySelector('dialog[open], [role=menu]')) return
      // Ahead of the editor's keys, which then don't see it.
      e.preventDefault()
      e.stopPropagation()
      setOverlay(null)
    }
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [overlay])

  const control = (id: SidebarId): SidebarControl =>
    place(id) !== 'docked'
      ? {
          state: overlay === id ? 'overlay' : 'rail',
          onOpen: () => setOverlay(overlay === id ? null : id),
          onCollapse: () => setOverlay(null),
        }
      : {
          state: device[STORED_OPEN[id]] ? 'open' : 'rail',
          onOpen: () => setDeviceSettings({ [STORED_OPEN[id]]: true }),
          onCollapse: () => setDeviceSettings({ [STORED_OPEN[id]]: false }),
        }
  return { library: control('library'), settings: control('settings') }
}

/** Under the sheet: the tempo presets and the clean runs, or on a first visit the examples to hear first, in the same height. */
function UnderSheet() {
  const firstRun = useFirstRun()
  return (
    <div className="@container flex h-8 min-w-0 shrink-0 items-center gap-3">
      {firstRun ? (
        <ExampleLinks className="h-8 min-w-0 flex-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none]" />
      ) : (
        <>
          <TempoPresetRow />
          <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
          <div className="min-w-0 flex-1">
            <CleanRunsStrip />
          </div>
        </>
      )}
      <EditModeButton />
    </div>
  )
}

/** A sidebar's grid column: the sidebar itself, or its rail, with the sidebar over the notation as an overlay. */
function SidebarSlot({ name, side, state, onOpen, onCollapse, children }: SidebarControl & { name: string; side: Side; children: ReactNode }) {
  if (state === 'open') return children
  return (
    <>
      <SidebarRail name={name} side={side} expanded={state === 'overlay'} onOpen={onOpen} />
      {state === 'overlay' && (
        <>
          {/* A click outside the overlay closes it; the rails stay uncovered, so the other one opens at once. */}
          <div
            aria-hidden
            className="absolute inset-y-0 right-8 left-8 z-20"
            onMouseDown={(e) => {
              e.preventDefault()
              onCollapse()
            }}
          />
          <SidebarOverlay side={side}>{children}</SidebarOverlay>
        </>
      )}
    </>
  )
}

/** The open exercise's name and a pencil; click either to rename it in place. A built-in exercise's name is fixed, with no pencil. */
function ExerciseName({ className = '', plain = false }: { className?: string; plain?: boolean }) {
  const { id, name } = useAppStore((s) => s.editor.exercise)
  const renameExercise = useAppStore((s) => s.renameExercise)
  const [renaming, setRenaming] = useState(false)
  if (isBuiltIn(id)) return <span className={`truncate px-1 text-mute ${className}`}>{name}</span>
  if (renaming)
    return (
      <NameInput
        name={name}
        onDone={(newName) => {
          if (newName !== null) renameExercise(id, newName)
          setRenaming(false)
        }}
        className={className || 'w-56 max-w-full'}
      />
    )
  return (
    <button
      type="button"
      title="Rename"
      onMouseDown={keepFocus}
      onClick={() => setRenaming(true)}
      className={`group inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded border border-transparent bg-transparent px-1 text-mute hover:border-edge hover:text-ink ${className}`}
    >
      <span className="truncate">{name}</span>
      {/* `plain` on the phone, where the pencil beside it edits the exercise. */}
      {!plain && (
        <span className="flex shrink-0 group-hover:text-accent">
          <PencilIcon />
        </span>
      )}
    </button>
  )
}
