import type { ReactNode } from 'react'
import { Button, buttonClass } from '@/components/Button'
import { CheckIcon, ChevronIcon, SearchIcon } from '@/components/icons'
import { Popover } from '@/components/Popover'
import { ALL_CARDS, filtersOn } from '@/features/library/homeSession'
import type { CardFilters, CleanRun, Exercise, Folder, TimeSignature } from '@/core'
import { foldersByName } from '@/core'
import { PatternStripView } from '@/features/library/PatternStripView'
import { BestCleanBpm } from '@/features/playback/CleanRuns'

/** A row's pattern strip, in px. */
const STRIP_WIDTH = 74
const STRIP_HEIGHT = 16

/** The phone's exercises, one to a row, or two with it held sideways. */
export function ExerciseList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="m-0 grid list-none grid-cols-1 p-0 min-[540px]:grid-cols-2 min-[540px]:gap-x-3">
      {children}
    </ul>
  )
}

/**
 * An exercise on the phone's library: its name (`name`, when it isn't the exercise's own), then at the
 * right its best clean tempo, pattern strip and time signature, in columns down the list. A rudiment's
 * PAS `number` stands before its name. Tapping it opens it; the open one is tinted in the selection
 * blue. Given `selected`, it has a box to tick instead, and a tap anywhere on it ticks it.
 */
export function ExerciseRow({
  exercise,
  name = exercise.name,
  number,
  runs,
  open = false,
  selected,
  onTap,
}: {
  exercise: Exercise
  name?: string
  number?: number
  runs: readonly CleanRun[] | undefined
  open?: boolean
  selected?: boolean
  onTap: () => void
}) {
  const ticking = selected !== undefined
  return (
    <li className="min-w-0">
      <button
        type="button"
        role={ticking ? 'checkbox' : undefined}
        aria-checked={selected}
        aria-current={ticking ? undefined : open}
        onClick={onTap}
        className={`flex min-h-11.5 w-full cursor-pointer touch-manipulation items-center gap-2.5 rounded-md border-0 px-1.5 py-1.5 text-left ${
          open ? 'bg-accent-tint' : 'bg-transparent active:bg-hover'
        }`}
      >
        {ticking && (
          <span
            aria-hidden
            className={`grid size-5 shrink-0 place-items-center rounded border [&>svg]:size-3.5 ${selected ? 'border-accent bg-accent text-on-accent' : 'border-edge'}`}
          >
            {selected && <CheckIcon />}
          </span>
        )}
        <span className={`line-clamp-2 min-w-0 flex-1 text-[15px]/snug wrap-anywhere text-ink ${open ? 'font-semibold' : ''}`}>{name}</span>
        {/* Before the name to the eye, but after it for a screen reader. */}
        {number !== undefined && (
          <span className="order-first w-5 shrink-0 text-right text-xs text-mute tabular-nums">
            <span className="sr-only">PAS </span>
            {number}
          </span>
        )}
        <BestCleanBpm runs={runs} />
        <PatternStripView exercise={exercise} width={STRIP_WIDTH} height={STRIP_HEIGHT} open={open} onTint />
        <span className="w-8 shrink-0 text-right text-[13px] text-mute tabular-nums">{exercise.timeSignature}</span>
      </button>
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
      <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md bg-soft px-2.5 max-[360px]:gap-1.5 max-[360px]:px-2 text-mute outline-accent focus-within:outline-2 [&>svg]:shrink-0">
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
        // Sideways there's little room over or under it, so it's wider and lower.
        panelClassName="min-[540px]:w-112"
        buttonClassName={`${buttonClass({ variant: 'ghost', size: 'lg' })} gap-1! px-2.5! font-normal! text-ink! max-[360px]:px-2! ${active ? 'bg-accent-tint! [&>svg]:text-accent' : '[&>svg]:text-mute'}`}
      >
        {(close) => (
          <div className="flex flex-col gap-2 min-[540px]:grid min-[540px]:grid-cols-2 min-[540px]:items-center">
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
              <div className="flex gap-2 min-[540px]:order-last min-[540px]:col-span-2">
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
