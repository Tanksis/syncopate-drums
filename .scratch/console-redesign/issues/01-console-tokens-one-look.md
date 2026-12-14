# 01: Console's tokens, and one look

**What to build:** Console's colours for dark and light replace Studio's and Warm's in `src/styles/index.css` (ADR 0020). The `look` device setting, `data-look`, the Appearance theme picker, the ornament tokens and the Fraunces and DM Sans packages go. The mode (Auto, Light, Dark) stays.

- Dark: ground `#17181b`, panels `#1f2024`, dividers `#2e3035`, text `#e8e9eb`, muted `#8d929b`, recessed display `#0d0e10`, selection, playing note, playhead and Play `#f85da5` (rose; Play's icon is the ground colour on it), loop `#faab35` (amber), strokes: kick and dum `#ed5350`, snare and tek `#6d8af3`, hi-hat and ka `#c3f260`, ride `#5cc6b9`.
- Light: ground `#eceef1`, panels `#ffffff`, dividers `#d9dce1`, text `#16181c`, muted `#5d636d`, display `#f4f5f7`, selection, playing note, playhead and Play `#b8196f` (white icon on it), loop `#a0600b`, strokes: kick and dum `#900f21`, snare and tek `#2e49b2`, hi-hat and ka `#6e7e01`, ride `#007974`.
- The sheet the notation sits on is white in both. Anything coloured on the sheet (the playing note, captions) uses the light values in both modes.
- Selected options are neutral fills (a lighter panel in dark, a grey in light), never the selection colour.
- Corners 4–6 px, no pills. Hairline borders, no card shadows.
- Check every token pair for WCAG AA, as the current tokens are.
- **Dark is the default mode** (decided 2026-12-14): with nothing stored, the app and the inline script in `index.html` draw dark. A stored Auto, Light or Dark is kept.

**Colours:** the accent and stroke colours above come from the `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), awaiting the user's approval on the canvas ("Proposed palette" boards). Checked: every stroke, selection and loop value is at least 4.5:1 on its panel (dark `#1f2024`, light `#ffffff`, so also on the sheet) and at least 3:1 on its ground; the strokes stay apart under simulated deuteranopia and protanopia (smallest CIEDE2000 difference 15.6, against 9.4 for the old set). Soft strokes are outlined in the stroke colour.

**Blocked by:** the user approving the new palette on the canvas (the `/impeccable` pass is done)

**Status:** ready-for-agent

- [ ] Dark and light tokens in `index.css`, `data-look` removed
- [ ] `deviceSettingsFrom` ignores a stored `look`; test
- [ ] Default mode is Dark (settings default and `index.html`); test
- [ ] Appearance loses the theme picker and keeps the mode
- [ ] Fraunces and DM Sans removed from `package.json`; the licence check passes
- [x] ADR 0013 marked superseded by 0020 (done with the docs, #179); CONTEXT.md loses **Theme** as a look
