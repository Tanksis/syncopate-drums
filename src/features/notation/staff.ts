// The notation renderer: draws an exercise straight from the model with VexFlow (no MusicXML in
// between). We do the line wrapping ourselves: 4 bars per line, fewer on a narrow window or for busy
// music, and a short last line keeps the bar width and stays left aligned. An exercise on one line
// spreads its bars across it, a short exercise is drawn bigger and a busy one on a phone smaller,
// at the bar width and scale the core's notationFit picks for the notation area. What to draw
// comes from the core's staff parts: the hands part stems up, the feet part stems down, or one
// voice stems up (ADRs 0002, 0004). A darbuka exercise is one line, stems up, with each stroke's
// letter where the sticking goes.

import type { RenderContext, StemmableNote } from 'vexflow/bravura'
import { Articulation, Beam, Dot, Formatter, Fraction, GhostNote, GraceNote, GraceNoteGroup, Modifier, ModifierPosition, Parenthesis, Renderer, Stave, StaveNote, StaveTie, Stem, Tuplet, Voice } from 'vexflow/bravura'
import type { Cursor, DarbukaStroke, Duration, Exercise, Grace, Limb, LimbLanes, LoopRange, Meter, NotationShows, NoteSticking, PlayheadAnchor, PlayPosition, Roll, StaffBar, StaffEvent, StaffNote } from '@/core'
import {
  GRACE_NOTES,
  NOTATION_LAYOUT,
  TICKS_PER_BEAT,
  isKitExercise,
  isRudiment,
  barTicks,
  compoundValue,
  darbukaParts,
  inLoopRange,
  limbRows,
  limbStepAt,
  limbStepTicks,
  meter,
  minBarWidthFor,
  notationFit,
  playedAsWritten,
  playheadX,
  staffParts,
  standFit,
  editLineFit,
  sticking,
  swingOn,
} from '@/core'
import type { LimbsLayout } from './drawLimbs'
import { PAPER_EDGE, drawLimbBar, drawLimbNames, limbLetterSize, limbRowHeight, limbRowY, limbsBottom, limbsHeight } from './drawLimbs'

/**
 * A design token from styles/index.css, read from the element the notation is drawn in when it draws:
 * the desktop's sheet, which takes the light colours in both modes, or a phone's ground, in the mode's own.
 */
const tokenIn = (el: Element) => (name: string) => getComputedStyle(el).getPropertyValue(`--${name}`).trim()
/** Height of the loop band drawn behind the bar numbers of the looped bars. */
const LOOP_BAND_HEIGHT = 12

const { clefWidth: CLEF_WIDTH, margin: MARGIN, staveTop: STAVE_TOP } = NOTATION_LAYOUT

/**
 * The SVG is drawn in Bravura and Academico, which VexFlow loads as web fonts. The sticking letters
 * and bar numbers are printed in the numbers font, Geist Mono, read from its token.
 */
export const notationFontsReady: Promise<unknown> = Promise.all([
  document.fonts.load('30px Bravura'),
  document.fonts.load('12px Academico'),
])

export const VEX_DURATION: Record<Duration, string> = { quarter: 'q', eighth: '8', sixteenth: '16' }

/** VexFlow draws in black, some of it (stems) from its own defaults, so its black becomes `colour`. */
export function recolour(el: Element, colour: string) {
  for (const attr of ['fill', 'stroke']) {
    for (const node of el.querySelectorAll(`[${attr}="black"], [${attr}="#000000"]`)) node.setAttribute(attr, colour)
  }
}

/** Stave lines a stave leaves above its top line, for the bar number. */
const SPACE_ABOVE_STAVE = 4
/** More stave lines above for the hands part's stems, which reach about this far above the top line. */
const STEMS_UP_SPACE = 3
/** The stave line the sticking is printed on: under the hands part's stems... */
const HAND_ROW_HANDS = 6.5
/** ...or under the feet part's stems down, when it is drawn. */
const HAND_ROW_FEET = 9.5
/** ...or under the feet part's triplet "3"s, when it has a triplet group. */
const HAND_ROW_FEET_TRIPLETS = 12
const STAVE_LINE_GAP = 10
/** Stave lines from the sticking's line up to where the Limbs view's count starts, just clear of the notes... */
const LIMBS_OVER_HAND_ROW = 1.3
/** ...or of the feet part's stems, when it is drawn. */
const LIMBS_OVER_FEET_HAND_ROW = 2.2
/**
 * How far the Limbs view's rows run past a line's foot, in the drawing's units: on the last line, into
 * the view's bottom padding, which holds it even at the largest scale, so nothing scrolls for it.
 */
const LIMBS_OVERRUN = 4
/** Pixels of clickable space around a printed hand. */
const HAND_HIT_PAD = 3
/** Pixels of clickable space around a bar number, which is printed small. */
const BAR_NUMBER_HIT_PAD = 6
/** The least width and height, in the page's px whatever the scale, of a bar number's clickable box. */
const BAR_NUMBER_HIT_MIN = 32

/**
 * Stave spaces between an accent's baseline and the stem tip it sits over. The `>` glyph's foot is a
 * tenth of a space over its baseline, so this leaves it about a quarter of a space clear.
 */
const ACCENT_BASELINE = 0.15

/**
 * An accent `>` drawn just over its stem's tip, or, in a beam group, over the group's highest tip
 * (`groupTop`), so a group's accents are level. VexFlow's own placement snaps to the stave's half
 * lines and works from the stem as it was before beaming, so the accent places itself as it's drawn.
 */
class Accent extends Articulation {
  groupTop?: number

  renderText(ctx: RenderContext, xPos: number, yPos: number) {
    const top = this.groupTop ?? this.checkAttachedNote().getStemExtents().topY
    this.y = top - ACCENT_BASELINE * STAVE_LINE_GAP
    this.setYShift(0)
    super.renderText(ctx, xPos, yPos)
  }
}

/**
 * Stave spaces a triplet's "3" is placed over its group's highest stem tip when the group has
 * accents: their tops are about 1.2 spaces up, and the "3" reaches half a space below where it's placed.
 */
const TRIPLET_OVER_ACCENTS = 2

/**
 * A triplet group's tuplet. Over accents its "3" sits a step above them, as they place themselves,
 * not where VexFlow reserves room for its own accents.
 */
class Triplet extends Tuplet {
  getYPosition(): number {
    const stems = (this.getNotes() as StemmableNote[]).filter((n) => n.hasStem() && n.getStemDirection() === 1)
    if (!stems.some((n) => n.getModifiers().some((m) => m instanceof Accent))) return super.getYPosition()
    return Math.min(...stems.map((n) => n.getStemExtents().topY)) - TRIPLET_OVER_ACCENTS * STAVE_LINE_GAP
  }
}

const STEM_DIRECTION: Record<Limb, 1 | -1> = { hands: 1, feet: -1 }
/** Where each part's rests sit: the middle line, or lower for the feet. */
const REST_KEY: Record<Limb, string> = { hands: 'b/4', feet: 'e/4' }

/** A part's event as drawn: a StaveNote, or a GhostNote for space. */
interface DrawnEvent {
  event: StaffEvent
  note: StemmableNote
}

/** Pixels between a grace note's head and its note's: the grace notes are tucked close before it. */
const GRACE_TUCK = 6
/** Pixels more before a ghost note's parenthesis for a flagged grace note, so a flam's flag clears it. */
const PAREN_FLAG_TUCK = 3

/**
 * A note's grace notes, tucked just before it, or before a ghost note's left parenthesis. VexFlow
 * starts them at the left edge of the room it makes for them, leaving a gap before the note; the
 * room still keeps them clear of the note before.
 */
class Graces extends GraceNoteGroup {
  draw() {
    const note = this.checkAttachedNote() as StaveNote
    const graces = this.getGraceNotes() as GraceNote[]
    this.alignSubNotesWithNote(graces, note, this.position)
    const last = graces.at(-1)!
    const paren = note.getModifiersByType(Parenthesis.CATEGORY).find((m) => m.getPosition() === ModifierPosition.LEFT)
    // A left parenthesis is drawn its (negative) shift left of where the note's left modifiers start.
    const before = paren
      ? note.getModifierStartXY(ModifierPosition.LEFT, paren.checkIndex()).x + paren.getXShift() - (last.hasFlag() ? PAREN_FLAG_TUCK : 0)
      : note.getNoteHeadBeginX()
    const gap = before - last.getNoteHeadEndX() - GRACE_TUCK
    this.setSpacingFromNextModifier(this.getSpacingFromNextModifier() + Math.max(0, gap))
    super.draw()
  }
}

/**
 * A flam's or drag's grace notes, stems up on its note's line: a flam one slashed grace eighth, a
 * drag two grace sixteenths beamed. Neither has a slur.
 */
function graceGroup(key: string, grace: Grace): GraceNoteGroup {
  const notes = Array.from({ length: GRACE_NOTES[grace] }, () =>
    new GraceNote({ keys: [key], duration: grace === 'flam' ? '8' : '16', slash: grace === 'flam', stemDirection: 1, clef: 'percussion' }),
  )
  const group = new Graces(notes, false)
  return grace === 'drag' ? group.beamNotes() : group
}

/** Pixels of stem a beam (or flag) takes from its tip: VexFlow's first beam is 5 deep, and each more 7.5 further. */
const beamDepth = (beams: number) => (beams ? 5 * (1 + (beams - 1) * 1.5) : 0)

/** SMuFL's buzz roll, a Z across a stem. */
const BUZZ_ROLL = '\uE22A'
/** The pixel size of a buzz's Z, drawn small enough to sit across a stem between its notehead and beam. */
const BUZZ_SIZE = 30
/** A double's slash: half its width, and how far it rises across it, in pixels. */
const DOUBLE_SLASH = { halfWidth: 4.5, rise: 3.5, thickness: 1.5 }

/**
 * A double's thin slash or a buzz's Z, across the middle of the stem between its top notehead and
 * its beam (or flag): not VexFlow's tremolo, a block at the stem tip. Drawn once the beams have set
 * the stem's length, so it takes no room in the bar.
 */
class RollStroke extends Modifier {
  static get CATEGORY() {
    return 'RollStroke'
  }

  constructor(readonly roll: Roll) {
    super()
  }

  draw() {
    const ctx = this.checkContext()
    const note = this.checkAttachedNote() as StaveNote
    this.setRendered()
    const up = note.getStemDirection() === Stem.UP
    const x = note.getAbsoluteX() + (up ? note.getGlyphWidth() - Stem.WIDTH / 2 : Stem.WIDTH / 2)
    const { topY } = note.getStemExtents()
    const head = up ? Math.min(...note.getYs()) : Math.max(...note.getYs())
    const tip = topY + (up ? 1 : -1) * beamDepth(note.getBeamCount())
    const y = (head + tip) / 2
    ctx.save()
    if (this.roll === 'double') {
      const { halfWidth, rise, thickness } = DOUBLE_SLASH
      ctx.setLineWidth(thickness)
      ctx.beginPath()
      ctx.moveTo(x - halfWidth, y + rise)
      ctx.lineTo(x + halfWidth, y - rise)
      ctx.stroke()
    } else {
      ctx.setFont({ ...this.fontInfo, size: BUZZ_SIZE })
      ctx.fillText(BUZZ_ROLL, x, y)
    }
    ctx.restore()
  }
}

/**
 * The VexFlow note for one event of a part. Chord keys go bottom to top, the order ties index. In
 * compound time a value is written half as long again, with no triplet "3" (ADR 0015). An accented
 * note gets its `>` above the stem, a ghost note parentheses round its notehead (only its own, in a
 * chord), and a flammed or dragged note its grace notes before it, as modifiers, so the formatter
 * makes room for them. A doubled or buzzed note gets its slash or Z across the stem.
 */
function eventNote(event: StaffEvent, limb: Limb, compound: boolean): StemmableNote {
  const value = compound ? compoundValue(event) : event
  const duration = VEX_DURATION[value.duration] + (value.dotted ? 'd' : '')
  if (event.kind === 'space') return new GhostNote({ duration })
  const note = new StaveNote({
    keys: event.kind === 'rest' ? [REST_KEY[limb]] : event.notes.map((n) => n.key + (n.notehead === 'x' ? '/x2' : '')).reverse(),
    duration: duration + (event.kind === 'rest' ? 'r' : ''),
    stemDirection: STEM_DIRECTION[limb],
    clef: 'percussion',
  })
  if (value.dotted) Dot.buildAndAttach([note], { all: true })
  const accented = event.kind === 'chord' ? event.notes.find((n) => n.accent) : undefined
  if (accented) {
    note.addModifier(new Accent('a>').setPosition(ModifierPosition.ABOVE), keyIndex(event, accented.drum))
  }
  const ghosted = event.kind === 'chord' ? event.notes.find((n) => n.ghost) : undefined
  if (ghosted) {
    const index = keyIndex(event, ghosted.drum)
    note.addModifier(new Parenthesis(ModifierPosition.LEFT), index).addModifier(new Parenthesis(ModifierPosition.RIGHT), index)
  }
  const graced = event.kind === 'chord' ? event.notes.find((n) => n.grace) : undefined
  if (graced?.grace) note.addModifier(graceGroup(graced.key, graced.grace), keyIndex(event, graced.drum))
  const rolled = event.kind === 'chord' ? event.notes.find((n) => n.roll) : undefined
  if (rolled?.roll) note.addModifier(new RollStroke(rolled.roll), keyIndex(event, rolled.drum))
  return note
}

/** The index of a drum's key in a chord's StaveNote, whose keys run bottom to top. */
const keyIndex = (event: StaffEvent, drum: StaffNote['drum']) =>
  event.kind === 'chord' ? event.notes.length - 1 - event.notes.findIndex((n) => n.drum === drum) : 0

/** A part's notes grouped by the beat they start in, each group knowing whether it is a triplet group. */
function byBeat(drawn: readonly DrawnEvent[]) {
  const groups = new Map<number, { notes: StemmableNote[]; triplet: boolean }>()
  for (const { event, note } of drawn) {
    const beat = Math.floor(event.start / TICKS_PER_BEAT)
    const group = groups.get(beat) ?? { notes: [], triplet: event.triplet }
    group.notes.push(note)
    groups.set(beat, group)
  }
  return [...groups.values()]
}

/** A part as drawn in one bar, or one beat. */
interface PartDrawing {
  limb: Limb
  drawn: DrawnEvent[]
}

/**
 * Formats and draws one bar's (or one beat's) parts on a stave together, each beamed by the beat.
 * Each triplet group gets its tuplet "3" on the stem side, with a bracket when not all of its
 * notes are beamed. In compound time a beat's three eighths are written plain, with no "3".
 */
function drawParts(stave: Stave, parts: readonly PartDrawing[], { beats, compound }: Meter, width: number) {
  const ctx = stave.getContext()
  const groups = parts.map((p) => ({ limb: p.limb, groups: byBeat(p.drawn) }))
  // Tuplets first: they scale their notes' ticks, which the beams and the formatter read.
  const tuplets = groups.flatMap(({ limb, groups: g }) =>
    g
      .filter((group) => group.triplet && !compound)
      .map(
        (group) =>
          new Triplet(group.notes, {
            numNotes: 3,
            notesOccupied: 2,
            location: limb === 'hands' ? Tuplet.LOCATION_TOP : Tuplet.LOCATION_BOTTOM,
          }),
      ),
  )
  // Beamed beat by beat: VexFlow's own grouping loses count of the beats after a triplet group.
  const beams = groups.flatMap(({ limb, groups: g }) =>
    g.flatMap((group) => {
      const notes = group.notes.filter((n): n is StaveNote => n instanceof StaveNote)
      // A triplet group's beam runs over a rest in its middle, as a swung ride is written (ADR 0006).
      return Beam.generateBeams(notes, {
        groups: [compound ? new Fraction(3, 8) : new Fraction(1, 4)],
        stemDirection: STEM_DIRECTION[limb],
        beamRests: group.triplet,
        beamMiddleOnly: true,
      })
    }),
  )
  tuplets.forEach((t) => t.setBracketed(t.getNotes().some((n) => !(n as StaveNote).hasBeam?.())))
  // A compound bar is counted in eighths: 6/8, or 12/8.
  const time = compound ? { numBeats: beats * 3, beatValue: 8 } : { numBeats: beats, beatValue: 4 }
  const voices = parts.map((p) =>
    new Voice(time).setStrict(false).addTickables(p.drawn.map((d) => d.note)),
  )
  new Formatter().joinVoices(voices).format(voices, width)
  // The beams set their stems' lengths before the notes and their accents are drawn, from the notes
  // on the stave, so an accent sits over its stem's real tip rather than an unbeamed one's.
  for (const { drawn } of parts) for (const { note } of drawn) note.setStave(stave)
  beams.forEach((b) => b.postFormat())
  for (const beam of beams) {
    const notes = beam.getNotes()
    const groupTop = Math.min(...notes.map((n) => n.getStemExtents().topY))
    for (const note of notes) for (const m of note.getModifiers()) if (m instanceof Accent) m.groupTop = groupTop
  }
  voices.forEach((v) => v.draw(ctx, stave))
  beams.forEach((b) => b.setContext(ctx).draw())
  tuplets.forEach((tuplet) => tuplet.setContext(ctx).draw())
}

/** Where a line of music was drawn, so the view can scroll it into view. */
export interface DrawnLine {
  top: number
  bottom: number
}

/** Where the playhead line goes for a hit: across the staff, through the hit's noteheads. */
export interface PlayheadMark {
  x: number
  top: number
  bottom: number
}

/** A bar's box on the staff, in the drawing's units: the band the cursor's bar is lit in. */
export interface BarBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * What was drawn: the SVG, where each bar's line is, each bar's box, and where the playhead line
 * goes for a hit at a position (in Played, undefined for a position with nothing struck on the
 * staff; in Written, a hit between written notes is placed between them).
 */
export interface Drawing {
  svg: SVGSVGElement | null
  /** The exercise's lines, drawn or not. */
  lineCount: number
  /** How many whole lines fit in `room` page pixels (at least one). */
  linesFitting: (room: number) => number
  line: (bar: number) => DrawnLine
  lineIndex: (bar: number) => number
  /** On the editing line, the middle of a bar (the last, past the end), in page pixels from the drawing's left; and the bar at such an x. */
  barCentre: (bar: number) => number
  barAt: (x: number) => number
  /** The bar's box, to shade while it plays; none in the Limbs view, kept clear for the rows. */
  barBox: (bar: number) => BarBox | undefined
  playheadMark: (position: PlayPosition) => PlayheadMark | undefined
  /** The Limbs view's counts and hits, which the playhead goes under; null in the other views. */
  limbMarks: SVGGElement | null
}

/** Stave lines the playhead line reaches above the top line and below the bottom line. */
const PLAYHEAD_OVERHANG = 1.5

/** The x of the middle of a note's noteheads. */
const noteCentre = (note: StaveNote) => (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2

/**
 * A written bar's playhead anchors: where each written note or rest starts (a note's x winning over
 * a rest's at the same tick), then the bar's end.
 */
function writtenAnchors(drawings: PartDrawing[], end: PlayheadAnchor): PlayheadAnchor[] {
  const struck = drawings.flatMap(({ drawn }) => drawn).filter((d): d is DrawnEvent & { note: StaveNote } => d.note instanceof StaveNote)
  struck.sort((p, q) => Number(q.event.kind === 'chord') - Number(p.event.kind === 'chord'))
  const atTick = new Map<number, number>()
  for (const { event, note } of struck) if (!atTick.has(event.start)) atTick.set(event.start, noteCentre(note))
  atTick.set(end.tick, end.x)
  return [...atTick].map(([tick, x]) => ({ tick, x })).sort((p, q) => p.tick - q.tick)
}

/** One version of the exercise as drawn: its parts, the parts drawn, and the room they take. */
interface StaffVersion {
  parts: StaffBar[]
  drawnLimbs: Limb[]
  /** The stave line the sticking is printed on. */
  handRow: number
  /** Stave lines left above the stave's top line. */
  spaceAbove: number
}

function staffVersion(parts: StaffBar[], compound: boolean): StaffVersion {
  /** A part is drawn when it has a note or a rest anywhere. */
  const drawnLimbs = (['hands', 'feet'] as const).filter((limb) => parts.some((bar) => bar[limb].some((e) => e.kind !== 'space')))
  // Compound time's eighths have no triplet "3"s to make room for.
  const feetTriplets = !compound && parts.some((bar) => bar.feet.some((e) => e.triplet))
  const handRow = !drawnLimbs.includes('feet') ? HAND_ROW_HANDS : feetTriplets ? HAND_ROW_FEET_TRIPLETS : HAND_ROW_FEET
  const spaceAbove = SPACE_ABOVE_STAVE + (drawnLimbs.includes('hands') ? STEMS_UP_SPACE : 0)
  return { parts, drawnLimbs, handRow, spaceAbove }
}

/**
 * The exercise's line as played and as written (ADR 0016), one and the same when it's played as it's
 * written, as a darbuka exercise always is.
 */
function staffVersions(exercise: Exercise): { played: StaffVersion; written: StaffVersion } {
  if (!isKitExercise(exercise)) {
    const only = staffVersion(darbukaParts(exercise), false)
    return { played: only, written: only }
  }
  const { bars, practice, timeSignature } = exercise
  const { compound } = meter(timeSignature)
  const played = staffVersion(
    staffParts(bars, practice.pattern, {
      swung: swingOn(practice),
      hihatFoot: practice.hihatFoot,
      bassDrum: practice.bassDrum,
      compound,
    }),
    compound,
  )
  return { played, written: playedAsWritten(practice, timeSignature) ? played : staffVersion(staffParts(bars, 'off', { compound }), compound) }
}

/** The notation area the exercise is drawn to fit, in pixels. */
export interface NotationArea {
  width: number
  height: number
  /** A short exercise grows, onto more lines if need be, to fill the area (see `notationFit`). */
  grow?: boolean
  /** On a phone stand, bar indexes from left to right across a single line. */
  standPage?: (number | null)[]
  /** While editing on a phone, every bar on one line, wider than the area (`editLineFit`). */
  editLine?: boolean
}

/** The Limbs view's bars (`limbLanes` of each), and whether its rows are shown or only given room. */
export interface StaffLimbs {
  bars: readonly LimbLanes[]
  shown: boolean
}

/**
 * Draws the whole exercise into `el`, replacing what was there, to fit the area: at its width, and
 * scaled up when the exercise is short enough (the whole SVG is scaled, so hit areas and the
 * playhead line scale with it). Each struck
 * chord carries `data-bar` and `data-beat`, the beat it sits in; each bar number
 * carries `data-loop-bar`, its bar. With no cursor, no beat or bar is highlighted. When the exercise
 * isn't played as written, `shows` picks the version drawn, and each line is laid out to fit either.
 * Given `page` (see `standPages`), only those lines are drawn, each in its slot from the top, and a
 * `null` slot is left empty; the lines keep the size and layout they have in the whole drawing.
 * Given `limbs` (the desktop), each line also has room for the Limbs view's rows under the line as
 * written, shown or not, so switching to it moves nothing either.
 */
export function drawExercise(
  el: HTMLElement,
  exercise: Exercise,
  cursor: Pick<Cursor, 'bar' | 'beat'> | null,
  area: NotationArea,
  shows: NotationShows = 'played',
  page?: (number | null)[],
  limbs?: StaffLimbs,
): Drawing {
  el.replaceChildren()
  const { bars } = exercise
  const kit = isKitExercise(exercise) ? exercise : undefined
  const barMeter = meter(exercise.timeSignature)
  const { compound } = barMeter
  // Each line fits both versions, so switching moves nothing (ADR 0016).
  const { played, written } = staffVersions(exercise)
  const versions = [played, written]
  const { parts, drawnLimbs, handRow } = shows === 'written' ? written : played
  const { standPage, editLine } = area
  // The editing line always has room for everything that can be on it, so an edit doesn't move it.
  const spaceAbove = editLine ? SPACE_ABOVE_STAVE + STEMS_UP_SPACE : Math.max(...versions.map((v) => v.spaceAbove))
  /** The bar number's line above the stave, clear of the hands part's stems. */
  const barNumberLine = spaceAbove - SPACE_ABOVE_STAVE
  const rows = limbRows(limbs?.bars ?? [])
  /** Where the limbs' count starts, below the stave's top line. */
  const limbsTop = (written.handRow - (written.drawnLimbs.includes('feet') ? LIMBS_OVER_FEET_HAND_ROW : LIMBS_OVER_HAND_ROW)) * STAVE_LINE_GAP
  const height = Math.max(
    (spaceAbove + (editLine ? HAND_ROW_FEET_TRIPLETS : Math.max(...versions.map((v) => v.handRow))) + 1) * STAVE_LINE_GAP,
    rows.length ? spaceAbove * STAVE_LINE_GAP + limbsTop + limbsHeight(rows.length) - LIMBS_OVERRUN : 0,
  )
  // A darbuka line has more flags and rests, which crowd its beamed strokes together in a narrow 4/4 bar.
  const least = !kit && barMeter.beats === 4 ? NOTATION_LAYOUT.tripletBarWidth : 0
  const minBarWidth = Math.max(least, ...versions.map((v) => minBarWidthFor(v.parts)))
  const fit = standPage ? standFit : editLine ? editLineFit : notationFit
  const { scale, barsPerLine, barWidth } = fit({ bars: bars.length, ...area, lineHeight: height, minBarWidth })
  const lines = standPage ? 1 : Math.ceil(bars.length / barsPerLine)
  /** The slot a line is drawn in from the top, or -1 if it isn't on the page. */
  const slotOf = (line: number) => standPage ? 0 : page ? page.indexOf(line) : line

  const renderer = new Renderer(el as HTMLDivElement, Renderer.Backends.SVG)
  const width = editLine ? Math.ceil((2 * MARGIN + CLEF_WIDTH + bars.length * barWidth) * scale) : area.width
  renderer.resize(width, Math.ceil(((page ? page.length : lines) * height + STAVE_TOP) * scale))
  const ctx = renderer.getContext()
  ctx.scale(scale, scale)
  const token = tokenIn(el)
  const colour = {
    ink: token('note'),
    staff: token('staff'),
    notationAccent: token('selection'),
    currentBar: token('selection-tint'),
    loopInk: token('loop-ink'),
    loop: token('loop-band'),
    snare: token('snare'),
  }
  const strokeColour: Record<DarbukaStroke, string> = { D: token('note-kick'), T: colour.snare, K: token('hihat') }
  const font = token('font-numbers')
  const stickings = new Map((kit ? sticking(kit) : []).map((n) => [n.noteId, n]))
  // A rudiment's hands are all overrides, and they are the rudiment: none is a changed hand (ADR 0018).
  const markOverrides = !isRudiment(exercise.id)
  /** The last drawn note of each drum, with its line, to tie the next one to. */
  const lastOf = new Map<string, TieEnd>()
  const ties: StaveTie[] = []
  /** Where the playhead line goes for each struck position, by `bar:tick`. */
  const marks = new Map<string, PlayheadMark>()
  /**
   * In Written, each bar's anchors, so a hit the written line has no note for (a ride, a foot, a
   * swung &) is placed between the written notes around it.
   */
  const barAnchors = new Map<number, { anchors: PlayheadAnchor[]; top: number; bottom: number }>()
  const barBoxes: BarBox[] = []
  /** The Limbs view's guides, under the playhead, and its marks, over it. */
  const limbGroups = limbs?.shown && rows.length ? { guides: svgGroup(), marks: svgGroup() } : undefined
  const rowHeight = limbRowHeight(height + LIMBS_OVERRUN - spaceAbove * STAVE_LINE_GAP - limbsTop, rows.length)
  /** In the Limbs view, each bar's steps by their x, for the playhead. */
  const limbXs = new Map<number, number[]>()

  bars.forEach((_, b) => {
    // Keep the original line breaks for ties, even when the next bar appears to the left.
    const line = Math.floor(b / barsPerLine)
    const slot = slotOf(line)
    const column = standPage ? standPage.indexOf(b) : b % barsPerLine
    if (slot < 0 || column < 0) {
      // Off the page: nothing ties across it.
      lastOf.clear()
      return
    }
    const x = MARGIN + (column === 0 ? 0 : CLEF_WIDTH + column * barWidth)
    const w = barWidth + (column === 0 ? CLEF_WIDTH : 0)
    const y = STAVE_TOP + slot * height

    const stave = new Stave(x, y, w, { spaceAboveStaffLn: spaceAbove })
    if (column === 0) stave.addClef('percussion')
    if (b === 0) stave.addTimeSignature(exercise.timeSignature)
    // One line, the middle one, with the barlines, clef and time signature as tall as on five.
    if (!kit) for (const line of [0, 1, 3, 4]) stave.setConfigForLine(line, { visible: false })
    const box = { x, y: stave.getYForLine(-1), width: w, height: stave.getYForLine(5) - stave.getYForLine(-1) }
    barBoxes[b] = box
    if (b === cursor?.bar) {
      ctx.save()
      ctx.setFillStyle(colour.currentBar)
      ctx.fillRect(box.x, box.y, box.width, box.height)
      ctx.restore()
    }
    if (inLoopRange(exercise.practice.loopRange, b)) {
      // A band across the top of each looped bar, behind its number, so the range reads as one strip.
      const bandTop = stave.getYForTopText(barNumberLine) + 3 - LOOP_BAND_HEIGHT + 2
      ctx.save()
      ctx.setFillStyle(colour.loop)
      ctx.fillRect(x, bandTop, w, LOOP_BAND_HEIGHT)
      ctx.restore()
    }
    stave.setContext(ctx).draw()
    drawBarNumber(stave, b, exercise.practice.loopRange, barNumberLine, colour.loopInk, font, scale, !!standPage)

    const drawings = drawnLimbs
      .filter((limb) => parts[b][limb].length)
      .map((limb): PartDrawing => ({ limb, drawn: parts[b][limb].map((event) => ({ event, note: eventNote(event, limb, compound) })) }))
    // The cursor's beat is lit in both parts, which hold the snare row and the kick row.
    for (const { drawn } of drawings) {
      if (b !== cursor?.bar) continue
      for (const { event, note } of drawn) {
        if (Math.floor(event.start / TICKS_PER_BEAT) === cursor.beat) note.setStyle({ fillStyle: colour.notationAccent, strokeStyle: colour.notationAccent })
      }
    }
    drawParts(stave, drawings, barMeter, Math.max(30, x + w - stave.getNoteStartX() - 18))

    const top = stave.getYForLine(-PLAYHEAD_OVERHANG)
    // Leave daylight above the enlarged R/L letters on a phone stand, and the darbuka's larger letters anywhere.
    const bottom = stave.getYForLine(!kit || (standPage && handRow === HAND_ROW_HANDS) ? 5 : 4 + PLAYHEAD_OVERHANG)
    if (shows === 'written') {
      const anchors = writtenAnchors(drawings, { tick: barTicks(barMeter.beats), x: x + w })
      barAnchors.set(b, { anchors, top, bottom })
    }
    const lanes = limbs?.bars[b]
    const layout: LimbsLayout = { rows, top: stave.getYForLine(0) + limbsTop, row: rowHeight }
    /** The steps whose snare hit is printed as its sticking letter. */
    const lettered = new Set<number>()
    if (limbGroups && lanes) {
      const anchors = writtenAnchors(drawings, { tick: barTicks(barMeter.beats), x: x + w })
      const ticks = limbStepTicks(lanes.steps, anchors.map((a) => a.tick), !!kit && swingOn(kit.practice) && !compound)
      limbXs.set(b, ticks.map((tick) => playheadX(anchors, tick)))
      barAnchors.set(b, { anchors, top, bottom: limbsBottom(layout) })
    }
    for (const { drawn } of drawings) {
      for (const { event, note } of drawn) {
        if (event.kind !== 'chord' || !(note instanceof StaveNote)) continue
        for (const tick of event.strikes) marks.set(`${b}:${tick}`, { x: noteCentre(note), top, bottom })
        // Tagged with its beat, so a click on it can move the cursor there.
        const svg = note.getSVGElement()
        svg?.setAttribute('data-bar', String(b))
        svg?.setAttribute('data-beat', String(Math.floor(event.start / TICKS_PER_BEAT)))
        svg?.classList.add('cursor-pointer')
        for (const n of event.notes) {
          const index = keyIndex(event, n.drum)
          const previous = lastOf.get(n.drum)
          if (n.tied && previous) ties.push(...tie(previous, { note, index, line }))
          lastOf.set(n.drum, { note, index, line })
          if (n.stroke) drawStroke(stave, note, n.stroke, stave.getYForLine(handRow), strokeColour[n.stroke], font)
          const noteSticking = n.noteId && !n.tied ? stickings.get(n.noteId) : undefined
          if (!noteSticking) continue
          if (!limbGroups || !lanes) {
            drawSticking(stave, note, noteSticking, stave.getYForLine(handRow), colour.notationAccent, font, markOverrides)
          } else if (noteSticking.shown && noteSticking.row === 'snare') {
            // The rows take the sticking's place, so a hand is printed as its snare hit.
            const step = limbStepAt(lanes.steps, event.start)
            const size = limbLetterSize(rowHeight, n.accent ? 'accent' : 'hit')
            const y = limbRowY(layout, rows.findIndex((row) => row.limb === 'leftHand')) + size * 0.36
            lettered.add(step)
            const hand = drawSticking(stave, note, noteSticking, y, colour.notationAccent, font, markOverrides, { size, colour: colour.snare, ghost: n.ghost })
            for (const text of hand?.querySelectorAll('text') ?? []) {
              text.classList.add('stroke-paper', '[paint-order:stroke]')
              text.style.strokeWidth = String(2 * PAPER_EDGE)
            }
            if (hand) limbGroups.marks.append(hand)
          }
        }
      }
    }
    if (limbGroups && lanes) {
      if (column === 0) drawLimbNames(limbGroups.marks, layout)
      drawLimbBar(limbGroups.guides, limbGroups.marks, layout, lanes, limbXs.get(b)!, compound, lettered)
    }
  })
  const svg = el.querySelector('svg')
  if (limbGroups) {
    svg?.prepend(limbGroups.guides)
    svg?.append(limbGroups.marks)
    svg?.classList.add('overflow-visible')
  }
  ties.forEach((t) => t.setContext(ctx).draw())
  recolour(el, colour.ink)
  for (const lines of el.querySelectorAll('.vf-stave')) lines.setAttribute('stroke', colour.staff)
  for (const barline of el.querySelectorAll('.vf-stavebarline')) barline.setAttribute('fill', colour.staff)

  // In the page's pixels, so scaled.
  const line = (bar: number) => {
    const top = Math.max(0, slotOf(Math.floor(bar / barsPerLine))) * height * scale
    return { top, bottom: top + (height + STAVE_TOP) * scale }
  }
  const playheadMark = ({ bar, tick }: PlayPosition) => {
    const written = barAnchors.get(bar)
    const xs = limbXs.get(bar)
    const lanes = limbs?.bars[bar]
    if (written && xs && lanes) return { x: xs[limbStepAt(lanes.steps, tick)], top: written.top, bottom: written.bottom }
    const mark = marks.get(`${bar}:${tick}`)
    if (mark || !written) return mark
    return { x: playheadX(written.anchors, tick), top: written.top, bottom: written.bottom }
  }
  return {
    svg,
    lineCount: lines,
    linesFitting: (room: number) => Math.max(1, Math.floor((room / scale - STAVE_TOP) / height)),
    line,
    lineIndex: (bar: number) => standPage ? 0 : Math.floor(bar / barsPerLine),
    barCentre: (bar: number) => {
      const { x, width } = barBoxes[Math.min(bar, barBoxes.length - 1)]
      return (x + width / 2) * scale
    },
    barAt: (x: number) => {
      const bar = barBoxes.findIndex((box) => x < (box.x + box.width) * scale)
      return bar < 0 ? barBoxes.length - 1 : bar
    },
    barBox: (bar: number) => (limbGroups ? undefined : barBoxes[bar]),
    playheadMark,
    limbMarks: limbGroups?.marks ?? null,
  }
}

/** An SVG group without the outline VexFlow's drawing gives everything in it. */
function svgGroup(): SVGGElement {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  group.setAttribute('stroke', 'none')
  return group
}

/** A notehead a tie can run from or to: its note, its index in the chord, and its line of staves. */
type TieEnd = { note: StaveNote; index: number; line: number }

/** A tie between two noteheads; one that runs over a line break is drawn as two halves. */
function tie(from: TieEnd, to: TieEnd): StaveTie[] {
  if (from.line === to.line) {
    return [new StaveTie({ firstNote: from.note, lastNote: to.note, firstIndexes: [from.index], lastIndexes: [to.index] })]
  }
  const incoming = new StaveTie({ firstNote: null, lastNote: to.note, firstIndexes: [to.index], lastIndexes: [to.index] })
  // The second half starts back by the clef, not at the note.
  incoming.renderOptions.firstXShift = -12
  return [new StaveTie({ firstNote: from.note, lastNote: null, firstIndexes: [from.index], lastIndexes: [from.index] }), incoming]
}

/**
 * Prints the bar's number above its start, as VexFlow would, in a group tagged with the bar so a
 * click can loop it, on the given text line above the stave. Bars in a set loop range are numbered
 * in bold, in the loop colour. Its clickable box is centred on it and at least `BAR_NUMBER_HIT_MIN`
 * page px each way at the drawing's `scale`; it is invisible, so the notation looks the same.
 */
function drawBarNumber(stave: Stave, bar: number, loopRange: LoopRange | null, line: number, loopInk: string, font: string, scale: number, inset: boolean) {
  const ctx = stave.checkContext()
  const looped = inLoopRange(loopRange, bar)
  const group: SVGGElement = ctx.openGroup('bar-number')
  group.dataset.loopBar = String(bar)
  group.classList.add('cursor-pointer')
  const title = document.createElementNS('http://www.w3.org/2000/svg', 'title')
  title.textContent = `Loop bar ${bar + 1} (Shift+click to extend the loop)`
  group.append(title)
  ctx.save()
  ctx.setFont({ ...stave.fontInfo, family: font, weight: looped ? 'bold' : stave.fontInfo.weight })
  if (looped) ctx.setFillStyle(loopInk)
  const text = String(bar + 1)
  const width = ctx.measureText(text).width
  const height = Number.parseFloat(String(stave.fontInfo.size))
  // On a half-turn the bar to the left is drawn later. Keep its loop band clear of this number.
  const x = stave.getX() + (inset ? 2 : -width / 2)
  const y = stave.getYForTopText(line) + 3
  ctx.fillText(text, x, y)
  const least = BAR_NUMBER_HIT_MIN / scale
  const hitWidth = Math.max(width + 2 * BAR_NUMBER_HIT_PAD, least)
  const hitHeight = Math.max(height + 2 * BAR_NUMBER_HIT_PAD, least)
  ctx.pointerRect(x + width / 2 - hitWidth / 2, y - height / 2 - hitHeight / 2, hitWidth, hitHeight)
  ctx.restore()
  ctx.closeGroup()
}

/** The size of a hand printed under a note. */
const HAND_SIZE = 12
/** The size of a grace note's hand, printed small before its note's. */
const GRACE_HAND_SIZE = 9

/**
 * Prints the shown R, L or K centred under a note, on the baseline `y`, with a flam's or drag's
 * grace hands small and in lower case just before it (`lR`, `llR`). A hand's group is tagged
 * with the note's id so a click can flip it, and with `markOverrides` an override is printed in the notation's
 * accent colour, with a hover hint. A kick's K has nothing to flip. In the Limbs view a hand takes the
 * look of the snare hit it stands for, in parentheses for a ghost note.
 */
function drawSticking(
  stave: Stave,
  note: StaveNote,
  { noteId, shown, override, row, graces }: NoteSticking,
  y: number,
  accent: string,
  font: string,
  markOverrides: boolean,
  { size = HAND_SIZE, colour, ghost = false }: { size?: number; colour?: string; ghost?: boolean } = {},
): SVGGElement | undefined {
  if (!shown) return
  const label = ghost ? `(${shown})` : shown
  const marked = markOverrides && override !== undefined
  const ctx = stave.checkContext()
  const flippable = row === 'snare'
  const group: SVGGElement = ctx.openGroup(flippable ? 'hand' : 'kick')
  if (flippable) {
    group.dataset.noteId = noteId
    group.classList.add('cursor-pointer')
  }
  if (marked) {
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title')
    title.textContent = 'override, click to reset'
    group.append(title)
  }
  ctx.save()
  ctx.setFont(font, size, 'bold')
  if (marked) ctx.setFillStyle(accent)
  else if (colour) ctx.setFillStyle(colour)
  const width = ctx.measureText(label).width
  const x = noteCentre(note) - width / 2
  ctx.fillText(label, x, y)
  if (graces) {
    const small = graces.join('').toLowerCase()
    ctx.setFont(font, GRACE_HAND_SIZE, 'bold')
    ctx.fillText(small, x - ctx.measureText(small).width - 0.5, y)
  }
  // VexFlow's SVG ignores the pointer, so the hand needs its own invisible hit area to be clicked.
  if (flippable) ctx.pointerRect(x - HAND_HIT_PAD, y - size - HAND_HIT_PAD, width + 2 * HAND_HIT_PAD, size + 2 + 2 * HAND_HIT_PAD)
  ctx.restore()
  ctx.closeGroup()
  return group
}

/** The size of a darbuka stroke's letter: a size up from a hand, as it's what is played. */
const STROKE_SIZE = 13

/**
 * Prints a darbuka stroke's letter centred under its note, on the baseline `y`, in the stroke's
 * colour. Screen readers have its name from `StrokesReadout` instead.
 */
function drawStroke(stave: Stave, note: StaveNote, stroke: DarbukaStroke, y: number, colour: string, font: string) {
  const ctx = stave.checkContext()
  const group: SVGGElement = ctx.openGroup('stroke')
  group.setAttribute('aria-hidden', 'true')
  ctx.save()
  ctx.setFont(font, STROKE_SIZE, 'bold')
  ctx.setFillStyle(colour)
  ctx.fillText(stroke, noteCentre(note) - ctx.measureText(stroke).width / 2, y)
  ctx.restore()
  ctx.closeGroup()
}
