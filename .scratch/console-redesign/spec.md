# Spec: Console redesign

Status: ready-for-agent (drafted from the design canvas on 2026-12-11; open questions settled and tickets triaged on 2026-12-14)

Source: the user's goal on 2026-12-11: the app should feel like software, not a website, be obvious to open and use, and not have the "AI-generated" look. Directions were mocked up on the design canvas https://claude.ai/artifact/2fKPUXaPYrG7Z36rKgcRSw; the user chose **B. Console** (pages "Visual directions" and "B. Console: the rest"). Decisions: [ADR 0020](../../docs/adr/0020-one-console-layout-replaces-the-looks.md). Vocabulary follows [`CONTEXT.md`](../../CONTEXT.md).

## Problem Statement

A drummer who opens Syncopate! sees about 30 controls at once: three columns, the tool palette, the beat cards, the groove, feet and sticking settings. Nothing says where to start. The accent colour marks every selected option (Practice, Click, Count-in, 4/4, Straight, Off, Natural, R), so Play, a faded circle in a corner, is quieter than the settings. A first visit lands on a read-only example, so the first thing a newcomer tries, clicking the grid, does nothing. The header reads like website navigation, and the default Warm look (cream, terracotta, a serif display face, pill chips, soft cards) is now widely seen as the look of AI-built sites. The user still reaches for other apps (Pro Metronome on the phone) because they feel slicker.

## Solution

One layout, **Console**, in dark and light:

- **Header:** the name, the Practice | Metronome switch, Play, a **transport display** (position as bar . beat . sixteenth, tempo, meter or loop) in a mono face on a recessed panel, a **Mix row** (Click, Line, Groove: each a labelled toggle with its volume, Off when muted), and on the right the Edit / Done editing button.
- **Browser** (left): the instrument switch (Drum kit | Darbuka, shown once darbuka exists), **Collections** (Library, Rudiments, Examples, with counts) and the selected collection's folder tree.
- **Desk** (centre): the exercise's name and book, the **bar ruler** (bar numbers, the loop range as a slate-blue brace over a pale band, the bar being edited lit in the selection blue), the score as a white **sheet**, and the **clean runs** as a strip of tempo-and-day chips with today's best lit.
- **Inspector** (right): the practice settings as label-and-value rows in sections (Time, Groove, Sticking, Playback). While editing, its top shows the **selected note** and the bar.
- **Editing:** Edit opens the **bar editor** under the sheet: the bar's beats with the snare and kick rows, the positions (1 e & a), the hands under the hits, a sticking pattern box with Fill bar, and Kicks in the gaps. Click an empty position to add a hit, click a hit to select it, drag right to hold. The selected note's hand, dynamic, grace, roll and hold are set in the inspector; Delete removes it. Play loops the bar being edited.
- **Phone:** a tab bar (Practice, Library, Rudiments, Metronome); the transport display, bar ruler, sheet and Mix row stacked; the transport at the bottom. In editing, the bar is shown as beats 1–2 and 3–4 so every position is a 38 px or larger target, and the selected note's fields come up in a sheet.
- **Stand view:** turning the phone sideways while playing shows **Page**: two bars at a time, large, with the transport display and four beat squares across the top and Stop as the only control. Half-page turns: while bar 2 plays, bar 1's place becomes bar 3. An optional flash on beat 1.
- **First run:** an empty Untitled exercise with four empty bars on the sheet, "Write a line from your book", one **Write bar 1** button that enters editing on bar 1, and the examples one click away. No welcome card.
- **Metronome:** the same header; a large mono tempo with its name, −5 −1 +1 +5 and Tap, a tempo slider 20–300; beats and the subdivision grid; the sound; the beat levels as tall blocks whose fill shows the level, the current beat lit.

Colour has jobs, and nothing else gets one, and every job is one blue: the original selection blue for the selection, the playing note, the playhead, Play and highlights; a greyed slate blue for the loop; and a lighter or deeper step of the same blue per stroke (see Stroke colours). **The selection blue is the strongest, most saturated blue and is drawn as a ring, a glow or the playhead line on a note, never as a note's fill**, so a selected or playing stroke keeps its own stroke colour inside the ring. Selected options are neutral fills. Every colour has a dark-chrome and a light-chrome value; anything drawn on the white sheet uses the light value in both modes.

## User Stories

### Opening the app

1. As a drummer, the app opens on Practice with the notation, Play and the tempo, and no editor, so I can press Play straight away.
2. As a first-time user, I land on an empty exercise that tells me to write a line from my book, with one button that starts bar 1 and the examples a click away.
3. As a drummer, Play is the strongest control on the screen, and nothing else is coloured unless it means something.

### Practising

4. As a drummer, the transport display shows where the playback is (bar, beat, sixteenth), the tempo, and the meter or the loop, in figures that don't jump about.
5. As a drummer, I set the loop by dragging across the bar ruler, and see it as a slate-blue brace.
6. As a drummer, the Mix row shows which layers play and how loud, and one click mutes or unmutes each; a layer that's off says Off.
7. As a drummer, the practice settings are one list of labelled rows in the inspector, and I change one by clicking its value.
8. As a drummer, my clean runs show under the sheet, newest last, with today's lit.

### Editing

9. As a drummer, Edit opens the bar editor and the note inspector, and Done editing closes them; the notation stays where it is.
10. As a drummer, I click an empty position to add a hit, and drag a hit right to hold it.
11. As a drummer, I click a hit to select it, and set its hand, accent or ghost, flam or drag, double or buzz, and hold in the inspector.
12. As a drummer with a note selected, I press A, G, F, D, O or Z to mark it and H to change its hand, Delete to remove it, and the arrow keys to move the selection.
13. As a drummer, I pick the bar to edit on the bar ruler or with the bar's number, and its actions (duplicate, copy, paste over, delete) and its beats' grids are in the inspector's Bar section.
14. As a drummer, I type a sticking pattern and press Fill bar, or press Kicks in the gaps, as now.
15. As a drummer, Play loops the bar I'm editing.

### Phone

16. As a drummer on a phone, the tabs at the bottom take me to Practice, Library, Rudiments and Metronome.
17. As a drummer on a phone, every grid position in the editor is big enough to tap, and the selected note's fields come up in a sheet I can swipe away.
18. As a drummer with the phone on a stand, turning it sideways while playing shows two large bars at a time with the beat and tempo, and Stop.
19. As a drummer reading from the stand, the page turns half at a time, so the bar I'm reading never jumps.

### Look

20. As a drummer, the app is dark by default and has a light version; Auto (follow the device), Light and Dark stay in Appearance.

## Implementation Decisions

### Exercise core (the test seam)

- **Selection:** a `NoteSelection` (bar, row, position) and pure functions on the exercise: `selectAt`, `moveSelection(direction)` (by grid position within the bar, across bars at the ends), `selectionAfterEdit` (the selection follows its note through holds and grid switches, and clears when its note goes).
- **Marks on a selected note:** `withMark(exercise, selection, mark)` and `withHand(exercise, selection, 'auto' | 'R' | 'L')` over the existing mark and sticking-override operations, so the editor and the keys share them.
- **Stand view pages:** `standPages(barCount, playingBar)`: which two bars fill the two slots, turning half a page at a time; one- and two-bar exercises fill the width and never turn.
- **Transport position:** `positionLabel(position, meter)` gives bar . beat . sixteenth (or eighth in compound time).
- **Device settings:** the default mode (`theme`) becomes `dark`. `look` is dropped (a stored one is ignored). `practiceView` and `editorCollapsed` are dropped; `editing` isn't stored. `standFlash: boolean` (default on) is added.

### App

- `src/styles/index.css`: Console's tokens for dark and light replace Studio's and Warm's; no `data-look`. Geist and Geist Mono only.
- New components: `Header` (screen switch, Play, `TransportDisplay`, `MixRow`, edit button), `Browser` (replaces `LibrarySidebar`), `BarRuler`, `Inspector` (replaces `SettingsSidebar`), `BarEditor` (replaces the beat cards and `ToolPalette`), `NoteInspector`, `StandView`, `FirstRun` (replaces `WelcomeCard`).
- The notation keeps its white sheet in both modes.
- The phone layout keeps its own components; the selected note's sheet uses the existing `Sheet`.
- Stand view shows when the phone is landscape and playing, on the Practice screen.

## Testing Decisions

- The core is unit-tested: the selection functions, `withMark` and `withHand` through a selection, `standPages` (4, 5, 8, 1 and 2 bars, the last page), `positionLabel` in simple and compound time, and `deviceSettingsFrom` dropping the old fields.
- The screens are checked in the browser at 1440 × 900, 1024 × 768, 390 × 844 and 844 × 390, dark and light, against the canvas.
- A fresh-eyes check with two or three drummers on first run (from the launch list) is left to the user.

### Added 14 December, after Darbuka Companion

- **Tempo presets** (ticket 15): Slow (80% of Normal), Normal and Goal (best clean run plus 4) on every exercise, one tap each.
- **Pattern strips** (ticket 16): each exercise's rhythm as a small strip in the browser and as cards in the phone library.
- **The phone's practice screen does one job** (ticket 12): name, Written | Played, the sheet, Click / Play / Loop, the presets.

- **Limbs view, desktop only** (ticket 17): a third pill beside Written and Played; one row of boxes per limb under the written bar. No Limbs view on the phone.
- **Stroke colours** (from the revised, one-blue `/impeccable` colour pass of 14 December, approved by the user on 2026-12-14 on the canvas), one per stroke everywhere in the app (grid boxes, strips, the editor, captions, the Limbs view), all steps of the selection blue's hue, given as dark chrome / light chrome: dum deep blue `#4074b8` / `#06285c`, tek mid blue `#6e97cf` / `#164182`, ka ice blue `#c9ddf7` / `#5577ab`. The kit uses the same three for kick, snare and hi-hat, plus ride light blue `#9bbae3` / `#325b9c`. With one hue, lightness tells them apart: they step from deep to pale as the drum goes from low to high (kick, snare, ride, hi-hat), about 13 L* a step in dark and 11 in light, which colour-blind drummers see the same way. The secondary cues stay: each drum keeps its own labelled row or position, soft strokes are outlined boxes in the same colour, and dums are tall in the strips. The selection blue `#58a6ff` / `#1f6feb` is the selection, the playing note, the playhead and Play, always as a ring, glow or line; the slate blue `#b2bfd0` / `#596d8c` is the loop, a brace and pale band in the bar ruler only. On the white sheet, use the light values in both modes.

## Out of Scope

- Darbuka mode: its own spec. The browser keeps a place for the instrument switch, hidden until then.
- The metronome trainer drawn on the canvas (Gap: play some bars, mute some; Ramp: raise the tempo every few bars): its own spec. The [played call and response](../call-and-response/spec.md) belongs on Practice.
- MIDI input and timing feedback.
- A desktop app wrapper.

## Further Notes

- Settled by the user on 2026-12-14:
  - **Dark is the default mode**, not Auto. A new device (nothing stored) opens dark; a stored Auto, Light or Dark is kept. Ticket 01.
  - **Delete on a held note removes the whole note**, its hold with it. To shorten a hold, use the Hold field or drag. Ticket 09.
  - **The desktop sheet turns half a page at a time only when the exercise doesn't fit.** When every bar fits, the sheet shows them all and never turns, as now. When it doesn't, it turns like the stand view: while the last shown line plays, the first line's place takes the next bars, so the line being read never jumps. Ticket 04, using `standPages`' rule (ticket 13).
- The canvas's notation is hand-drawn; the build keeps VexFlow.
- The first-pass mockups (page "First pass: layout") used the Warm look and are superseded, but their layout ideas (practice first, edit as a mode, the stand view) carried into Console.
