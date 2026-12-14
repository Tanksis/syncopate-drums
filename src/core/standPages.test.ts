import { describe, expect, it } from 'vitest'
import { standPages } from './standPages'

describe('standPages', () => {
  it('keeps short exercises together and returns no bars for an empty exercise', () => {
    expect(standPages(1, 0)).toEqual([0])
    expect(standPages(2, 1)).toEqual([0, 1])
    expect(standPages(0, 0)).toEqual([])
  })

  it('turns a two-bar page by one bar when its last shown bar plays', () => {
    expect(standPages(5, 0)).toEqual([0, 1])
    expect(standPages(5, 1)).toEqual([1, 2])
    expect(standPages(5, 2)).toEqual([2, 3])
    expect(standPages(5, 4)).toEqual([4])
  })

  it('turns a four-bar page by two bars when the last shown line plays', () => {
    expect(standPages(8, 2, 4)).toEqual([0, 1, 2, 3])
    expect(standPages(8, 3, 4)).toEqual([2, 3, 4, 5])
    expect(standPages(8, 5, 4)).toEqual([4, 5, 6, 7])
  })
})
