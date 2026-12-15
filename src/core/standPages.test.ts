import { describe, expect, it } from 'vitest'
import { standPages } from './standPages'

describe('standPages', () => {
  it('shows one- and two-bar exercises whole, and never turns them', () => {
    expect(standPages(0, 0)).toEqual([])
    expect(standPages(1, 0)).toEqual([0])
    expect(standPages(2, 0)).toEqual([0, 1])
    expect(standPages(2, 1)).toEqual([0, 1])
  })

  it("puts bar 3 in bar 1's slot while bar 2 plays, so the bar being read stays put", () => {
    expect(standPages(4, 0)).toEqual([0, 1])
    expect(standPages(4, 1)).toEqual([2, 1])
    expect(standPages(4, 2)).toEqual([2, 3])
    expect(standPages(4, 3)).toEqual([null, 3])
  })

  it('leaves the slot after the last bar empty on the last page', () => {
    expect(standPages(5, 3)).toEqual([4, 3])
    expect(standPages(5, 4)).toEqual([4, null])
  })

  it('never moves the playing bar from one bar to the next', () => {
    for (const count of [4, 5, 8]) {
      for (let bar = 0; bar < count - 1; bar++) {
        const now = standPages(count, bar)
        const next = standPages(count, bar + 1)
        expect(next.indexOf(bar + 1)).toBe(now.indexOf(bar + 1))
        expect(now).toContain(bar + 1)
      }
    }
  })

  it('turns a four-line page two lines at a time', () => {
    expect(standPages(8, 0, 4)).toEqual([0, 1, 2, 3])
    expect(standPages(8, 2, 4)).toEqual([4, 5, 2, 3])
    expect(standPages(8, 4, 4)).toEqual([4, 5, 6, 7])
    expect(standPages(8, 6, 4)).toEqual([null, null, 6, 7])
  })

  it('splits an odd page into a larger top half', () => {
    expect(standPages(7, 0, 3)).toEqual([0, 1, 2])
    expect(standPages(7, 2, 3)).toEqual([3, 4, 2])
    expect(standPages(7, 3, 3)).toEqual([3, 4, 5])
    expect(standPages(7, 6, 3)).toEqual([6, null, null])
  })

  it('shows the playing line alone with one slot', () => {
    expect(standPages(5, 3, 1)).toEqual([3])
  })
})
