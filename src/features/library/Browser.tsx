import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button, buttonClass } from '@/components/Button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DoneButton } from '@/components/DoneButton'
import { ChevronIcon, CloseIcon, DuplicateIcon, HelpIcon, MoreIcon, PencilIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { Menu, type MenuItem } from '@/components/Menu'
import { NameInput } from '@/components/NameInput'
import { PatternDialog } from '@/components/PatternDialog'
import { SelectButtonFace, selectButtonClass } from '@/components/SelectMenu'
import { SidebarHeading } from '@/components/Sidebar'
import { HomeStart } from '@/features/library/HomeStart'
import { BestCleanBpm } from '@/features/playback/CleanRuns'
import { AppearanceButton } from '@/features/settings/SettingsPopovers'
import { keepFocus } from '@/components/keepFocus'
import type { CardFilters, Exercise, ExerciseInstrument, Folder, InstrumentCounts, LibraryTab, TimeSignature } from '@/core'
import {
  DARBUKA_TIME_SIGNATURES,
  INSTRUMENT_NAME,
  RUDIMENT_FAMILIES,
  TIME_SIGNATURES,
  countByInstrument,
  exampleExercises,
  exampleTitle,
  foldersByName,
  filterCards,
  isBuiltIn,
  libraryView,
  rhythmExercises,
  rudimentExercises,
  rudimentList,
  tabListing,
} from '@/core'
import { ALL_CARDS, currentFilters, homeSession, rememberCollection, tabOnReturn } from '@/features/library/homeSession'
import { downloadExport } from './download'
import { exerciseCount } from './exerciseCount'
import { ImportFile } from './ImportFile'
import { deleteFolderMessage, importedMessage } from './instrumentCounts'
import { InstrumentSwitch } from './InstrumentSwitch'
import { CardGrid, ExerciseCard, LibraryFilters } from '@/features/library/LibraryCards'
import { PatternStripView } from './PatternStripView'
import { useExerciseDrop } from './useExerciseDrop'

/** The built-in examples, the same every time; never stored (ADR 0008). */
const EXAMPLES = exampleExercises()

/** The rudiments' exercises by id, for the phone's cards. */
const RUDIMENT_EXERCISES = new Map(rudimentExercises().map((exercise) => [exercise.id, exercise]))

/** The 40 rudiments by family; never stored (ADR 0018). */
const RUDIMENT_LIST = rudimentList()
const RUDIMENTS_BY_FAMILY = RUDIMENT_FAMILIES.map((family) => ({ family, rudiments: RUDIMENT_LIST.filter((r) => r.family === family) }))

/** The darbuka's rhythms; never stored either. */
const RHYTHMS = rhythmExercises()

/** Each instrument's collections and how many each built-in one holds, the drummer's own first and the examples last. */
const COLLECTIONS: Record<ExerciseInstrument, { id: LibraryTab; label: string; count?: number }[]> = {
  'drum-kit': [
    { id: 'library', label: 'Library' },
    { id: 'rudiments', label: 'Rudiments', count: RUDIMENT_LIST.length },
    { id: 'examples', label: 'Examples', count: EXAMPLES.length },
  ],
  darbuka: [
    { id: 'library', label: 'Library' },
    { id: 'rhythms', label: 'Rhythms', count: RHYTHMS.length },
  ],
}

/** The time signatures each instrument's exercises can be in, for the phone's filter. */
const INSTRUMENT_TIME_SIGNATURES: Record<ExerciseInstrument, readonly TimeSignature[]> = {
  'drum-kit': TIME_SIGNATURES,
  darbuka: DARBUKA_TIME_SIGNATURES,
}

/** A desktop row's pattern strip, in px. Only the darbuka's rows have one; the phone's cards have their own. */
const RHYTHM_STRIP = { width: 64, height: 16 }
/** In the Library it's narrower, to leave the drummer's own names more room. */
const ROW_STRIP = { width: 44, height: 16 }

/** A toolbar icon button or menu button; `large` is big enough for a finger. */
const toolSize = (large: boolean) => (large ? 'lg' : 'md')
const toolClass = (large: boolean) => buttonClass({ size: toolSize(large), icon: true })

/** A row's height: 28 px, as in a DAW's browser, or 44 px for a finger. */
const rowHeight = (large: boolean) => (large ? 'min-h-11' : 'min-h-7')

/**
 * A tree row's button, in the selection fill when it's the open exercise, in semibold unless its
 * name wraps (`plain`).
 */
const rowClass = (open: boolean, large: boolean, { plain = false } = {}) =>
  `cursor-pointer rounded-md border-0 px-2 text-left ${large ? 'py-3' : 'py-1'} ${
    open ? `bg-accent-tint text-ink ${plain ? '' : 'font-semibold'}` : 'bg-transparent hover:bg-hover'
  }`

/** An exercise's button in a list. */
const listButtonClass = (open: boolean, large: boolean) => `block min-w-0 flex-1 truncate ${rowClass(open, large)}`

/** A folder's or a family's chevron: down while it's open, pointing right while it's folded. */
function FoldChevron({ open }: { open: boolean }) {
  return (
    <span aria-hidden className={`flex transition-transform duration-150 ease-out ${open ? '' : '-rotate-90'}`}>
      <ChevronIcon />
    </span>
  )
}

/** A drop target, outlined in the selection blue while an exercise is dragged over it; inset, as the list clips. */
const dropTargetClass = (over: boolean) => `rounded-md ${over ? 'outline-2 -outline-offset-2 outline-accent' : ''}`

/**
 * Collections on the desktop, Home or the exercises panel on a phone. Home has no collapse
 * button. Import lives here so changing collection or instrument keeps its question and message.
 */
export function Browser({ onCollapse, fullScreen = false, onHelp }: { onCollapse?: () => void; fullScreen?: boolean; onHelp?: () => void }) {
  const instrument = useAppStore((s) => s.editor.exercise.instrument)
  /** How many exercises the last import stored for each instrument, shown until it's dismissed. */
  const [imported, setImported] = useState<InstrumentCounts | null>(null)
  const name = !onCollapse ? 'Home' : fullScreen ? 'Exercises' : 'Collections'
  const scroll = useRef<HTMLDivElement>(null)
  const view = homeSession[instrument]
  const position = onCollapse ? 'panelScroll' : 'homeScroll'
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = view[position]
  }, [view, position])

  const listing = (
    <ImportFile onImported={setImported}>
      {(pick) => (
        // Ticks and unfinished renames belong to this instrument alone.
        <Collections
          key={instrument}
          instrument={instrument}
          fullScreen={fullScreen}
          onCollapse={onCollapse}
          onImport={pick}
          imported={imported}
          onDismissImported={() => setImported(null)}
        />
      )}
    </ImportFile>
  )
  if (fullScreen) {
    return (
      <aside aria-label={name} className="flex min-h-0 w-full flex-col bg-panel [&_dialog_button]:min-h-11 [&_dialog_input]:min-h-11">
        <header className="flex h-13 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-3.5">
          <h1 className="mr-auto text-xl font-bold">{name}</h1>
          <InstrumentSwitch />
          {!onCollapse && <AppearanceButton phone />}
          {onHelp && (
            <Button variant="ghost" size="lg" icon aria-label="Help" title="Help" onClick={onHelp} className="[&>svg]:size-5">
              <HelpIcon />
            </Button>
          )}
          {onCollapse && <DoneButton label="Close exercises" onClick={onCollapse} />}
        </header>
        <div
          ref={scroll}
          onScroll={(e) => {
            view[position] = e.currentTarget.scrollTop
          }}
          className="flex min-h-0 flex-1 touch-pan-y flex-col gap-2 overflow-x-hidden overflow-y-auto px-2.5 py-2.5"
        >
          {!onCollapse && <HomeStart />}
          {listing}
        </div>
      </aside>
    )
  }
  return (
    <aside aria-label={name} className="flex min-h-0 w-[240px] flex-col gap-2 overflow-y-auto border-r border-line bg-panel px-2.5 py-3">
      {onCollapse && <SidebarHeading name={name} side="left" onCollapse={onCollapse} />}
      {listing}
      <InstrumentSwitch />
    </aside>
  )
}

/**
 * The open instrument's collections, with a dot on the one holding the open exercise while another
 * shows. The desktop has a tree under the collection rows. The phone has cards under a row of tabs.
 * Only this instrument's exercises are listed, counted, filtered and ticked. The folders are shared.
 * Ticks stay through filtering. On the desktop a double-click renames and a drag moves exercises
 * into or out of a folder. On the phone Filter offers Rename and Delete for the chosen book.
 */
function Collections({
  instrument,
  fullScreen,
  onCollapse,
  onImport,
  imported,
  onDismissImported,
}: {
  instrument: ExerciseInstrument
  fullScreen: boolean
  onCollapse?: () => void
  onImport: () => void
  imported: InstrumentCounts | null
  onDismissImported: () => void
}) {
  const kit = instrument === 'drum-kit'
  const collections = COLLECTIONS[instrument]
  // Every exercise, for Export all and what a folder holds. The rest is about this instrument's.
  const stored = useAppStore((s) => s.library)
  const library = stored.filter((e) => e.instrument === instrument)
  const openId = useAppStore((s) => s.editor.exercise.id)
  const deviceTab = useAppStore((s) => s.device.libraryTab)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const deviceFamilies = useAppStore((s) => s.device.openRudimentFamilies)
  const session = fullScreen ? homeSession[instrument] : undefined
  const [phoneTab, setPhoneTab] = useState(session && tabOnReturn(session, library.length))
  const [phoneFamilies, setPhoneFamilies] = useState(session?.families ?? [])
  const tab = phoneTab ?? deviceTab
  const chooseTab = (id: LibraryTab) => {
    if (fullScreen) setPhoneTab(id)
    else setDeviceSettings({ libraryTab: id })
  }
  const openFamilies = fullScreen ? phoneFamilies : deviceFamilies
  const builtInCleanRuns = useAppStore((s) => s.builtInCleanRuns)
  const builtInOpen = isBuiltIn(openId)
  const openInStore = useAppStore((s) => s.openExercise)
  // The exercises panel can open over the phone editor. Picking an exercise leaves it.
  const openExercise = (id: string) => {
    if (fullScreen) useAppStore.getState().setEditing(false)
    openInStore(id)
    setDeviceSettings({ screen: 'practice' })
    if (fullScreen) onCollapse?.()
  }
  const createExercise = useAppStore((s) => s.createExercise)
  const createDarbukaExercise = useAppStore((s) => s.createDarbukaExercise)
  const createFromPattern = useAppStore((s) => s.createFromPattern)
  // The panel can be over the Metronome. A new exercise belongs on Practice there too.
  const startExercise = (create: () => void) => {
    create()
    if (fullScreen && onCollapse) setDeviceSettings({ screen: 'practice' })
  }
  const duplicateOpenExercise = useAppStore((s) => s.duplicateOpenExercise)
  const duplicateExercises = useAppStore((s) => s.duplicateExercises)
  const renameExercise = useAppStore((s) => s.renameExercise)
  const deleteExercises = useAppStore((s) => s.deleteExercises)
  const folders = useAppStore((s) => s.folders)
  const collapsedIds = useAppStore((s) => s.device.collapsedFolderIds)
  const createFolder = useAppStore((s) => s.createFolder)
  const renameFolder = useAppStore((s) => s.renameFolder)
  const deleteFolder = useAppStore((s) => s.deleteFolder)
  const setFolderCollapsed = useAppStore((s) => s.setFolderCollapsed)
  const moveToFolder = useAppStore((s) => s.moveToFolder)
  const [filters, setFilters] = useState<CardFilters>(session?.filters ?? ALL_CARDS)
  const filter = filters.name
  /** The exercise or folder whose name is being edited in place. */
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  /** The exercises waiting on the delete confirm, if it's showing. */
  const [toDelete, setToDelete] = useState<Exercise[] | null>(null)
  /** Whether New from pattern's dialog is showing. */
  const [newFromPatternOpen, setNewFromPatternOpen] = useState(false)
  /** The folder waiting on the delete confirm, if it's showing. */
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null)
  const inFolder = (folderId: string) => stored.filter((e) => e.folderId === folderId)
  /** The other instrument, if the folder holds any of its exercises. */
  const sharedWith = (folderId: string) => inFolder(folderId).find((e) => e.instrument !== instrument)?.instrument
  const view = fullScreen ? { folders: [], loose: [] } : libraryView({ library, folders, filter, collapsedIds })
  const cardFilters = currentFilters(filters, folders)
  const cards = fullScreen ? filterCards(library, cardFilters) : []
  const renamingFolder = fullScreen && renamingId ? folders.find((f) => f.id === renamingId) : undefined
  useLayoutEffect(() => {
    if (session) rememberCollection(session, tab, library.length, cardFilters, phoneFamilies)
  }, [session, tab, library.length, cardFilters, phoneFamilies])
  // Exercises discarded or deleted since they were ticked drop out here.
  const selected = library.filter((e) => selectedIds.has(e.id))
  const moveMenu = useRef<HTMLDivElement>(null)
  const moveSelected = (folderId: string | null) => {
    moveToFolder(
      selected.map((x) => x.id),
      folderId,
    )
    // Chosen from the keyboard, the menu gives the focus back to its button; Space and Enter belong to the editor.
    const focused = document.activeElement
    if (focused instanceof HTMLElement && moveMenu.current?.contains(focused)) focused.blur()
  }
  const panelId = useId()
  const deleteOpen = () => setToDelete(library.filter((e) => e.id === openId))
  const more: MenuItem[] = [
    { label: 'Import…', onSelect: onImport },
    { label: 'Export all', onSelect: () => downloadExport(stored, folders) },
  ]
  if (fullScreen && selected.length) {
    const group = `${selected.length} selected`
    more.push(
      {
        label: 'Duplicate',
        group,
        onSelect: () => {
          duplicateExercises(selected.map((e) => e.id))
          setSelectedIds(new Set())
        },
      },
      { label: 'Export', group, onSelect: () => downloadExport(selected, folders) },
      { label: 'Delete', group, onSelect: () => setToDelete(selected) },
    )
  } else if (fullScreen) {
    more.push(
      { label: builtInOpen ? 'Copy to Library' : 'Duplicate', group: 'Open exercise', onSelect: () => startExercise(duplicateOpenExercise) },
      { label: 'Delete', group: 'Open exercise', disabled: builtInOpen, onSelect: deleteOpen },
    )
  }

  const toggleSelected = (id: string) =>
    setSelectedIds((ids) => {
      const next = new Set(ids)
      if (!next.delete(id)) next.add(id)
      return next
    })

  /** Moves exercises to a folder, or none; a ticked one brings the other ticked ones with it. */
  const { dropTarget, dragProps, dropProps } = useExerciseDrop((id, folderId) =>
    moveToFolder(selectedIds.has(id) ? selected.map((e) => e.id) : [id], folderId),
  )

  const exerciseRow = (exercise: Exercise, indented: boolean) => (
    <li
      key={exercise.id}
      // Not while renaming, so the name's text can be selected with the mouse.
      draggable={renamingId !== exercise.id}
      {...dragProps(exercise.id)}
      className={`group flex items-center gap-1 ${indented ? 'pl-6' : 'pl-1'}`}
    >
      <input
        type="checkbox"
        aria-label={`Select ${exercise.name}`}
        checked={selectedIds.has(exercise.id)}
        onMouseDown={keepFocus}
        onChange={() => toggleSelected(exercise.id)}
        className="shrink-0 cursor-pointer accent-accent"
      />
      {renamingId === exercise.id ? (
        <NameInput
          name={exercise.name}
          onDone={(name) => {
            if (name !== null) renameExercise(exercise.id, name)
            setRenamingId(null)
          }}
          className="w-full flex-1 py-1"
        />
      ) : (
        <>
          <button
            type="button"
            title={`${exercise.name}: click to open, double-click to rename`}
            aria-current={exercise.id === openId}
            // Not keepFocus, whose mousedown preventDefault would stop the row being dragged: a mouse
            // click lets the focus go afterwards instead (a keyboard one, detail 0, keeps it).
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur()
              openExercise(exercise.id)
            }}
            onDoubleClick={() => setRenamingId(exercise.id)}
            className={listButtonClass(exercise.id === openId, fullScreen)}
          >
            {exercise.name}
          </button>
          <BestCleanBpm runs={exercise.cleanRuns} />
          {!kit && <PatternStripView exercise={exercise} {...ROW_STRIP} open={exercise.id === openId} />}
          <RenamePencil name={exercise.name} onClick={() => setRenamingId(exercise.id)} />
        </>
      )}
    </li>
  )

  return (
    <>
      <div
        role="tablist"
        aria-label="Collections"
        aria-orientation={fullScreen ? 'horizontal' : 'vertical'}
        className={fullScreen ? 'flex shrink-0 rounded-lg border border-edge bg-card p-0.5' : '-mt-1 flex flex-col'}
      >
        {collections.map(({ id, label, count = library.length }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${panelId}-${id}`}
            aria-controls={panelId}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(e) => {
              if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
              const n = collections.length
              const keys: Record<string, number> = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 }
              if (fullScreen) {
                keys.ArrowLeft = keys.ArrowUp
                keys.ArrowRight = keys.ArrowDown
              }
              const next = keys[e.key]
              if (next === undefined) return
              e.preventDefault()
              if (fullScreen) e.stopPropagation()
              chooseTab(collections[next].id)
              e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
            }}
            aria-selected={tab === id}
            onMouseDown={keepFocus}
            onClick={() => chooseTab(id)}
            className={fullScreen
              ? 'flex h-11 flex-auto cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-md text-mute hover:text-ink aria-selected:bg-select aria-selected:font-semibold aria-selected:text-ink'
              : `flex min-h-7 cursor-pointer items-center gap-2 rounded-md border-0 px-2 text-left text-ink ${tab === id ? 'bg-select font-semibold' : 'bg-transparent hover:bg-hover'}`}
          >
            <span className={fullScreen ? undefined : 'flex-1'}>{label}</span>
            {id !== tab && id === tabListing(openId) && (
              <span title="The open exercise is here" className="size-1.5 rounded-full bg-accent">
                <span className="sr-only">(open exercise here)</span>
              </span>
            )}
            <span className={`text-xs font-normal tabular-nums ${tab === id ? 'text-ink' : 'text-mute'}`}>{count}</span>
          </button>
        ))}
      </div>
      {/* Parts the collections from the showing one's tree. */}
      {!fullScreen && <span aria-hidden className="h-px shrink-0 bg-line" />}
      <div key={tab} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${tab}`} className={`flex flex-col gap-2 ${fullScreen ? 'shrink-0' : 'min-h-28 flex-1 overflow-y-auto'}`}>
        {tab === 'examples' && fullScreen && (
          <CardGrid label="Examples">
            {EXAMPLES.map((example) => (
              <ExerciseCard
                key={example.id}
                exercise={example}
                name={exampleTitle(example)}
                runs={builtInCleanRuns[example.id]}
                open={example.id === openId}
                onOpen={() => openExercise(example.id)}
              />
            ))}
          </CardGrid>
        )}
        {tab === 'examples' && !fullScreen && (
          <ul aria-label="Examples" className="m-0 flex list-none flex-col p-0">
            {EXAMPLES.map((example) => (
              <li key={example.id} className="flex items-center gap-1 pr-2">
                <button
                  type="button"
                  title={`${exampleTitle(example)}: click to open`}
                  aria-current={example.id === openId}
                  onMouseDown={keepFocus}
                  onClick={() => openExercise(example.id)}
                  className={listButtonClass(example.id === openId, fullScreen)}
                >
                  {exampleTitle(example)}
                </button>
                <BestCleanBpm runs={builtInCleanRuns[example.id]} />
              </li>
            ))}
          </ul>
        )}
        {tab === 'rudiments' && (
          <div aria-label="Rudiments" className="flex flex-col">
            {RUDIMENTS_BY_FAMILY.map(({ family, rudiments }) => {
              const open = openFamilies.includes(family)
              return (
                <section key={family} aria-label={family} className="flex flex-col">
                  <button
                    type="button"
                    aria-expanded={open}
                    onMouseDown={keepFocus}
                    onClick={() => {
                      const families = open ? openFamilies.filter((f) => f !== family) : [...openFamilies, family]
                      if (fullScreen) setPhoneFamilies(families)
                      else setDeviceSettings({ openRudimentFamilies: families })
                    }}
                    className={`flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent pr-2 pl-1 text-left font-semibold hover:bg-hover ${rowHeight(fullScreen)}`}
                  >
                    <span className="flex w-5 shrink-0 justify-center text-mute">
                      <FoldChevron open={open} />
                    </span>
                    <span className="flex-1">{family}</span>
                    <span className="text-xs font-normal text-mute tabular-nums">{rudiments.length}</span>
                  </button>
                  {open && fullScreen && (
                    <CardGrid label={family}>
                      {rudiments.map(({ number, name, id }) => (
                        <ExerciseCard
                          key={number}
                          exercise={RUDIMENT_EXERCISES.get(id)!}
                          name={name}
                          meta={`PAS ${number}`}
                          runs={builtInCleanRuns[id]}
                          open={id === openId}
                          onOpen={() => openExercise(id)}
                        />
                      ))}
                    </CardGrid>
                  )}
                  {open && !fullScreen && (
                    <ul className="m-0 flex list-none flex-col p-0 pl-4">
                      {/* A rudiment's name wraps under itself, not under its number, rather than being cut short. */}
                      {rudiments.map(({ number, name, id }) => (
                        <li key={number} className="flex items-baseline gap-1 pr-2">
                          <button
                            type="button"
                            title="Click to open"
                            aria-current={id === openId}
                            onMouseDown={keepFocus}
                            onClick={() => openExercise(id)}
                            className={`flex min-w-0 flex-1 items-baseline gap-2 ${rowClass(id === openId, fullScreen, { plain: true })}`}
                          >
                            <span className="w-4 shrink-0 text-right text-xs font-normal text-mute tabular-nums">{number}</span>
                            {/* The best clean BPM follows the name, wrapping with it, rather than taking a column. */}
                            <span className="min-w-0 flex-1">
                              {name} <BestCleanBpm runs={builtInCleanRuns[id]} />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        )}
        {tab === 'rhythms' && fullScreen && (
          <CardGrid label="Rhythms">
            {RHYTHMS.map((rhythm) => (
              <ExerciseCard key={rhythm.id} exercise={rhythm} runs={builtInCleanRuns[rhythm.id]} open={rhythm.id === openId} onOpen={() => openExercise(rhythm.id)} />
            ))}
          </CardGrid>
        )}
        {tab === 'rhythms' && !fullScreen && (
          <ul aria-label="Rhythms" className="m-0 flex list-none flex-col p-0">
            {RHYTHMS.map((rhythm) => (
              <li key={rhythm.id} className="flex items-center gap-1 pr-1">
                <button
                  type="button"
                  title={`${rhythm.name}: click to open`}
                  aria-current={rhythm.id === openId}
                  onMouseDown={keepFocus}
                  onClick={() => openExercise(rhythm.id)}
                  className={listButtonClass(rhythm.id === openId, fullScreen)}
                >
                  {rhythm.name}
                </button>
                <BestCleanBpm runs={builtInCleanRuns[rhythm.id]} />
                <PatternStripView exercise={rhythm} {...RHYTHM_STRIP} open={rhythm.id === openId} />
              </li>
            ))}
          </ul>
        )}
        {tab === 'library' && (
          <>
            <div role="group" aria-label="Library actions" className="flex gap-1.5">
              {fullScreen && (
                <LibraryFilters
                  folders={folders}
                  timeSignatures={INSTRUMENT_TIME_SIGNATURES[instrument]}
                  filters={cardFilters}
                  onChange={setFilters}
                  onRename={setRenamingId}
                  onDelete={setFolderToDelete}
                />
              )}
              <Menu
                label="New"
                large={fullScreen}
                icon={<><PlusIcon />{fullScreen && 'New'}</>}
                align={fullScreen ? 'right' : 'left'}
                buttonClassName={fullScreen ? `${buttonClass({ size: 'lg' })} gap-1! px-2.5!` : toolClass(false)}
                items={[
                  ...(kit
                    ? [
                        { label: 'New', onSelect: () => startExercise(createExercise) },
                        { label: 'New from pattern…', onSelect: () => setNewFromPatternOpen(true) },
                      ]
                    : DARBUKA_TIME_SIGNATURES.map((time) => ({ label: `New in ${time}`, onSelect: () => createDarbukaExercise(time) }))),
                  {
                    label: 'New folder',
                    onSelect: () => {
                      // The desktop's filter would hide the new, empty folder.
                      if (!fullScreen) setFilters(ALL_CARDS)
                      setRenamingId(createFolder())
                    },
                  },
                ]}
              />
              {!fullScreen && (
                <>
                  <Button
                    size="md"
                    icon
                    aria-label="Duplicate"
                    title={builtInOpen ? 'Copy the open exercise to the Library' : 'Duplicate the open exercise'}
                    onClick={duplicateOpenExercise}
                  >
                    <DuplicateIcon />
                  </Button>
                  <Button
                    size="md"
                    icon
                    aria-label="Delete"
                    title={builtInOpen ? 'A built-in exercise can’t be deleted' : 'Delete the open exercise'}
                    disabled={builtInOpen}
                    onClick={deleteOpen}
                  >
                    <TrashIcon />
                  </Button>
                  <span className="flex-1" />
                </>
              )}
              <Menu label="More library actions" large={fullScreen} icon={<MoreIcon />} buttonClassName={toolClass(fullScreen)} items={more} />
            </div>
            {imported !== null && (
              <p role="status" className="m-0 flex items-center gap-1.5 text-xs text-mute">
                <span className="flex-1">{importedMessage(imported, instrument)}</span>
                <Button variant="ghost" size={fullScreen ? 'lg' : 'sm'} icon aria-label="Dismiss" onClick={onDismissImported}>
                  <CloseIcon />
                </Button>
              </p>
            )}
            {!fullScreen && (
              <input
                type="search"
                aria-label="Filter exercises"
                placeholder="Filter…"
                value={filter}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                className="rounded-md border border-edge bg-card px-2 py-1 outline-none focus:border-accent"
              />
            )}
            {fullScreen && selected.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="flex-1 text-mute">{selected.length} selected</span>
                <Button size="lg" onClick={() => setSelectedIds(new Set())}>Clear</Button>
                <select
                  aria-label="Move the selected exercises to a folder"
                  value=""
                  onChange={(e) => moveSelected(e.target.value === 'none' ? null : e.target.value)}
                  className="h-11 w-29 rounded-md border border-edge bg-card px-2 text-base"
                >
                  <option value="" disabled>Move to…</option>
                  <option value="none">No folder</option>
                  {foldersByName(folders).map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                </select>
              </div>
            )}
            {!fullScreen && selected.length > 0 && (
              <div className="flex flex-col gap-1.5 text-xs whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="flex-1 text-mute">{selected.length} selected</span>
                  <Button onClick={() => setSelectedIds(new Set())}>Clear</Button>
                </div>
                <div ref={moveMenu} className="contents">
                  <Menu
                    label="Move the selected exercises to a folder"
                    align="left"
                    icon={<SelectButtonFace text="Move to…" />}
                    buttonClassName={selectButtonClass()}
                    items={[
                      { label: 'No folder', onSelect: () => moveSelected(null) },
                      ...foldersByName(folders).map((folder) => ({ label: folder.name, onSelect: () => moveSelected(folder.id) })),
                    ]}
                  />
                </div>
                <div className="flex gap-1.5">
                  <Button title="Download the selected exercises as one file" onClick={() => downloadExport(selected, folders)} className="flex-1">
                    Export
                  </Button>
                  <Button onClick={() => setToDelete(selected)} className="flex-1 text-danger! enabled:hover:border-danger!">
                    Delete
                  </Button>
                </div>
              </div>
            )}
            {renamingFolder && (
              <div className="flex items-center gap-2">
                <FolderNameInput
                  name={renamingFolder.name}
                  sharedWith={sharedWith(renamingFolder.id)}
                  onDone={(name) => {
                    if (name !== null) renameFolder(renamingFolder.id, name)
                    setRenamingId(null)
                  }}
                  large
                />
                <Button
                  size="lg"
                  onClick={() => {
                    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
                  }}
                >
                  Done
                </Button>
              </div>
            )}
            {fullScreen && library.length > 0 && (
              <CardGrid label="Library">
                {cards.map((exercise) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    runs={exercise.cleanRuns}
                    open={exercise.id === openId}
                    onOpen={() => openExercise(exercise.id)}
                    selected={selectedIds.has(exercise.id)}
                    onToggleSelected={() => toggleSelected(exercise.id)}
                  />
                ))}
              </CardGrid>
            )}
            {fullScreen && library.length > 0 && cards.length === 0 && <p className="m-0 px-1 text-mute">No exercises match.</p>}
            <ul aria-label="Library" hidden={fullScreen && library.length > 0} className={`m-0 flex min-h-20 list-none flex-col p-0 ${fullScreen ? '' : 'overflow-y-auto'}`}>
              {view.folders.map(({ folder, count, expanded, exercises }) => (
                <li key={folder.id} {...dropProps(folder.id)} className={`flex flex-col ${dropTargetClass(dropTarget === folder.id)}`}>
                  <div className="group flex min-h-7 items-center gap-0.5 rounded-md pl-1 hover:bg-hover">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={`${expanded ? 'Collapse' : 'Expand'} ${folder.name}`}
                      // The filter keeps folders with a match open.
                      disabled={filter !== ''}
                      onMouseDown={keepFocus}
                      onClick={() => setFolderCollapsed(folder.id, expanded)}
                      className="flex w-5 shrink-0 cursor-pointer items-center justify-center self-stretch border-0 bg-transparent p-0 text-mute hover:text-ink disabled:cursor-default disabled:hover:text-mute"
                    >
                      <FoldChevron open={expanded} />
                    </button>
                    {renamingId === folder.id ? (
                      <FolderNameInput
                        name={folder.name}
                        sharedWith={sharedWith(folder.id)}
                        onDone={(name) => {
                          if (name !== null) renameFolder(folder.id, name)
                          setRenamingId(null)
                        }}
                      />
                    ) : (
                      <>
                        <span
                          title="Double-click to rename"
                          onDoubleClick={() => setRenamingId(folder.id)}
                          className="min-w-0 flex-1 cursor-default truncate py-1 font-semibold select-none"
                        >
                          {folder.name}
                        </span>
                        <RenamePencil name={folder.name} onClick={() => setRenamingId(folder.id)} />
                      </>
                    )}
                    <span title={exerciseCount(count)} className="shrink-0 px-1 text-xs text-mute tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete folder ${folder.name}`}
                      title="Delete the folder; its exercises are kept"
                      onMouseDown={keepFocus}
                      onClick={() => setFolderToDelete(folder)}
                      className="flex shrink-0 cursor-pointer border-0 bg-transparent px-1 text-mute opacity-0 group-hover:opacity-100 hover:text-danger focus:opacity-100"
                    >
                      <CloseIcon />
                    </button>
                  </div>
                  {exercises.length > 0 && <ul className="m-0 flex list-none flex-col p-0">{exercises.map((e) => exerciseRow(e, true))}</ul>}
                </li>
              ))}
              {!fullScreen && folders.length > 0 && library.length > 0 ? (
                // Shown even with no exercise listed in it, to drag one out of its folder.
                <li {...dropProps(null)} className={`flex flex-col ${dropTargetClass(dropTarget === null)}`}>
                  <span title="Drag an exercise here to take it out of its folder" className="py-1 pl-6 text-xs text-mute select-none">
                    No folder
                  </span>
                  <ul className="m-0 flex list-none flex-col p-0">{view.loose.map((e) => exerciseRow(e, false))}</ul>
                </li>
              ) : (
                view.loose.map((e) => exerciseRow(e, false))
              )}
              {(library.length === 0 || (view.folders.length === 0 && view.loose.length === 0)) &&
                (library.length === 0 ? (
                  // An empty Library says so, and offers the two ways to fill it.
                  <li className="flex flex-col gap-2 px-2 py-1">
                    <span className="text-mute">No exercises in your Library yet.</span>
                    {!kit && <span className="text-mute">Copy a rhythm to make one of your own, or start from an empty bar.</span>}
                    <div className="flex flex-col gap-1.5">
                      {kit ? (
                        <Button size={toolSize(fullScreen)} onClick={() => startExercise(createExercise)}>
                          New exercise
                        </Button>
                      ) : (
                        DARBUKA_TIME_SIGNATURES.map((time) => (
                          <Button key={time} size={toolSize(fullScreen)} onClick={() => createDarbukaExercise(time)}>
                            New exercise in {time}
                          </Button>
                        ))
                      )}
                      <Button size={toolSize(fullScreen)} onClick={onImport}>
                        Import a file
                      </Button>
                    </div>
                  </li>
                ) : (
                  <li className="px-2 py-1 text-mute">No exercises match.</li>
                ))}
            </ul>
          </>
        )}
      </div>
      {folderToDelete && (
        <ConfirmDialog
          title={`Delete the folder “${folderToDelete.name}”?`}
          confirmLabel="Delete folder"
          onConfirm={() => {
            deleteFolder(folderToDelete.id)
            setFolderToDelete(null)
          }}
          onCancel={() => setFolderToDelete(null)}
        >
          {deleteFolderMessage(countByInstrument(inFolder(folderToDelete.id)))}
        </ConfirmDialog>
      )}
      {newFromPatternOpen && (
        <PatternDialog
          title="New from pattern"
          submitLabel="Create"
          askBars
          onCancel={() => setNewFromPatternOpen(false)}
          onSubmit={({ text, grid, bars }) => {
            setNewFromPatternOpen(false)
            startExercise(() => createFromPattern({ pattern: text, grid, bars }))
          }}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title={toDelete.length === 1 ? `Delete “${toDelete[0].name}”?` : `Delete ${exerciseCount(toDelete.length)}?`}
          confirmLabel={`Delete ${exerciseCount(toDelete.length)}`}
          onConfirm={() => {
            const ids = toDelete.map((e) => e.id)
            deleteExercises(ids)
            setSelectedIds((selected) => new Set([...selected].filter((id) => !ids.includes(id))))
            setToDelete(null)
          }}
          onCancel={() => setToDelete(null)}
        >
          This can't be undone.
        </ConfirmDialog>
      )}
    </>
  )
}

/**
 * A folder's name, being edited in place. When it also holds the other instrument's exercises
 * (`sharedWith`), which aren't listed here, a note says it's renamed there too. The note floats under
 * the box, so nothing moves.
 */
function FolderNameInput({ name, sharedWith, onDone, large = false }: {
  name: string
  sharedWith: ExerciseInstrument | undefined
  onDone: (name: string | null) => void
  large?: boolean
}) {
  const noteId = useId()
  return (
    <span className="relative flex min-w-0 flex-1">
      <NameInput name={name} label="Folder name" describedBy={sharedWith && noteId} onDone={onDone} className={`w-full flex-1 font-semibold ${large ? 'h-11 text-base' : 'py-1'}`} />
      {sharedWith && (
        <span id={noteId} className="absolute top-full left-0 z-10 mt-1 rounded-md border border-line bg-card px-2 py-1 text-xs whitespace-nowrap text-ink shadow-popover">
          Renames it for {INSTRUMENT_NAME[sharedWith]} too
        </span>
      )}
    </span>
  )
}

/**
 * A row's pencil, shown on hover or focus, that starts the same rename as a double-click. Its
 * keepFocus means a drag can't start from it, which a rename button can do without.
 */
function RenamePencil({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Rename ${name}`}
      title="Rename"
      onMouseDown={keepFocus}
      onClick={onClick}
      className="flex shrink-0 cursor-pointer border-0 bg-transparent p-0.5 text-mute opacity-0 group-hover:opacity-100 hover:text-ink focus:opacity-100"
    >
      <PencilIcon />
    </button>
  )
}
