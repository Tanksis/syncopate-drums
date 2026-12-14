# 01: Console's tokens, and one look

**What to build:** Console's colours for dark and light replace Studio's and Warm's in `src/styles/index.css` (ADR 0020). The `look` device setting, `data-look`, the Appearance theme picker, the ornament tokens and the Fraunces and DM Sans packages go. The mode (Auto, Light, Dark) stays.

- Dark: ground `#17181b`, panels `#1f2024`, dividers `#2e3035`, text `#e8e9eb`, muted `#8d929b`, recessed display `#0d0e10`, selection, playing note, playhead and Play `#58a6ff` (the original blue; Play's icon is the display colour on it), loop `#b2bfd0` (slate blue), strokes: kick and dum `#4074b8`, snare and tek `#6e97cf`, ride `#9bbae3`, hi-hat and ka `#c9ddf7`.
- Light: ground `#eceef1`, panels `#ffffff`, dividers `#d9dce1`, text `#16181c`, muted `#5d636d`, display `#f4f5f7`, selection, playing note, playhead and Play `#1f6feb` (white icon on it), loop `#596d8c`, strokes: kick and dum `#06285c`, snare and tek `#164182`, ride `#325b9c`, hi-hat and ka `#5577ab`.
- The sheet the notation sits on is white in both. Anything coloured on the sheet (the playing note, captions) uses the light values in both modes.
- Selected options are neutral fills (a lighter panel in dark, a grey in light), never the selection colour.
- Every colour is the one blue hue (OKLCH hue about 256 in dark, 259 in light): the strokes are lightness steps of it, the loop a low-chroma slate. The selection blue is the most saturated and is drawn on notes as a ring, glow or playhead line, never as the note's fill.
- Corners 4–6 px, no pills. Hairline borders, no card shadows.
- Check every token pair for WCAG AA, as the current tokens are.
- **Dark is the default mode** (decided 2026-12-14): with nothing stored, the app and the inline script in `index.html` draw dark. A stored Auto, Light or Dark is kept.

**Colours:** the accent and stroke colours above come from the revised, one-blue `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), approved by the user on 2026-12-14 on the canvas ("Proposed palette, revised (14 Dec): one blue" boards). Checked: every value is at least 3:1 on its ground (dark `#17181b`, light `#eceef1`) and its panel. Text may use every value except the dark kick blue `#4074b8` (3.4:1 on the panel, marks only); the light selection `#1f6feb` and light ice blue `#5577ab` reach 4.5:1 on the panel and the sheet but not on the ground, so they carry text only there. The strokes are separated by lightness (about 13 L* a step in dark, 11 in light; CIEDE2000 between neighbours 9.9 to 12.7 in dark, 8.7 to 10.2 in light, about the same under simulated deuteranopia, protanopia and tritanopia). Soft strokes are outlined in the stroke colour.

**Blocked by:** none (palette approved 2026-12-14)

**Status:** done

- [x] Dark and light tokens in `index.css`, `data-look` removed
- [x] `deviceSettingsFrom` ignores a stored `look`; test
- [x] Default mode is Dark (settings default and `index.html`); test
- [x] Appearance loses the theme picker and keeps the mode
- [x] Fraunces and DM Sans removed from `package.json`; the licence check passes
- [x] ADR 0013 marked superseded by 0020 (done with the docs, #179); CONTEXT.md loses **Theme** as a look

## Comments

- The colours are plain custom properties (`--ink`, `--selection`…) that the Tailwind utilities read where they are drawn (`@theme inline`). The sheet (`data-sheet`: the notation card on the desktop, the notation view and the welcome overlay on the phone) sets the light values on itself, so the notation and everything on it (its Play button, the Played/Written switch, the beat count, the welcome card) draws in the light colours in both modes; `staff.ts` reads the tokens from its own element.
- New tokens: `display` (recessed display), `select` (the neutral selected fill), `selection` (alias of `accent`), the strokes `kick`, `snare`, `ride`, `hihat`, and the loop as `loop` (the slate), `loop-band` (its pale band) and `loop-ink`. `loop-line` is gone (now `loop`) and the old `loop` fill is `loop-band`.
- `npm run check-contrast` (scripts/check-contrast.mjs, also in CI) checks 136 pairs from index.css. Two pairs are held to 3:1, not 4.5:1, and are noted in the script: the selection blue on the current bar's pale wash (`selection-tint`, 4.1:1 in light; the playing note there is a mark), and, as the ticket says, the light selection blue and hi-hat blue on the ground. The neutral selected fill carries ink only (mute on it is under 4.5:1 in dark), so menus now hover with `bg-hover`, not `bg-select`.
- Neutral selected states (not the selection blue): Segmented, the screen switch and tab bars, the settings tabs on the phone, Click/Count-in when on, Practice view when pressed, an expanded header button, the rhythm sheet's subdivision, the library's tab. Switches fill with the ink when on. `primary` buttons are a neutral raised fill (Play is the only control filled with the blue). The open exercise in the list and the example notice's flash use the pale selection wash with ink text.
- Pills and round buttons became 4–6px corners (chips, toggles, steppers, Play, the bar tabs' +); dots, beat discs and the metronome dial stay round. Card shadows are gone (the notation card, Play, the welcome card); menus, popovers, dialogs and the phone sheets keep a popover shadow.
- Geist and Geist Mono are imported once in `main.tsx` (previously lazily per look). The stale `syncopate-look` key is removed from localStorage when the settings load. Help had no text about looks or themes (only a code comment, updated).
- Left for later tickets: the layout itself (header display, browser, inspector, bar ruler), the stroke colours in the grid and the notation (tokens exist; only the kick row's discs use `kick` today), and the tool palette (ticket for selection editing).
