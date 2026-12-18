import { describe, expect, it } from 'vitest'
import base from '../../src-tauri/tauri.conf.json?raw'
import windows from '../../src-tauri/tauri.windows.conf.json?raw'
import mac from '../../src-tauri/tauri.macos.conf.json?raw'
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

it('leaves window shortcuts to the operating system', () => {
  const alt = { altKey: true }
  expect([press('F4', alt), press(' ', alt), press('ArrowLeft', { metaKey: true })].some(isPageKey)).toBe(false)
})

// Tauri replaces the whole windows array when merging platform configuration.
it('keeps the same startup, size and playback settings under each title bar', () => {
  const [main] = JSON.parse(base).app.windows
  expect(main.visible).toBe(false)
  expect(JSON.parse(windows).app.windows).toEqual([{ ...main, decorations: false }])
  expect(JSON.parse(mac).app.windows).toEqual([{ ...main, titleBarStyle: 'Overlay', hiddenTitle: true }])
})
