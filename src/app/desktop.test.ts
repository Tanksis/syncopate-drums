import { describe, expect, it } from 'vitest'
import { isPageKey } from './desktop'

const press = (key: string, held: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, ...held })

describe('isPageKey', () => {
  it("takes a browser's reload, print, find and back", () => {
    expect([press('F5'), press('r', { ctrlKey: true }), press('R', { ctrlKey: true }), press('p', { metaKey: true }), press('f', { ctrlKey: true }), press('ArrowLeft', { altKey: true })].every(isPageKey)).toBe(true)
  })

  it("leaves the app's own keys, and typing", () => {
    const own = ['z', 'c', 'v', 'd', 'Enter', 'Backspace', 'ArrowLeft', 'ArrowRight', ' '].map((key) => press(key, { ctrlKey: true }))
    expect([...own, press('r'), press('f'), press('ArrowLeft'), press('?')].some(isPageKey)).toBe(false)
  })
})
