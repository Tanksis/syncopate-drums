// Sticking: which hand plays each struck note of the snare row, and K for each kick that no hand
// plays with. Computed once over the whole exercise from bar 1, so it never depends on the loop
// range or which pass is playing.

import type { Bar, DarbukaStroke, KitExercise, Hand, Note } from './model'
import { GRACE_NOTES, TICKS_PER_BEAT, itemTicks, meter, noteId } from './model'
import type { PlacedItem } from './speller'
import { placeItems } from './speller'

/** The label under one struck note: a snare note's hand, or K for a kick played without a hand. */
export type NoteSticking = HandSticking | KickSticking

interface StruckNote {
  /** The struck note's id, the same id the schedule uses. */
  noteId: string
  bar: number
  /** Start tick within the bar. */
  start: number
}

/** The hand for one struck snare note. */
export interface HandSticking extends StruckNote {
  row: 'snare'
  /** The hand the sticking mode gives this note; null with sticking off. */
  computed: Hand | null
  /** The note's override as the Lead hand shows it: stored as for a right lead, mirrored under L. */
  override?: Hand
  /** The hand printed under the note: null with sticking off. */
  shown: Hand | null
  /**
   * The hands of the note's grace notes, earliest first, printed small before its hand: the other
   * hand from it, one for a flam and two for a drag. Missing with sticking off, or with no grace.
   */
  graces?: Hand[]
}

/** A struck kick with no struck snare note at its tick. It never carries an override. */
export interface KickSticking extends StruckNote {
  row: 'kick'
  computed: 'K'
  override?: never
  shown: 'K'
  graces?: never
}

/** The other hand. */
export const opposite = (hand: Hand): Hand => (hand === 'R' ? 'L' : 'R')

/**
 * A hand as for a right lead turned into the hand under `lead`, or back: mirrored under Lead hand
 * L. An override is stored as for a right lead (ADR 0018), so it flips with the Lead hand.
 */
export const mirrored = (hand: Hand, lead: Hand): Hand => (lead === 'L' ? opposite(hand) : hand)

/**
 * The hand that plays a darbuka stroke: the lead hand for a Dum and a Tek, the other for a Ka. A cue
 * only: changing the lead changes no stroke and no sound.
 */
export const strokeHand = (stroke: DarbukaStroke, lead: Hand): Hand => (stroke === 'K' ? opposite(lead) : lead)

/**
 * A hand for each struck note of the snare row, and K for each struck kick with no struck snare
 * note at its tick (none with sticking off), in order. Rests and tied continuations get none.
 */
export function sticking(exercise: KitExercise): NoteSticking[] {
  const { leadHand, sticking: mode } = exercise
  const placed = placeItems(exercise.bars, 'snare')
  const hands = mode === 'alternate' ? alternate(placed, leadHand) : natural(placed, leadHand, meter(exercise.timeSignature))
  const snare = placed.flatMap((p, i): HandSticking[] => {
    if (!isStruck(p)) return []
    // Hidden hands keep their overrides, so switching back brings them back.
    const computed = mode === 'off' ? null : hands[i]
    const override = p.item.override && mirrored(p.item.override, leadHand)
    const shown = computed && (override ?? computed)
    const graces = shown && p.item.grace ? { graces: Array<Hand>(GRACE_NOTES[p.item.grace]).fill(opposite(shown)) } : {}
    return [{ row: 'snare', noteId: noteId('snare', p.bar, p.start), bar: p.bar, start: p.start, computed, override, shown, ...graces }]
  })
  if (mode === 'off') return snare
  // A snare note's id is its `bar:tick`, so a kick with a hand at its tick finds it here.
  const handed = new Set(snare.map((n) => n.noteId))
  const kicks = placeItems(exercise.bars, 'kick').flatMap((p): KickSticking[] =>
    isStruck(p) && !handed.has(noteId('snare', p.bar, p.start))
      ? [{ row: 'kick', noteId: noteId('kick', p.bar, p.start), bar: p.bar, start: p.start, computed: 'K', shown: 'K' }]
      : [],
  )
  return [...snare, ...kicks].sort((a, b) => a.bar - b.bar || a.start - b.start)
}

/** The bars with the override on the snare note starting at `start` in `bar` set, or cleared. */
export function withOverride(bars: Bar[], { bar, start }: Pick<NoteSticking, 'bar' | 'start'>, hand: Hand | undefined): Bar[] {
  let tick = 0
  const snare = bars[bar].snare.map((item) => {
    const at = tick
    tick += itemTicks(item)
    if (at !== start || item.kind !== 'note') return item
    return hand ? { ...item, override: hand } : withoutOverride(item)
  })
  return bars.map((b, i) => (i === bar ? { ...b, snare } : b))
}

/** A note without its sticking override. */
export function withoutOverride<N extends { override?: Hand }>({ override: _, ...rest }: N): Omit<N, 'override'> {
  return rest
}

/** How many notes carry a sticking override, shown or hidden. */
export function overrideCount(exercise: KitExercise): number {
  return sticking(exercise).filter((n) => n.override).length
}

const isStruck = (p: PlacedItem): p is PlacedItem & { item: Note } => p.item.kind === 'note' && !p.continuation

/** Alternates hand to hand over the struck notes, starting on the lead hand. */
function alternate(placed: readonly PlacedItem[], lead: Hand): Hand[] {
  let count = 0
  return placed.map((p) => (isStruck(p) && count++ % 2 === 1 ? opposite(lead) : lead))
}

/**
 * Ties each hand to a grid position: a straight beat's grid is its finest subdivision, starting
 * on the lead hand; a run of back-to-back triplet beats alternates on through every slot. In
 * compound time every beat is a triplet beat, even one written as a plain quarter.
 */
function natural(placed: readonly PlacedItem[], lead: Hand, { beats, compound }: { beats: number; compound: boolean }): Hand[] {
  const beatOf = (p: PlacedItem) => p.bar * beats + Math.floor(p.start / TICKS_PER_BEAT)
  const byBeat = new Map<number, number[]>()
  placed.forEach((p, i) => {
    const indexes = byBeat.get(beatOf(p))
    if (indexes) indexes.push(i)
    else byBeat.set(beatOf(p), [i])
  })
  const hands: Hand[] = placed.map(() => lead)
  /** Triplet slots already used by the run of triplet beats so far. */
  let run = 0
  let previousBeat = -1
  for (const [beat, indexes] of byBeat) {
    const offsets = indexes.map((i) => placed[i].start % TICKS_PER_BEAT)
    const triplet = compound || indexes.some((i) => placed[i].item.kind === 'note' && placed[i].item.triplet)
    if (!triplet || beat !== previousBeat + 1) run = 0
    // Triplet slots are 4 ticks apart; a straight beat's grid is sixteenths, eighths or the quarter.
    const step = triplet ? 4 : offsets.some((o) => o % 6) ? 3 : offsets.some((o) => o % 12) ? 6 : 12
    indexes.forEach((i, k) => {
      const position = (triplet ? run : 0) + offsets[k] / step
      hands[i] = position % 2 === 0 ? lead : opposite(lead)
    })
    run = triplet ? run + 3 : 0
    previousBeat = beat
  }
  return hands
}
