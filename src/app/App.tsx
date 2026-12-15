// The Console layout: one header across the window, and under it Browser | practice desk | Inspector.
// Either sidebar collapses to a rail; below 1000 px both open over the notation, and at 1024 px and
// below Practice's settings are drawers. The editor appears only in editing mode below the notation.
// The header's switch shows the Metronome beside the settings, without the Browser.
// Below 640 px, the phone layout: a column of header, notation, transport bar and tab bar, with the
// editor sheet sliding up over the foot of it, and the sidebars sliding in over the whole screen.
// Turned sideways, the header and tab bar give way to a rail of icons down the left.

import type { ReactNode, RefObject } from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EDITOR_SHEET_HEIGHT, GridEditor } from '@/features/editor/GridEditor'
import { useUndoKeys } from '@/features/editor/useEditorKeys'
import { HelpPage } from '@/features/help/HelpPage'
import { ExampleNotice } from '@/features/library/ExampleNotice'
import { Browser } from '@/features/library/Browser'
import { WelcomeCard } from '@/features/library/WelcomeCard'
import { MetronomePage } from '@/features/metronome/MetronomePage'
import { MetronomeScreen } from '@/features/metronome/MetronomeScreen'
import { ScreenTabs } from '@/features/metronome/ScreenTabs'
import { NotationView } from '@/features/notation/NotationView'
import { StaffPlayButton } from '@/features/playback/StaffPlayButton'
import { TransportBar } from '@/features/playback/TransportBar'
import type { TransportRoom } from '@/features/playback/TransportControls'
import { CleanRunsSheet } from '@/features/playback/CleanRuns'
import { PlaybackChips, TransportControls } from '@/features/playback/TransportControls'
import { PhoneSettings } from '@/features/settings/SettingsSidebar'
import { AppearanceButton, SoundButton } from '@/features/settings/SettingsPopovers'
import { SettingsSidebar } from '@/app/SettingsSidebar'
import { useAppStore } from '@/app/store'
import { useNarrowWindow, usePhoneOrientation, usePhoneWindow, useSettingsDrawerWindow } from '@/app/useMediaQuery'
import type { SidebarId, SidebarPlace, WorkstationLayout } from '@/app/workstation'
import { workstationLayout } from '@/app/workstation'
import { NameInput } from '@/components/NameInput'
import type { Side } from '@/components/Sidebar'
import { SidebarFullScreen, SidebarOverlay, SidebarRail } from '@/components/Sidebar'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { useSlide } from '@/components/useSlide'
import { useSwipe } from '@/components/useSwipe'
import { HelpIcon, MenuIcon, PencilIcon, SettingsIcon } from '@/components/icons'
import { isBuiltIn } from '@/core'

export function App() {
  const layout = useWorkstationLayout()
  const sidebars = useSidebars(layout)
  const phone = usePhoneWindow()
  const [barRef, room] = useExerciseBarRoom()
  const onMetronome = useAppStore((s) => s.device.screen === 'metronome')
  const editing = useAppStore((s) => s.editing)
  const setEditing = useAppStore((s) => s.setEditing)
  useEffect(() => {
    if (onMetronome) setEditing(false)
  }, [onMetronome, setEditing])
  useUndoKeys(!editing && !onMetronome)
  // The Help page, over the rest; app state, like the sheets, so no route.
  const [helpOpen, setHelpOpen] = useState(false)
  const help = helpOpen && <HelpPage onClose={() => setHelpOpen(false)} />
  if (phone)
    return (
      <>
        <PhoneLayout sidebars={sidebars} onHelp={() => setHelpOpen(true)} />
        {help}
      </>
    )
  return (
    <div className="flex h-dvh flex-col">
      {/* The same header on both screens, the switch in its middle, so nothing in it moves when the screen does. */}
      <header className={`${headerClass} grid grid-cols-[1fr_auto_1fr]`}>
        <Wordmark />
        <ScreenTabs place="header" />
        <div className="flex items-center justify-end gap-3">
          <NotSaving />
          {!onMetronome && <EditModeButton />}
          {/* The same buttons on both screens, so none moves when the screen does; the speaker's panel follows the screen. */}
          <Button size="md" icon aria-label="Help" title="Help and about" onClick={() => setHelpOpen(true)}>
            <HelpIcon />
          </Button>
          <SoundButton />
          <AppearanceButton />
          <SettingsToggle {...sidebars.settings} />
        </div>
      </header>
      {help}

      {/* The sidebars stay put under it on both screens; an overlay opens over this, below the header. */}
      <div className={`relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${layout.library === 'hidden' ? 'grid-cols-[1fr_auto]' : 'grid-cols-[auto_1fr_auto]'}`}>
        {layout.library !== 'hidden' && (
          <SidebarSlot name="Browser" side="left" {...sidebars.library}>
            <Browser onCollapse={sidebars.library.onCollapse} />
          </SidebarSlot>
        )}

        {onMetronome ? (
          <MetronomePage />
        ) : (
          <main className="flex min-h-0 min-w-0 flex-col">
            {/* The exercise's bar: its name, which takes the room the transport leaves and always shows about 12 letters;
                where that leaves no room for the playback chips, they take a row under it, so the sidebar never changes. */}
            <div ref={barRef} className="flex flex-col gap-2 border-b border-line px-4 py-2">
              <div className="flex items-center gap-3">
                <div className="flex min-w-[10ch] flex-1">
                  <ExerciseName />
                </div>
                <TransportControls room={room} />
              </div>
              {room === 'compact' && <PlaybackChips className="justify-end" />}
            </div>
            <ExampleNotice />
            {/* Practice keeps the sheet in place; editing adds the bar editor below it. */}
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <div data-sheet className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-line bg-paper text-ink">
                <NotationView corner={<StaffPlayButton />} grow={layout.growNotation} />
                <WelcomeCard onBrowse={sidebarShower(sidebars.library)} />
              </div>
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

/** The desktop header, on either screen. */
const headerClass = 'items-center gap-3 border-b border-line bg-card px-4 py-2'

/** The app's name, at the start of the desktop header. */
function Wordmark() {
  return (
    <h1 className="m-0 shrink-0 text-base font-bold whitespace-nowrap">
      Syncopate!
    </h1>
  )
}

/**
 * The phone layout: a compact header (menu, the exercise name or the screen's, settings), the screen
 * chosen, and the tab bar at the foot that switches between Practice and the Metronome; Help is at the
 * foot of the menu's sidebar, and `onHelp` opens it. Practice is
 * the notation filling the screen over the transport bar. Menu and settings open their sidebar over
 * the whole screen, sliding in; so does a swipe right and left on the screen, which pulls it in
 * under the finger, and a swipe back the other way closes it. Edit, in the transport bar, slides the
 * grid editor up as a sheet over the transport and tab bars, which its Done or a drag down closes;
 * while it's up, a play button floats over the notation above it. A built-in exercise, which can't be
 * changed, has no read-only notice; Copy takes Edit's place instead, and opens an editable copy.
 *
 * Turned sideways, the screen is short, so the header and tab bar go: a rail down the left holds
 * the exercises button, the screen tabs and settings, the exercise's name sits over the notation,
 * and the transport bar is drawn slimmer. Turning the phone keeps the screen, the open sheet and the
 * cursor bar, since it is this same layout either way.
 */
function PhoneLayout({ sidebars, onHelp }: { sidebars: Record<SidebarId, SidebarControl>; onHelp: () => void }) {
  const { library, settings } = sidebars
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const copyToLibrary = useAppStore((s) => s.duplicateOpenExercise)
  const onMetronome = useAppStore((s) => s.device.screen === 'metronome')
  const orientation = usePhoneOrientation()
  const landscape = orientation === 'landscape'
  const editing = useAppStore((s) => s.editing)
  const setEditing = useAppStore((s) => s.setEditing)
  // Built-ins are read-only; changing screens also leaves the editing mode.
  useEffect(() => {
    if (builtIn || onMetronome) setEditing(false)
  }, [builtIn, onMetronome, setEditing])
  const openEditor = useCallback(() => setEditing(true), [setEditing])
  const closeEditor = useCallback(() => setEditing(false), [setEditing])
  // A swipe up on the transport or tab bar pulls the sheet up, as Edit opens it.
  const footerSwipe = useSwipe({ up: builtIn || onMetronome ? undefined : openEditor })
  const pull = Math.min(0, footerSwipe.offset.y)
  const sheet = useSlide(editing, pull !== 0)
  const [footer, footerHeight] = useHeight()
  const screenSwipe = useSwipe({ left: settings.onOpen, right: library.onOpen })
  // The sheet floats over the screen and moves nothing under it; the notation only gains room at its
  // end, so its last lines can still scroll up clear of the sheet.
  const underSheet = `max(0px, calc(${EDITOR_SHEET_HEIGHT[orientation]} - ${footerHeight}px))`
  return (
    <div className="relative flex h-dvh overflow-hidden">
      {landscape && (
        <nav aria-label="Screens" className="flex w-[calc(3rem+env(safe-area-inset-left))] shrink-0 flex-col items-center gap-1 border-r border-line bg-panel pt-1 pb-1.5 pl-[env(safe-area-inset-left)]">
          <PhoneHeaderButton label="Open exercises" expanded={library.state === 'overlay'} onClick={library.onOpen} rail>
            <MenuIcon />
          </PhoneHeaderButton>
          <span aria-hidden className="my-0.5 h-px w-6 bg-line" />
          <ScreenTabs place="rail" />
          {!onMetronome && (
            <CleanRunsSheet>
              {(open, tick) => (
                <PhoneHeaderButton label="Clean runs" expanded={false} onClick={open} rail className="mt-auto">
                  {tick}
                </PhoneHeaderButton>
              )}
            </CleanRunsSheet>
          )}
          <PhoneHeaderButton label="Open settings" expanded={settings.state === 'overlay'} onClick={settings.onOpen} rail className={onMetronome ? 'mt-auto' : ''}>
            <SettingsIcon />
          </PhoneHeaderButton>
        </nav>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {!landscape && (
          <header className="flex shrink-0 items-center gap-1 border-b border-line bg-card px-1 pt-[env(safe-area-inset-top)]">
            <PhoneHeaderButton label="Open exercises" expanded={library.state === 'overlay'} onClick={library.onOpen}>
              <MenuIcon />
            </PhoneHeaderButton>
            <div className="flex min-w-0 flex-1 justify-center text-base">
              {onMetronome ? (
                <h1 className="m-0 text-lg font-semibold">Metronome</h1>
              ) : (
                <ExerciseName className="w-full text-center" />
              )}
            </div>
            {!onMetronome && (
              <CleanRunsSheet>
                {(open, tick) => (
                  <PhoneHeaderButton label="Clean runs" expanded={false} onClick={open}>
                    {tick}
                  </PhoneHeaderButton>
                )}
              </CleanRunsSheet>
            )}
            <PhoneHeaderButton label="Open settings" expanded={settings.state === 'overlay'} onClick={settings.onOpen}>
              <SettingsIcon />
            </PhoneHeaderButton>
          </header>
        )}
        <NotSaving className="border-b border-line bg-card px-3 py-1 text-xs" />
        {/* Sideways there's no header: the name sits over the notation, and the rail's lit icon names the Metronome. */}
        {landscape && !onMetronome && (
          <div data-sheet className="flex shrink-0 bg-paper pt-1.5 pr-[max(1rem,env(safe-area-inset-right))] pl-3 text-sm text-ink">
            <ExerciseName className="max-w-full" />
          </div>
        )}
        {/* A swipe left on the screen opens the settings, and right the exercises, as their buttons do. */}
        <div {...screenSwipe.props} className="relative flex min-h-0 flex-1 touch-pan-y flex-col">
          {onMetronome ? (
            <MetronomeScreen landscape={landscape} />
          ) : (
            <>
              <NotationView coveredBottom={editing ? underSheet : undefined} />
              <WelcomeCard onBrowse={sidebarShower(library)} />
            </>
          )}
        </div>
        {/* Under the sheet while it is up, so out of reach. */}
        <div ref={footer} {...footerSwipe.props} inert={editing} className="flex shrink-0 touch-pan-x flex-col">
          {!onMetronome && (
            <TransportBar
              slim={landscape}
              onEdit={builtIn || editing ? undefined : openEditor}
              onCopy={builtIn ? copyToLibrary : undefined}
            />
          )}
          {!landscape && <ScreenTabs />}
        </div>
      </div>
      {sheet.present && <GridEditor orientation={orientation} open={sheet.atOpen} pull={pull} onDone={closeEditor} />}

      {/* A swipe on the screen pulls in the exercises from the left, or the settings from the right. */}
      <SidebarFullScreen side="left" open={library.state === 'overlay'} pull={Math.max(0, screenSwipe.offset.x)} onClose={library.onCollapse}>
        <Browser fullScreen onCollapse={library.onCollapse} onHelp={onHelp} />
      </SidebarFullScreen>
      <SidebarFullScreen side="right" open={settings.state === 'overlay'} pull={Math.min(0, screenSwipe.offset.x)} onClose={settings.onCollapse}>
        <PhoneSettings onDone={settings.onCollapse} />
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

/**
 * The exercise bar's widths, in px, below which its controls don't all fit while leaving the
 * exercise name its 10 letters or so, measured with the click off (in the widest of the fonts the app
 * had: 32 padding, 96 name, a 12 gap and 746 transport, which Geist's fit in): under `full` the Click and Count-in
 * chips and the loop chip move to a row under the bar's. The Practice view toggle is in the header,
 * so it takes none of this.
 */
const EXERCISE_BAR_WIDTH = { full: 886 }

/**
 * A ref for the exercise's bar over the notation, and how much of the transport fits in it. That
 * depends on the bar's own width, which the window and the open sidebars both take from. While the
 * Metronome shows there's no bar, and the room stays as it was.
 */
function useExerciseBarRoom(): [(bar: HTMLElement | null) => void, TransportRoom] {
  const [bar, setBar] = useState<HTMLElement | null>(null)
  const [room, setRoom] = useState<TransportRoom>('compact')
  useLayoutEffect(() => {
    if (!bar) return
    // Kept as the step, not the width, so a resize re-renders only when the step changes.
    const observer = new ResizeObserver(() => {
      const width = bar.getBoundingClientRect().width
      setRoom(width >= EXERCISE_BAR_WIDTH.full ? 'full' : 'compact')
    })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [bar])
  return [setBar, room]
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

/** Edit is a transient mode; built-ins offer their copy action in the same place. */
function EditModeButton() {
  const editing = useAppStore((s) => s.editing)
  const setEditing = useAppStore((s) => s.setEditing)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const copyToLibrary = useAppStore((s) => s.duplicateOpenExercise)
  if (builtIn)
    return <Button size="md" title="Copy this built-in exercise to edit it" onClick={copyToLibrary}>Copy to Library to edit</Button>
  return (
    <Button
      size="md"
      variant={editing ? 'primary' : 'secondary'}
      aria-pressed={editing}
      title={editing ? 'Done editing' : 'Edit this exercise'}
      onClick={() => setEditing(!editing)}
      className={editing ? 'border-accent bg-accent text-on-accent' : ''}
    >
      {editing ? 'Done editing' : 'Edit'}
    </Button>
  )
}

/**
 * Each sidebar's state and its open and collapse actions, by its place in the `layout`. Docked,
 * whether it's open is the stored device setting. As a drawer it's a rail, and at most one drawer
 * shows as an overlay, which isn't stored, and which `Esc`, a click outside, opening an exercise or a
 * change of layout closes. On a phone both are drawers, opened over the whole screen.
 */
function useSidebars(layout: WorkstationLayout): Record<SidebarId, SidebarControl> {
  const device = useAppStore((s) => s.device)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const openId = useAppStore((s) => s.editor.exercise.id)
  const [overlay, setOverlay] = useState<SidebarId | null>(null)
  const phone = usePhoneWindow()
  const place = (id: SidebarId): SidebarPlace => (phone ? 'drawer' : layout[id])

  // An overlay closes when its sidebar docks or goes, and when an exercise is opened from it.
  const places = `${place('library')} ${place('settings')}`
  useEffect(() => setOverlay(null), [places, openId])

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

/** A handler that shows a sidebar, open or over the screen, leaving it be if it already shows (its open toggles an overlay). */
function sidebarShower({ state, onOpen }: SidebarControl): () => void {
  return () => {
    if (state === 'rail') onOpen()
  }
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
function ExerciseName({ className = '' }: { className?: string }) {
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
      <span className="flex shrink-0 group-hover:text-accent">
        <PencilIcon />
      </span>
    </button>
  )
}
