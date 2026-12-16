import type { ReactNode } from 'react'
import { Button, buttonClass } from '@/components/Button'
import { CheckIcon, ChevronIcon, SearchIcon } from '@/components/icons'
import { Popover } from '@/components/Popover'
import { ALL_CARDS, filtersOn } from '@/features/library/homeSession'
import type { CardFilters, CleanRun, Exercise, Folder, TimeSignature } from '@/core'
import { bestCleanBpm, foldersByName } from '@/core'
import { PatternStripView } from '@/features/library/PatternStripView'

/** A card's pattern strip, in px (ticket 16). */
const STRIP_WIDTH = 140
const STRIP_HEIGHT = 26

/** The phone's cards, two to a row, or sideways as many as fit. */
export function CardGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="m-0 grid list-none grid-cols-2 gap-2 p-0 min-[540px]:grid-cols-[repeat(auto-fill,minmax(10.25rem,1fr))]">
      {children}
    </ul>
  )
}

/**
 * An exercise on the phone's library (ticket 16): its pattern strip, its name (`name`, when it
 * isn't the exercise's own), and its time signature and best clean tempo, after `meta` when given.
 * Tapping it opens it; the open one is in the selection blue. Given `selected`, it is a box to tick
 * instead, drawn in its corner, and a tap anywhere on it ticks it.
 */
export function ExerciseCard({
  exercise,
  name = exercise.name,
  meta,
  runs,
  open = false,
  selected,
  onTap,
}: {
  exercise: Exercise
  name?: string
  meta?: string
  runs: readonly CleanRun[] | undefined
  open?: boolean
  selected?: boolean
  onTap: () => void
}) {
  const best = bestCleanBpm(runs)
  const ticking = selected !== undefined
  return (
    <li className="relative min-w-0">
      <button
        type="button"
        role={ticking ? 'checkbox' : undefined}
        aria-checked={selected}
        aria-current={ticking ? undefined : open}
        onClick={onTap}
        className={`flex h-full w-full cursor-pointer touch-manipulation flex-col gap-1.5 rounded-xl border p-2.5 text-left [&>svg]:order-first ${
          open ? 'border-selection bg-select' : 'border-line bg-card active:bg-hover'
        }`}
      >
        <span className="line-clamp-2 text-[15px]/snug font-semibold text-ink">{name}</span>
        <span className={`mt-auto text-xs text-mute tabular-nums ${ticking ? 'pr-7' : ''}`}>
          {[meta, exercise.timeSignature, best === undefined ? undefined : `best ${best}`].filter(Boolean).join(' · ')}
        </span>
        {/* Drawn on top, but after the name, so a screen reader says the name before a darbuka's strokes. */}
        <PatternStripView exercise={exercise} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={open} />
      </button>
      {ticking && (
        <span
          aria-hidden
          className={`pointer-events-none absolute right-2.5 bottom-2.5 grid size-5 place-items-center rounded border [&>svg]:size-3.5 ${
            selected ? 'border-accent bg-accent text-on-accent' : 'border-edge'
          }`}
        >
          {selected && <CheckIcon />}
        </span>
      )}
    </li>
  )
}

/** Name search and the other filters on the phone's Library row. */
export function LibraryFilters({
  folders,
  timeSignatures,
  filters,
  onChange,
  onRename,
  onDelete,
}: {
  folders: readonly Folder[]
  timeSignatures: readonly TimeSignature[]
  filters: CardFilters
  onChange: (filters: CardFilters) => void
  onRename: (id: string) => void
  onDelete: (folder: Folder) => void
}) {
  const active = filtersOn(filters)
  const book = folders.find((f) => f.id === filters.book)
  return (
    <>
      <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-edge bg-card px-2.5 text-mute focus-within:border-accent [&>svg]:shrink-0">
        <SearchIcon />
        <input
          type="search"
          aria-label="Search exercises"
          placeholder="Search"
          value={filters.name}
          onChange={(e) => onChange({ ...filters, name: e.target.value })}
          // iOS zooms in on smaller fields.
          className="min-w-0 flex-1 text-base text-ink outline-none"
        />
      </label>
      <Popover
        label={active ? 'Filter, active' : 'Filter'}
        panelLabel="Filter exercises"
        icon={<>Filter{active ? <CheckIcon /> : <ChevronIcon />}</>}
        buttonClassName={`${buttonClass({ size: 'lg' })} gap-1! px-2! font-normal! ${active ? 'border-selection! bg-accent-tint! [&>svg]:text-accent' : '[&>svg]:text-mute'}`}
      >
        {(close) => (
          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 font-semibold">
              Book
              <select
                className="h-11 min-w-0 rounded-md border border-edge bg-card px-2 text-base font-normal"
                value={filters.book}
                onChange={(e) => onChange({ ...filters, book: e.target.value })}
              >
                <option value="all">All books</option>
                {foldersByName(folders).map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                <option value="none">No book</option>
              </select>
            </label>
            {book && (
              <div className="flex gap-2">
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    close()
                    onRename(book.id)
                  }}
                >
                  Rename folder
                </Button>
                <Button
                  size="lg"
                  className="flex-1 text-danger!"
                  onClick={() => {
                    close()
                    onDelete(book)
                  }}
                >
                  Delete folder
                </Button>
              </div>
            )}
            <label className="flex flex-col gap-1 font-semibold">
              Time signature
              <select
                className="h-11 rounded-md border border-edge bg-card px-2 text-base font-normal"
                value={filters.timeSignature}
                onChange={(e) => onChange({ ...filters, timeSignature: e.target.value as CardFilters['timeSignature'] })}
              >
                <option value="all">Any time signature</option>
                {timeSignatures.map((time) => <option key={time}>{time}</option>)}
              </select>
            </label>
            <label className="flex h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={filters.recent}
                onChange={(e) => onChange({ ...filters, recent: e.target.checked })}
                className="size-5 accent-accent"
              />
              Recent first
            </label>
            <div className="flex justify-between gap-2">
              <Button size="lg" disabled={!active} onClick={() => onChange({ ...ALL_CARDS, name: filters.name })}>Clear filters</Button>
              <Button size="lg" variant="primary" onClick={close}>Close</Button>
            </div>
          </div>
        )}
      </Popover>
    </>
  )
}
