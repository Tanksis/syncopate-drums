/**
 * What fills each slot of a page while reading, like a music stand turned half a page at a time.
 * The page's slots are two halves: the top `ceil(slots / 2)` and the rest. Lines (or bars) go into
 * the halves in turn, so as soon as one half starts playing, the other half takes the lines that
 * come after it. The line being read never moves: a turn only ever replaces the half that has
 * already been played. With two slots, while bar 2 plays bar 1's slot becomes bar 3.
 *
 * An exercise that fits (`count <= slots`) is shown whole, in order, and never turns. Past the
 * end, a slot is `null` (left empty). With one slot, it shows the playing line.
 */
export function standPages(count: number, playing: number, slots = 2): (number | null)[] {
  const total = Math.max(0, Math.floor(count))
  const size = Math.max(1, Math.floor(slots))
  if (total <= size) return Array.from({ length: total }, (_, line) => line)
  const current = Math.max(0, Math.min(total - 1, Math.floor(playing)))
  if (size === 1) return [current]
  const top = Math.ceil(size / 2)
  const bottom = size - top
  // Chunk k fills the top half when k is even and the bottom when it's odd; a full page is both.
  const chunkStart = (k: number) => Math.floor(k / 2) * size + (k % 2 === 0 ? 0 : top)
  const page = Math.floor(current / size)
  const k = 2 * page + (current - page * size < top ? 0 : 1)
  const shown: (number | null)[] = Array(size).fill(null)
  for (const chunk of [k, k + 1]) {
    const start = chunkStart(chunk)
    const length = chunk % 2 === 0 ? top : bottom
    const slot = chunk % 2 === 0 ? 0 : top
    for (let i = 0; i < length; i++) shown[slot + i] = start + i < total ? start + i : null
  }
  return shown
}
