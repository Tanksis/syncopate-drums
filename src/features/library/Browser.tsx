import { useId, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button, buttonClass } from '@/components/Button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ChevronIcon, CloseIcon, DuplicateIcon, HelpIcon, MoreIcon, PencilIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { Menu } from '@/components/Menu'
import { NameInput } from '@/components/NameInput'
import { PatternDialog } from '@/components/PatternDialog'
import { SelectButtonFace, selectButtonClass } from '@/components/SelectMenu'
import { SidebarHeading } from '@/components/Sidebar'
import { BestCleanBpm } from '@/features/playback/CleanRuns'
import { keepFocus } from '@/components/keepFocus'
import type { CardFilters, Exercise, Folder, LibraryTab } from '@/core'
import { RUDIMENT_FAMILIES, exampleExercises, exampleTitle, foldersByName, filterCards, isBuiltIn, libraryView, rudimentExercises, rudimentList, tabListing } from '@/core'
import { downloadExport } from './download'
import { exerciseCount } from './exerciseCount'
import { ImportFile } from './ImportFile'
import { CardFilterRow, CardGrid, ExerciseCard } from './LibraryCards'
import { PatternStripView } from './PatternStripView'
import { useExerciseDrop } from './useExerciseDrop'

/** The built-in examples, the same every time; never stored (ADR 0008). */
const EXAMPLES = exampleExercises()

/** The rudiments' exercises by id, for their pattern strips. */
const RUDIMENT_EXERCISES = new Map(rudimentExercises().map((exercise) => [exercise.id, exercise]))

/** A row's pattern strip, at the right of the desktop's rows (ticket 16), in px. */
const STRIP_WIDTH = 84
const STRIP_HEIGHT = 16

/** The 40 rudiments by family; never stored (ADR 0018). */
const RUDIMENT_LIST = rudimentList()
const RUDIMENTS_BY_FAMILY = RUDIMENT_FAMILIES.map((family) => ({ family, rudiments: RUDIMENT_LIST.filter((r) => r.family === family) }))

/** The collections, the drummer's own first and the examples last. */
const COLLECTIONS: { id: LibraryTab; label: string }[] = [
  { id: 'library', label: 'Library' },
  { id: 'rudiments', label: 'Rudiments' },
  { id: 'examples', label: 'Examples' },
]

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
 * The browser, the left sidebar (ADR 0020). At its top (once darbuka mode exists) the instrument
 * switch; then the collections, Library, Rudiments and Examples, each a row with its count, the
 * one showing in a lighter fill and the open exercise's marked with a dot while another shows; and
 * under them the showing collection's tree.
 * Library: a toolbar (a + menu of New, New from pattern… and New folder; Duplicate and Delete; a ⋯
 * menu of Import… and Export all), the filter, and the tree: the folders (chevron to fold,
 * double-click to rename, × to delete), each with its exercises indented, then the exercises in no
 * folder (click to open, double-click to rename, tick to select, drag onto a folder or "No folder"
 * to move it there). The selection stays through filtering and can be exported, deleted or moved
 * to a folder together. An empty Library says so, with New exercise and Import a file.
 * Rudiments: the 40 PAS rudiments in their families, folders that fold (remembered on the device)
 * and count their rudiments; each opens, its name wrapping rather than cut short.
 * Examples: the built-in examples, to open. (The read-only notice over the notation has Copy to
 * Library for an open built-in.)
 * Given `onHelp` (the phone's, which has no header button for it), Help at its foot opens the Help page.
 */
export function Browser({ onCollapse, fullScreen = false, onHelp }: { onCollapse: () => void; fullScreen?: boolean; onHelp?: () => void }) {
  const library = useAppStore((s) => s.library)
  const openId = useAppStore((s) => s.editor.exercise.id)
  const tab = useAppStore((s) => s.device.libraryTab)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const openFamilies = useAppStore((s) => s.device.openRudimentFamilies)
  const builtInCleanRuns = useAppStore((s) => s.builtInCleanRuns)
  const builtInOpen = isBuiltIn(openId)
  const openInStore = useAppStore((s) => s.openExercise)
  // An exercise opened from the Metronome screen shows on Practice, where it can be seen.
  // On the phone it leaves the Library or Rudiments tab for Practice too.
  const openExercise = (id: string) => {
    openInStore(id)
    setDeviceSettings({ screen: 'practice' })
    useAppStore.getState().setBrowsing(false)
  }
  const createExercise = useAppStore((s) => s.createExercise)
  const createFromPattern = useAppStore((s) => s.createFromPattern)
  const duplicateOpenExercise = useAppStore((s) => s.duplicateOpenExercise)
  const renameExercise = useAppStore((s) => s.renameExercise)
  const deleteExercises = useAppStore((s) => s.deleteExercises)
  const folders = useAppStore((s) => s.folders)
  const collapsedIds = useAppStore((s) => s.device.collapsedFolderIds)
  const createFolder = useAppStore((s) => s.createFolder)
  const renameFolder = useAppStore((s) => s.renameFolder)
  const deleteFolder = useAppStore((s) => s.deleteFolder)
  const setFolderCollapsed = useAppStore((s) => s.setFolderCollapsed)
  const moveToFolder = useAppStore((s) => s.moveToFolder)
  const [filter, setFilter] = useState('')
  /** The exercise or folder whose name is being edited in place. */
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  /** The exercises waiting on the delete confirm, if it's showing. */
  const [toDelete, setToDelete] = useState<Exercise[] | null>(null)
  /** Whether New from pattern's dialog is showing. */
  const [newFromPatternOpen, setNewFromPatternOpen] = useState(false)
  /** The folder waiting on the delete confirm, if it's showing. */
  const [folderToDelete, setFolderToDelete] = useState<{ folder: Folder; count: number } | null>(null)
  /** How many exercises the last import stored, shown until the next library action. */
  const [imported, setImported] = useState<number | null>(null)
  const view = libraryView({ library, folders, filter, collapsedIds })
  /** The phone's card filters besides the name (ticket 16), and the cards they leave. */
  const [chosenFilters, setCardFilters] = useState<Omit<CardFilters, 'name'>>({ book: 'all', timeSignature: 'all', recent: false })
  // A book deleted since it was chosen falls back to all of them.
  const bookGone = !['all', 'none'].includes(chosenFilters.book) && !folders.some((f) => f.id === chosenFilters.book)
  const cardFilters = bookGone ? { ...chosenFilters, book: 'all' } : chosenFilters
  const cards = fullScreen ? filterCards(library, { ...cardFilters, name: filter }) : []
  // A book chosen on the phone can be renamed or deleted there, as a folder's row can on the desktop.
  const bookShown = fullScreen ? folders.find((f) => f.id === cardFilters.book) : undefined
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
  const counts: Record<LibraryTab, number> = { library: library.length, rudiments: RUDIMENT_LIST.length, examples: EXAMPLES.length }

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

  const exerciseRow = (exercise: Exercise, inFolder: boolean) => (
    <li
      key={exercise.id}
      // Not while renaming, so the name's text can be selected with the mouse.
      draggable={renamingId !== exercise.id}
      {...dragProps(exercise.id)}
      className={`group flex items-center gap-1 ${inFolder ? 'pl-6' : 'pl-1'}`}
    >
      <input
        type="checkbox"
        aria-label={`Select ${exercise.name}`}
        checked={selectedIds.has(exercise.id)}
        onMouseDown={keepFocus}
        onChange={() => toggleSelected(exercise.id)}
        className={`shrink-0 cursor-pointer accent-accent ${fullScreen ? 'size-5' : ''}`}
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
          <RenamePencil name={exercise.name} onClick={() => setRenamingId(exercise.id)} />
          {!fullScreen && <PatternStripView exercise={exercise} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={exercise.id === openId} />}
        </>
      )}
    </li>
  )

  return (
    <aside
      aria-label="Browser"
      className={`flex min-h-0 flex-col gap-2 overflow-y-auto bg-panel px-2.5 py-3 ${fullScreen ? 'w-full' : 'w-[240px] border-r border-line'}`}
    >
      {/* The instrument switch (Drum kit | Darbuka) goes here, over the collections, once darbuka mode exists. */}
      <SidebarHeading name={fullScreen ? 'Exercises' : 'Collections'} sidebarName="Browser" side="left" fullScreen={fullScreen} onCollapse={onCollapse} />
      <div role="tablist" aria-label="Collections" aria-orientation="vertical" className={`flex flex-col ${fullScreen ? 'mt-1' : '-mt-1'}`}>
        {COLLECTIONS.map(({ id, label }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${panelId}-${id}`}
            aria-controls={panelId}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(e) => {
              if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
              const n = COLLECTIONS.length
              const keys: Record<string, number> = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 }
              const next = keys[e.key]
              if (next === undefined) return
              e.preventDefault()
              setDeviceSettings({ libraryTab: COLLECTIONS[next].id })
              e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
            }}
            aria-selected={tab === id}
            onMouseDown={keepFocus}
            onClick={() => setDeviceSettings({ libraryTab: id })}
            className={`flex cursor-pointer items-center gap-2 rounded-md border-0 px-2 text-left text-ink ${rowHeight(fullScreen)} ${
              tab === id ? 'bg-select font-semibold' : 'bg-transparent hover:bg-hover'
            }`}
          >
            <span className="flex-1">{label}</span>
            {id !== tab && id === tabListing(openId) && (
              <span title="The open exercise is here" className="size-1.5 rounded-full bg-accent">
                <span className="sr-only">(open exercise here)</span>
              </span>
            )}
            <span className={`text-xs font-normal tabular-nums ${tab === id ? 'text-ink' : 'text-mute'}`}>{counts[id]}</span>
          </button>
        ))}
      </div>
      {/* Parts the collections from the showing one's tree. */}
      <span aria-hidden className="h-px shrink-0 bg-line" />
      <div key={tab} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${tab}`} className="flex min-h-28 flex-1 flex-col gap-2 overflow-y-auto">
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
                {!fullScreen && <PatternStripView exercise={example} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={example.id === openId} />}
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
                    onClick={() => setDeviceSettings({ openRudimentFamilies: open ? openFamilies.filter((f) => f !== family) : [...openFamilies, family] })}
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
                          {!fullScreen && RUDIMENT_EXERCISES.has(id) && (
                            <span className="self-center">
                              <PatternStripView exercise={RUDIMENT_EXERCISES.get(id)!} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={id === openId} />
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        )}
        {tab === 'library' && (
          <ImportFile onImported={setImported}>
            {(pick) => (
              <>
                <div role="group" aria-label="Library actions" className="flex gap-1.5">
                  <Menu
                    label="New"
                    large={fullScreen}
                    icon={<PlusIcon />}
                    align="left"
                    buttonClassName={toolClass(fullScreen)}
                    items={[
                      { label: 'New', onSelect: createExercise },
                      { label: 'New from pattern…', onSelect: () => setNewFromPatternOpen(true) },
                      {
                        label: 'New folder',
                        onSelect: () => {
                          // The filter would hide the new, empty folder.
                          setFilter('')
                          setRenamingId(createFolder())
                        },
                      },
                    ]}
                  />
                  <Button
                    size={toolSize(fullScreen)}
                    icon
                    aria-label="Duplicate"
                    title={builtInOpen ? 'Copy the open exercise to the Library' : 'Duplicate the open exercise'}
                    onClick={duplicateOpenExercise}
                  >
                    <DuplicateIcon />
                  </Button>
                  <Button
                    size={toolSize(fullScreen)}
                    icon
                    aria-label="Delete"
                    title={builtInOpen ? 'A built-in exercise can’t be deleted' : 'Delete the open exercise'}
                    disabled={builtInOpen}
                    onClick={() => setToDelete(library.filter((e) => e.id === openId))}
                  >
                    <TrashIcon />
                  </Button>
                  {/* Pushes ⋯ to the right edge. */}
                  <span className="flex-1" />
                  <Menu
                    label="More library actions"
                    large={fullScreen}
                    icon={<MoreIcon />}
                    buttonClassName={toolClass(fullScreen)}
                    items={[
                      { label: 'Import…', onSelect: pick },
                      { label: 'Export all', onSelect: () => downloadExport(library, folders) },
                    ]}
                  />
                </div>
                {imported !== null && (
                  <p role="status" className="m-0 flex items-center gap-1.5 text-xs text-mute">
                    <span className="flex-1">{imported === 0 ? 'Nothing new imported.' : `Imported ${exerciseCount(imported)}.`}</span>
                    <Button variant="ghost" icon aria-label="Dismiss" onClick={() => setImported(null)}>
                      <CloseIcon />
                    </Button>
                  </p>
                )}
                <input
                  type="search"
                  aria-label="Filter exercises"
                  placeholder="Filter…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  // 16 px on the phone, where iOS zooms into a smaller field it focuses.
                  className={`rounded-md border border-edge bg-card px-2 outline-none focus:border-accent ${fullScreen ? 'py-2 text-base' : 'py-1'}`}
                />
                {selected.length > 0 && (
                  <div className="flex flex-col gap-1.5 text-xs whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="flex-1 text-mute">{selected.length} selected</span>
                      <Button onClick={() => setSelectedIds(new Set())}>Clear</Button>
                    </div>
                    <div ref={moveMenu} className="contents">
                      <Menu
                        label="Move the selected exercises to a folder"
                        large={fullScreen}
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
                {fullScreen && library.length > 0 && <CardFilterRow folders={folders} filters={cardFilters} onChange={setCardFilters} />}
                {fullScreen && bookShown && (
                  <div className="flex items-center gap-1 pl-1">
                    {renamingId === bookShown.id ? (
                      <NameInput
                        name={bookShown.name}
                        label="Folder name"
                        onDone={(name) => {
                          if (name !== null) renameFolder(bookShown.id, name)
                          setRenamingId(null)
                        }}
                        className="w-full flex-1 py-1 font-semibold"
                      />
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate font-semibold">{bookShown.name}</span>
                        <Button size="lg" onClick={() => setRenamingId(bookShown.id)}>
                          Rename
                        </Button>
                      </>
                    )}
                    <Button
                      size="lg"
                      onClick={() => setFolderToDelete({ folder: bookShown, count: library.filter((e) => e.folderId === bookShown.id).length })}
                      className="text-danger!"
                    >
                      Delete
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
                <ul aria-label="Library" hidden={fullScreen && library.length > 0} className="m-0 flex min-h-20 list-none flex-col overflow-y-auto p-0">
                  {view.folders.map(({ folder, count, expanded, exercises }) => (
                    <li key={folder.id} {...dropProps(folder.id)} className={`flex flex-col ${dropTargetClass(dropTarget === folder.id)}`}>
                      <div className={`group flex items-center gap-0.5 rounded-md pl-1 hover:bg-hover ${rowHeight(fullScreen)}`}>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-label={`${expanded ? 'Collapse' : 'Expand'} ${folder.name}`}
                          // The filter keeps folders with a match open.
                          disabled={filter !== ''}
                          onMouseDown={keepFocus}
                          onClick={() => setFolderCollapsed(folder.id, expanded)}
                          className={`flex w-5 shrink-0 cursor-pointer items-center justify-center self-stretch border-0 bg-transparent p-0 text-mute hover:text-ink disabled:cursor-default disabled:hover:text-mute ${
                            fullScreen ? 'w-9' : ''
                          }`}
                        >
                          <FoldChevron open={expanded} />
                        </button>
                        {renamingId === folder.id ? (
                          <NameInput
                            name={folder.name}
                            label="Folder name"
                            onDone={(name) => {
                              if (name !== null) renameFolder(folder.id, name)
                              setRenamingId(null)
                            }}
                            className="w-full flex-1 py-1 font-semibold"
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
                          onClick={() => setFolderToDelete({ folder, count })}
                          className="flex shrink-0 cursor-pointer border-0 bg-transparent px-1 text-mute opacity-0 group-hover:opacity-100 hover:text-danger focus:opacity-100"
                        >
                          <CloseIcon />
                        </button>
                      </div>
                      {exercises.length > 0 && <ul className="m-0 flex list-none flex-col p-0">{exercises.map((e) => exerciseRow(e, true))}</ul>}
                    </li>
                  ))}
                  {folders.length > 0 && library.length > 0 ? (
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
                        <div className="flex flex-col gap-1.5">
                          <Button size={toolSize(fullScreen)} onClick={createExercise}>
                            New exercise
                          </Button>
                          <Button size={toolSize(fullScreen)} onClick={pick}>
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
          </ImportFile>
        )}
      </div>
      {onHelp && (
        <Button variant="ghost" size={toolSize(fullScreen)} onClick={onHelp} className="mt-auto gap-2 self-start">
          <HelpIcon />
          Help
        </Button>
      )}
      {folderToDelete && (
        <ConfirmDialog
          title={`Delete the folder “${folderToDelete.folder.name}”?`}
          confirmLabel="Delete folder"
          onConfirm={() => {
            deleteFolder(folderToDelete.folder.id)
            setFolderToDelete(null)
          }}
          onCancel={() => setFolderToDelete(null)}
        >
          {folderToDelete.count === 0
            ? 'It’s empty.'
            : `Its ${exerciseCount(folderToDelete.count)} ${folderToDelete.count === 1 ? 'is' : 'are'} kept, moved out of the folder.`}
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
            createFromPattern({ pattern: text, grid, bars })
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
    </aside>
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
