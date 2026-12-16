import type { ReactNode } from 'react'
import { Menu } from '@/components/Menu'
import { SelectButtonFace, selectButtonClass } from '@/components/SelectMenu'
import type { CardFilters, CleanRun, Exercise, Folder, TimeSignature } from '@/core'
import { bestCleanBpm, foldersByName } from '@/core'
import { PatternStripView } from './PatternStripView'

/** A card's pattern strip, in px (ticket 16). */
const STRIP_WIDTH = 140
const STRIP_HEIGHT = 26

/** The phone's cards, two to a row. */
export function CardGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="m-0 grid list-none grid-cols-2 gap-2 p-0">
      {children}
    </ul>
  )
}

/**
 * An exercise on the phone's library (ticket 16): its pattern strip, its name (`name`, when it
 * isn't the exercise's own), and its time signature and best clean tempo, after `meta` when given.
 * Tapping it opens it; the open one is in the selection blue. Given `onToggleSelected`, a box in its
 * corner ticks it, for the Library's Move to…, Export and Delete.
 */
export function ExerciseCard({
  exercise,
  name = exercise.name,
  meta,
  runs,
  open,
  onOpen,
  selected = false,
  onToggleSelected,
}: {
  exercise: Exercise
  name?: string
  meta?: string
  runs: readonly CleanRun[] | undefined
  open: boolean
  onOpen: () => void
  selected?: boolean
  onToggleSelected?: () => void
}) {
  const best = bestCleanBpm(runs)
  return (
    <li className="relative min-w-0">
      <button
        type="button"
        aria-current={open}
        onClick={onOpen}
        className={`flex h-full w-full cursor-pointer touch-manipulation flex-col gap-1.5 rounded-xl border p-2.5 text-left [&>svg]:order-first ${
          open ? 'border-selection bg-select' : 'border-line bg-card active:bg-hover'
        }`}
      >
        <span className="line-clamp-2 text-[15px]/snug font-semibold text-ink">{name}</span>
        <span className={`mt-auto text-xs text-mute tabular-nums ${onToggleSelected ? 'pr-7' : ''}`}>
          {[meta, exercise.timeSignature, best === undefined ? undefined : `best ${best}`].filter(Boolean).join(' · ')}
        </span>
        {/* Drawn on top, but after the name, so a screen reader says the name before a darbuka's strokes. */}
        <PatternStripView exercise={exercise} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={open} />
      </button>
      {onToggleSelected && (
        <input
          type="checkbox"
          aria-label={`Select ${exercise.name}`}
          checked={selected}
          onChange={onToggleSelected}
          className="absolute right-2.5 bottom-2 size-5 cursor-pointer accent-accent"
        />
      )}
    </li>
  )
}

/** The filters' looks, other than the name's: a chip, lit when it narrows the list. */
const chip = (on: boolean) => `${selectButtonClass()} h-9! shrink-0 ${on ? 'border-selection! text-ink!' : ''}`

/**
 * The phone library's filters along the top (ticket 16): Book (a folder, or none), Recent (most
 * recently opened first) and Time sig, with the `timeSignatures` the open instrument has.
 */
export function CardFilterRow({
  folders,
  timeSignatures,
  filters,
  onChange,
}: {
  folders: readonly Folder[]
  timeSignatures: readonly TimeSignature[]
  filters: Omit<CardFilters, 'name'>
  onChange: (filters: Omit<CardFilters, 'name'>) => void
}) {
  const set = (change: Partial<Omit<CardFilters, 'name'>>) => onChange({ ...filters, ...change })
  const bookName = filters.book === 'all' ? 'Book' : filters.book === 'none' ? 'No book' : (folders.find((f) => f.id === filters.book)?.name ?? 'Book')
  return (
    <div role="group" aria-label="Filters" className="flex gap-1.5 overflow-x-auto">
      <Menu
        label="Book"
        large
        align="left"
        icon={<SelectButtonFace text={bookName} />}
        buttonClassName={chip(filters.book !== 'all')}
        items={[
          { label: 'All books', checked: filters.book === 'all', onSelect: () => set({ book: 'all' }) },
          ...foldersByName(folders).map((folder) => ({ label: folder.name, checked: filters.book === folder.id, onSelect: () => set({ book: folder.id }) })),
          { label: 'No book', checked: filters.book === 'none', onSelect: () => set({ book: 'none' }) },
        ]}
      />
      <button type="button" aria-pressed={filters.recent} onClick={() => set({ recent: !filters.recent })} className={chip(filters.recent)}>
        Recent
      </button>
      <Menu
        label="Time signature"
        large
        align="left"
        icon={<SelectButtonFace text={filters.timeSignature === 'all' ? 'Time sig' : filters.timeSignature} />}
        buttonClassName={chip(filters.timeSignature !== 'all')}
        items={[
          { label: 'Any time signature', checked: filters.timeSignature === 'all', onSelect: () => set({ timeSignature: 'all' }) },
          ...timeSignatures.map((ts) => ({ label: ts, checked: filters.timeSignature === ts, onSelect: () => set({ timeSignature: ts }) })),
        ]}
      />
    </div>
  )
}
