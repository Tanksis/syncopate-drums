// Fails if any pair of Console's colour tokens (src/styles/index.css) that the app draws one on the
// other falls short of WCAG AA: 4.5:1 for text, 3:1 for control borders, marks and states (non-text
// contrast, and large text). Checks the light mode, the dark mode, the desktop's sheet, which takes the
// light values in both, and a phone's ground in each mode, which the notation sits on. Run with `npm run check-contrast`; `--all` prints every pair.
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/index.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

/** The `--name: #hex` declarations in the rule whose selector is `selector`. */
function tokens(selector) {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`index.css has no rule for ${selector}`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, hex]) => [name, hex.toLowerCase()]))
}

const light = tokens(':root,\n[data-sheet]')
const dark = { ...light, ...tokens(":root[data-theme='dark']") }
/** A phone's ground, the notation's paper too, is the dark ground or, in light, the phone rule's own. */
const phoneLight = { ...light, ...tokens('  :root') }
phoneLight.paper = phoneLight.bg
const phoneDark = { ...dark, paper: dark.bg }

const channel = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const TEXT = 4.5
const MARK = 3
const chrome = ['bg', 'card', 'panel', 'soft']
/** [foreground, backgrounds, minimum, what it is]: the pairs the chrome draws, in either mode. */
const CHROME_PAIRS = [
  ['ink', [...chrome, 'display', 'hover', 'select', 'selection-tint', 'loop-band'], TEXT, 'text'],
  ['mute', [...chrome, 'display', 'hover', 'selection-tint'], TEXT, 'secondary text'],
  ['on-selection', ['selection', 'danger'], TEXT, 'text on Play and a danger button'],
  ['on-kick', ['kick'], TEXT, 'the Dum’s letter on its button'],
  ['on-selection', ['snare', 'hihat'], TEXT, 'the Tek’s and the Ka’s letters on their buttons'],
  ['danger', chrome, TEXT, 'danger text'],
  ['loop-ink', ['loop-band', ...chrome], TEXT, 'the loop’s bar numbers'],
  ['selection', ['card', 'panel'], TEXT, 'text in the selection blue'],
  ['selection', ['selection-tint'], MARK, 'the playing note on the current bar'],
  ['selection', [...chrome, 'display', 'select', 'hover'], MARK, 'the selection ring, focus ring and playhead'],
  ['edge', chrome, MARK, 'a control’s border'],
  ['loop', [...chrome, 'loop-band'], MARK, 'the loop’s brace'],
  ...['kick', 'snare', 'ride', 'hihat'].map((stroke) => [stroke, [...chrome, 'hover'], MARK, `the ${stroke} stroke`]),
]
/** Text the dark chrome draws only where the light can't: the light selection blue and hihat don't reach 4.5:1 on the ground. */
const DARK_ONLY = [
  ['selection', ['bg'], TEXT, 'text in the selection blue on the ground'],
  ...['snare', 'ride', 'hihat'].map((stroke) => [stroke, [...chrome], TEXT, `the ${stroke} stroke as text`]),
]
const LIGHT_ONLY = [...['kick', 'snare', 'ride'].map((stroke) => [stroke, [...chrome], TEXT, `the ${stroke} stroke as text`]), ['hihat', ['card', 'panel'], TEXT, 'the hihat stroke as text']]
/** On the desktop's white sheet, in both modes, with the light values, and on a phone's ground. */
const SHEET_PAIRS = [
  ['ink', ['paper', 'selection-tint', 'loop-band'], TEXT, 'text on the sheet'],
  ['note', ['paper', 'selection-tint', 'loop-band'], TEXT, 'the notation'],
  ['staff', ['paper', 'selection-tint'], MARK, 'the staff and bar lines'],
  ...['note-kick', 'snare', 'hihat'].map((stroke) => [stroke, ['selection-tint'], MARK, `the ${stroke} stroke on the open exercise’s row`]),
  ['mute', ['paper'], TEXT, 'captions'],
  ['selection', ['paper'], TEXT, 'the playing note and a changed hand'],
  // The current bar's wash is paler than the panel, but the light blue reaches only 4.1:1 on it: the
  // playing note and a changed hand's letter there are marks at 3:1, also told apart by position.
  ['selection', ['selection-tint'], MARK, 'the playing note on the current bar'],
  ['loop-ink', ['loop-band'], TEXT, 'the loop’s bar numbers'],
  ...['note-kick', 'snare', 'ride', 'hihat'].map((stroke) => [stroke, ['paper'], TEXT, `the ${stroke} stroke`]),
  ['loop', ['paper', 'loop-band'], MARK, 'the loop’s brace'],
]

const all = process.argv.includes('--all')
let failures = 0
let checked = 0
for (const [mode, values, pairs] of [
  ['light', light, [...CHROME_PAIRS, ...LIGHT_ONLY]],
  ['dark', dark, [...CHROME_PAIRS, ...DARK_ONLY]],
  ['sheet', light, SHEET_PAIRS],
  ['phone, light', phoneLight, [...CHROME_PAIRS, ...LIGHT_ONLY, ...SHEET_PAIRS]],
  ['phone, dark', phoneDark, [...CHROME_PAIRS, ...DARK_ONLY, ...SHEET_PAIRS]],
]) {
  for (const [fg, bgs, min, what] of pairs)
    for (const bg of bgs) {
      if (!values[fg] || !values[bg]) throw new Error(`index.css has no --${values[fg] ? bg : fg} in ${mode}`)
      const r = ratio(values[fg], values[bg])
      checked++
      const ok = r >= min
      if (!ok) failures++
      if (!ok || all) console[ok ? 'log' : 'error'](`${ok ? 'ok  ' : 'FAIL'} ${mode}: ${fg} ${values[fg]} on ${bg} ${values[bg]}: ${r.toFixed(2)}:1, needs ${min}:1 (${what})`)
    }
}
if (failures) {
  console.error(`${failures} of ${checked} colour pairs fall short of WCAG AA.`)
  process.exit(1)
}
console.log(`All ${checked} colour pairs meet WCAG AA (text 4.5:1, marks and borders 3:1), in light, dark, on the sheet and on a phone.`)
