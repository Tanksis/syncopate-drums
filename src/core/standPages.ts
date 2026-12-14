/**
 * The bars on a page while reading. Pages advance by half their capacity once the last shown bar
 * is playing, so the first slot is replaced by the next bars without moving the line being read.
 * Short exercises always fit on one page.
 */
export function standPages(barCount: number, playingBar: number, pageSize = 2): number[] {
  const count = Math.max(0, Math.floor(barCount))
  if (count === 0) return []
  const size = Math.max(1, Math.floor(pageSize))
  if (count <= size) return Array.from({ length: count }, (_, bar) => bar)
  const current = Math.max(0, Math.min(count - 1, Math.floor(playingBar)))
  const step = Math.max(1, Math.ceil(size / 2))
  const start = Math.max(0, Math.floor((current - size + 1) / step + 1) * step)
  return Array.from({ length: Math.min(size, count - start) }, (_, index) => start + index)
}
