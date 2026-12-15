// The Limbs view's rows, drawn under a bar on its line of music: the count, then a row per limb with
// its hits directly below the written notes they're played with. Drawn in the staff's own SVG, so
// they scale with the notation and turn with its pages.

import type { LimbLanes, LimbRow, LimbStep } from '@/core'
import { countLabels } from '@/core'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** The sizes below are in the drawing's units: pixels at scale 1. */
const COUNT_HEIGHT = 16
/** A row is never drawn shorter than this: the notation makes room for it. */
const MIN_ROW = 17
const MAX_ROW = 24
/** The least gap between two counts; an off-beat's is left out where it would be closer to another. */
const COUNT_GAP = 2
const BEAT_SIZE = 14
const OFFBEAT_SIZE = 10
const NAME_SIZE = 11
/** The paper left around a cross or a sticking letter, over the playhead and the guides. */
export const PAPER_EDGE = 1.5
/** A Geist Mono character's width, in a share of its size. */
const MONO_ADVANCE = 0.6

/** The least height the count and this many rows take. */
export const limbsHeight = (rows: number) => (rows ? COUNT_HEIGHT + rows * MIN_ROW : 0)

/** The height of a row, given the height the count and the rows share. */
export const limbRowHeight = (height: number, rows: number) => Math.min(MAX_ROW, (height - COUNT_HEIGHT) / rows)

/** The size of a sticking letter printed as a snare hit: a size up for an accent. */
export const limbLetterSize = (row: number, hit: LimbStep) => Math.min(hit === 'accent' ? 18 : 14, row * (hit === 'accent' ? 0.95 : 0.75))

/** Each row's colour, its drum's. */
const FILL: Record<LimbRow['drum'], string> = { ride: 'fill-ride', snare: 'fill-snare', kick: 'fill-kick', hihat: 'fill-hihat' }
const STROKE: Record<LimbRow['drum'], string> = { ride: 'stroke-ride', snare: 'stroke-snare', kick: 'stroke-kick', hihat: 'stroke-hihat' }

/** How the rows are laid out, the same under every line. */
export interface LimbsLayout {
  rows: readonly LimbRow[]
  /** The top of the count. */
  top: number
  row: number
}

/** The middle of a row, counted from 0. */
export const limbRowY = ({ top, row }: LimbsLayout, index: number) => top + COUNT_HEIGHT + row * (index + 0.5)
/** The foot of the last row. */
export const limbsBottom = ({ top, row, rows }: LimbsLayout) => top + COUNT_HEIGHT + row * rows.length

function add(parent: Element, name: string, attributes: Record<string, string | number>, className: string, text?: string): void {
  const el = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value))
  el.setAttribute('class', className)
  if (text !== undefined) el.textContent = text
  parent.append(el)
}

/** The rows' names, at the left edge of a line. */
export function drawLimbNames(parent: Element, layout: LimbsLayout) {
  layout.rows.forEach((row, r) => {
    const name = row.limb === 'leftFoot' ? 'Foot' : row.label
    add(parent, 'text', { x: 0, y: limbRowY(layout, r) + NAME_SIZE * 0.36, 'font-size': NAME_SIZE, 'font-weight': 600 }, 'fill-ink font-sans', name)
  })
}

/**
 * A bar's counts and hits, each step at its x in `xs`. Beats are always counted, other steps only
 * where something is played. A faint line joins the hits of a step, to be read down from the note.
 * A cymbal is a cross, smaller and thinner when soft; a drum is a dot, larger for an accent and
 * small in parentheses when soft, as a ghost note is written. `lettered` steps have their snare hit
 * printed as a sticking letter instead.
 *
 * The guides go in `guides`, under the playhead, and the rest in `marks`, over it.
 */
export function drawLimbBar(
  guides: Element,
  marks: Element,
  layout: LimbsLayout,
  { steps, lanes }: LimbLanes,
  xs: readonly number[],
  compound: boolean,
  lettered: ReadonlySet<number>,
) {
  const { rows, top, row: height } = layout
  const hitsAt = (step: number) => rows.map((row) => lanes.find((lane) => lane.limb === row.limb)?.steps[step] ?? null)
  const counts = steps
    .flatMap((count, beat) => countLabels(beat, count === 3, compound).map((label, i) => ({ label, onBeat: i === 0 })))
    .map((count, step) => {
      const size = count.onBeat ? BEAT_SIZE : OFFBEAT_SIZE
      return { ...count, x: xs[step], size, width: count.label.length * size * MONO_ADVANCE, hits: hitsAt(step) }
    })

  const shown = counts.filter((c) => c.onBeat)
  for (const count of counts) {
    if (count.onBeat || !count.hits.some(Boolean)) continue
    if (shown.every((c) => Math.abs(c.x - count.x) >= (c.width + count.width) / 2 + COUNT_GAP)) shown.push(count)
  }
  for (const { label, onBeat, x, size, width } of shown) {
    // On paper, so the playhead never strikes a count through.
    add(marks, 'rect', { x: x - width / 2 - 1, y: top, width: width + 2, height: COUNT_HEIGHT - 1 }, 'fill-paper')
    const attributes = { x, y: top + COUNT_HEIGHT / 2 + BEAT_SIZE * 0.34, 'font-size': size, 'font-weight': onBeat ? 700 : 500, 'text-anchor': 'middle' }
    add(marks, 'text', attributes, `font-mono ${onBeat ? 'fill-ink' : 'fill-mute'}`, label)
  }

  counts.forEach(({ x, hits }, step) => {
    if (hits.some(Boolean)) add(guides, 'line', { x1: x, x2: x, y1: top + COUNT_HEIGHT, y2: limbsBottom(layout) }, 'stroke-line')
    hits.forEach((hit, r) => {
      const { limb, drum } = rows[r]
      if (!hit || (limb === 'leftHand' && lettered.has(step))) return
      const y = limbRowY(layout, r)
      if (drum === 'ride' || drum === 'hihat') {
        const arm = height * (hit === 'soft' ? 0.17 : 0.25)
        const d = `M${x - arm} ${y - arm}L${x + arm} ${y + arm}M${x + arm} ${y - arm}L${x - arm} ${y + arm}`
        const width = hit === 'soft' ? 1.3 : 2.8
        // Edged in paper, to stand out from the playhead, which is blue too.
        add(marks, 'path', { d, 'stroke-width': width + 2 * PAPER_EDGE, fill: 'none' }, 'stroke-paper')
        add(marks, 'path', { d, 'stroke-width': width, fill: 'none' }, STROKE[drum])
        return
      }
      const radius = height * (hit === 'accent' ? 0.4 : hit === 'soft' ? 0.17 : 0.28)
      add(marks, 'circle', { cx: x, cy: y, r: radius }, FILL[drum])
      if (hit === 'soft') {
        const [side, tall] = [height * 0.28, height * 0.32]
        const d = [-1, 1].map((s) => `M${x + s * side} ${y - tall}Q${x + s * side * 1.75} ${y} ${x + s * side} ${y + tall}`).join('')
        add(marks, 'path', { d, 'stroke-width': 1.3, fill: 'none' }, STROKE[drum])
      }
    })
  })
}
