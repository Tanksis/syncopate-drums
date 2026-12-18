import { describe, expect, it } from 'vitest'
import { browserKeepsSidesClear } from '@/app/sideInsets'

describe('whether the browser keeps the page clear of the sides', () => {
  it('trusts the insets of a page as wide as the screen, either way round', () => {
    // An iPhone reports its screen upright whichever way it's held.
    expect(browserKeepsSidesClear({ width: 852, height: 393 }, 393, 852)).toBe(false)
    expect(browserKeepsSidesClear({ width: 393, height: 852 }, 393, 852)).toBe(false)
  })

  it('ignores them when the page is narrower than the screen held sideways, as in Chrome on an iPhone', () => {
    expect(browserKeepsSidesClear({ width: 726, height: 341 }, 393, 852)).toBe(true)
  })

  it('trusts them upright in Chrome, whose page runs to both sides then', () => {
    expect(browserKeepsSidesClear({ width: 393, height: 700 }, 393, 852)).toBe(false)
  })

  it('allows a pixel of rounding', () => {
    expect(browserKeepsSidesClear({ width: 851.5, height: 393 }, 393, 852)).toBe(false)
  })
})
