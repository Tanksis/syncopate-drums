# 01: Console's tokens, and one look

**What to build:** Console's colours for dark and light replace Studio's and Warm's in `src/styles/index.css` (ADR 0020). The `look` device setting, `data-look`, the Appearance theme picker, the ornament tokens and the Fraunces and DM Sans packages go. The mode (Auto, Light, Dark) stays.

- Dark: ground `#17181b`, panels `#1f2024`, dividers `#2e3035`, text `#e8e9eb`, muted `#8d929b`, recessed display `#0d0e10`, selection and playing note `#58a6ff`, loop `#f2b33d`, kick `#c99be0`.
- Light: ground `#eceef1`, panels `#ffffff`, dividers `#d9dce1`, text `#16181c`, muted `#5d636d`, display `#f4f5f7`, selection `#1f6feb`, loop `#b7791f`.
- The sheet the notation sits on is white in both.
- Selected options are neutral fills (a lighter panel in dark, a grey in light), never the selection colour.
- Corners 4–6 px, no pills. Hairline borders, no card shadows.
- Check every token pair for WCAG AA, as the current tokens are.
- **Dark is the default mode** (decided 2026-12-14): with nothing stored, the app and the inline script in `index.html` draw dark. A stored Auto, Light or Dark is kept.

**Colours:** the accent and stroke colours are provisional. Take them from the `/impeccable` pass (`.scratch/next-steps.md` step 2), not from the canvas or the spec as it stands.

**Blocked by:** the `/impeccable` colour pass, and the user approving the new palette on the canvas

**Status:** ready-for-agent

- [ ] Dark and light tokens in `index.css`, `data-look` removed
- [ ] `deviceSettingsFrom` ignores a stored `look`; test
- [ ] Default mode is Dark (settings default and `index.html`); test
- [ ] Appearance loses the theme picker and keeps the mode
- [ ] Fraunces and DM Sans removed from `package.json`; the licence check passes
- [x] ADR 0013 marked superseded by 0020 (done with the docs, #179); CONTEXT.md loses **Theme** as a look
