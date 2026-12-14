import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'

/** The inline script in index.html that draws the mode before the first paint. */
const inlineScript = (() => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)
  if (!script) throw new Error('index.html has no inline script')
  return script[1]
})()

/** Runs the inline script with `stored` as the mirrored mode and the device light or dark; returns <html>'s dataset. */
function launch(stored: string | null, systemDark = false) {
  const root = { dataset: {} as Record<string, string>, style: {} as Record<string, string> }
  const localStorage = { getItem: (key: string) => (key === 'syncopate-theme' ? stored : null) }
  const matchMedia = () => ({ matches: systemDark })
  new Function('localStorage', 'matchMedia', 'document', inlineScript)(localStorage, matchMedia, { documentElement: root })
  return { theme: root.dataset.theme, look: root.dataset.look, colorScheme: root.style.colorScheme }
}

describe("index.html's inline script", () => {
  it('draws dark with nothing stored, whatever the device', () => {
    expect(launch(null, false)).toEqual({ theme: 'dark', look: undefined, colorScheme: 'dark' })
    expect(launch(null, true).theme).toBe('dark')
  })

  it('draws a stored Light or Dark', () => {
    expect(launch('light', true).theme).toBe('light')
    expect(launch('dark', false).theme).toBe('dark')
  })

  it('follows the device for a stored Auto', () => {
    expect(launch('auto', false).theme).toBe('light')
    expect(launch('auto', true).theme).toBe('dark')
  })

  it('draws dark for a value it does not know', () => {
    expect(launch('sepia', false).theme).toBe('dark')
  })

  it('sets no look', () => {
    expect(inlineScript).not.toMatch(/look/i)
  })
})
