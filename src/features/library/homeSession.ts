import type { CardFilters, ExerciseInstrument, Folder, LibraryTab, RudimentFamily } from '@/core'

export const ALL_CARDS: CardFilters = { name: '', book: 'all', timeSignature: 'all', recent: false }

interface HomeView {
  tab?: LibraryTab
  /** How many exercises the Library held when it was last on screen. */
  count: number
  filters: CardFilters
  families: RudimentFamily[]
  homeScroll: number
  panelScroll: number
}

const freshView = (): HomeView => ({ count: Infinity, filters: ALL_CARDS, families: [], homeScroll: 0, panelScroll: 0 })

/** Home and the exercises panel share a choice but scroll different distances. A reload starts fresh. */
export const homeSession: Record<ExerciseInstrument, HomeView> = { 'drum-kit': freshView(), darbuka: freshView() }

/** The collection to come back to: the one left, or the Library if it has gained an exercise since, such as a copy of an example. */
export const tabOnReturn = (view: HomeView, count: number) => (count > view.count ? 'library' : view.tab)

/** A different collection chosen in the panel shouldn't open halfway down Home, or vice versa. */
export function rememberCollection(view: HomeView, tab: LibraryTab, count: number, filters: CardFilters, families: RudimentFamily[]) {
  if (view.tab !== tab) {
    view.homeScroll = 0
    view.panelScroll = 0
  }
  view.tab = tab
  view.count = count
  view.filters = filters
  view.families = families
}

/** A book can have been deleted on the other instrument. */
export function currentFilters(filters: CardFilters, folders: readonly Folder[]): CardFilters {
  const { book } = filters
  return book === 'all' || book === 'none' || folders.some((f) => f.id === book) ? filters : { ...filters, book: 'all' }
}

export function filtersOn({ book, recent, timeSignature }: CardFilters) {
  return book !== 'all' || recent || timeSignature !== 'all'
}
