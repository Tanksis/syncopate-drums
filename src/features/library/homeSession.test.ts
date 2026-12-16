import { describe, expect, it, vi } from 'vitest'
import { ALL_CARDS, currentFilters, filtersOn, rememberCollection, tabOnReturn } from '@/features/library/homeSession'

describe('Home', () => {
  it('keeps each instrument’s place until a fresh launch', async () => {
    const { homeSession } = await import('@/features/library/homeSession')
    const kit = homeSession['drum-kit']
    const filters = { ...ALL_CARDS, name: 'line', recent: true }
    rememberCollection(kit, 'rudiments', 3, filters, ['Rolls'])
    kit.homeScroll = 230
    rememberCollection(homeSession.darbuka, 'rhythms', 3, ALL_CARDS, [])
    expect(homeSession.darbuka.filters).toEqual(ALL_CARDS)
    expect(homeSession['drum-kit']).toMatchObject({ tab: 'rudiments', filters, families: ['Rolls'], homeScroll: 230, panelScroll: 0 })
    rememberCollection(kit, 'rudiments', 3, filters, ['Rolls', 'Drags'])
    expect(kit.homeScroll).toBe(230)
    rememberCollection(kit, 'library', 3, filters, kit.families)
    expect(kit.homeScroll).toBe(0)
    vi.resetModules()
    const fresh = (await import('@/features/library/homeSession')).homeSession
    expect(fresh['drum-kit']).toEqual({ count: Infinity, filters: ALL_CARDS, families: [], homeScroll: 0, panelScroll: 0 })
  })

  it('comes back to the Library once it has gained an exercise', async () => {
    vi.resetModules()
    const { homeSession } = await import('@/features/library/homeSession')
    const kit = homeSession['drum-kit']
    expect(tabOnReturn(kit, 5)).toBeUndefined()
    rememberCollection(kit, 'examples', 3, ALL_CARDS, [])
    expect(tabOnReturn(kit, 3)).toBe('examples')
    expect(tabOnReturn(kit, 2)).toBe('examples')
    expect(tabOnReturn(kit, 4)).toBe('library')
  })

  it('marks a book, recent or time signature, independently of search', () => {
    expect(filtersOn({ ...ALL_CARDS, name: 'line' })).toBe(false)
    expect(filtersOn({ ...ALL_CARDS, recent: true })).toBe(true)
    expect(filtersOn({ ...ALL_CARDS, book: 'none' })).toBe(true)
    expect(filtersOn({ ...ALL_CARDS, timeSignature: '6/8' })).toBe(true)
  })

  it('drops only the book when the folder is gone', () => {
    const filters = { ...ALL_CARDS, book: 'a', recent: true, name: 'line' }
    expect(currentFilters(filters, [{ id: 'a', name: 'First' }])).toEqual(filters)
    expect(currentFilters(filters, [])).toEqual({ ...filters, book: 'all' })
    expect(currentFilters({ ...filters, book: 'none' }, []).book).toBe('none')
  })
})
