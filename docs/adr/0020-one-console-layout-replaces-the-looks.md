# 20. One Console layout replaces the looks, and notes are edited by selection

Date: 2026-12-11

Status: accepted (the user chose Console on 2026-12-11; docs landed 2026-12-14)

Amended by [ADR 0022](0022-the-phone-opens-on-home.md) for the phone's tabs and the screen it opens on, and by [ADR 0023](0023-one-ground-on-the-phone.md) for the phone's background and sheet.

The user found that the app "still feels like a website" and that it is hard to open it and know what to do. They compared it with Discord and Superior Drummer, apps that feel like software. A review of the live app found three causes: everything shows at once (about 30 controls before a note is played), the accent colour marks every selected option so Play doesn't stand out, and the Warm look (cream, a terracotta accent, a serif display face, rounded pill chips) is now widely recognised as the look of AI-generated sites.

Three directions were mocked up on the design canvas (https://claude.ai/artifact/2fKPUXaPYrG7Z36rKgcRSw): **A. Paper** (after Soundslice and MuseScore: the score is the page, one dark transport strip), **B. Console** (after DAWs and drum software: dark chrome, the score as a white sheet, a transport display, a bar ruler, an inspector) and **C. Hardware** (a drum-machine faceplate). Each was drawn for the desktop, the phone, the stand view and editing. The user chose **B** on 2026-12-11.

## Decisions

### One look, not a choice of looks

ADR 0013 made the visual style a choice of skins over one layout, with Warm and Studio left. Console changes the layout (a transport display in the header, a browser on the left, an inspector on the right, a bar ruler), so it can't be a skin under ADR 0013's rules, and keeping Warm and Studio beside it would mean two layouts to build and test.

So Console is the app's one look. Warm and Studio are removed, and with them the `look` device setting, `data-look`, the look-specific fonts and the ornament tokens. The mode (Auto, Light, Dark) stays: Console has a dark and a light version. Dark is the default (the user, 2026-12-14); a stored mode is kept. This supersedes ADR 0013.

### Practice first, editing as a mode

The app opens ready to play: the notation, the transport and the practice settings, with the grid editor hidden. **Edit** enters editing, where the grid editor and the note inspector appear; **Done editing** leaves it. On the desktop the button is in the row under the sheet (moved from the header on 2026-12-15, where it was hard to find). This replaces the desktop's practice view toggle and the collapsible editor (both are what the layout is now when not editing).

### Notes are edited by selection, not with a tool palette

ADR 0017 chose a tool palette for note marks: hold a tool (Hit, Accent, Flam …), then tap grid positions. It is a mode, and on the phone modes are easy to lose track of.

In Console, a click on an empty grid position adds a hit, and a click on a hit **selects** it. The selected note's details are set in the **inspector** (a sheet on the phone): its hand (Auto, R or L, which is the sticking override), its dynamic (Normal, Accent, Ghost), its grace (None, Flam, Drag), its roll (None, Double, Buzz) and its hold. Dragging still sets a hold. Delete removes the selected note, its hold with it (the user, 2026-12-14). With a note selected, keys set its marks (A accent, G ghost, F flam, D drag, O double, Z buzz, H hand; L already loops bars), so marks can be entered from the keyboard too, which ADR 0017 left for later.

Changed on 2026-12-15 (the user): a click on the hit already selected removes it, and a click on a position a note is held through adds a hit there, shortening the hold, where it used to select the held note. A new note is held to the end of its beat, so the rest of that beat couldn't be clicked in without shortening it first.

The marks themselves (ADR 0017's model, scheduling and notation) don't change. Only the way they are entered does. This supersedes ADR 0017's choice of entry.

## Consequences

- `look` is dropped from the device settings; `deviceSettingsFrom` ignores a stored one. Nothing in an exercise changes, so there is no schema bump.
- The Warm and Studio fonts (Fraunces, DM Sans) go. Console uses Geist and Geist Mono, which the app already ships.
- `practiceView` and `editorCollapsed` are replaced by an `editing` flag, which isn't remembered: the app always opens practising.
- The tool palette and its long-press hand flip are removed. Sticking overrides are set from the inspector's Hand field (and H).
- The header's Mix panel becomes a Mix row of three labelled toggles (Click, Line, Groove) with their volumes. Changed on 2026-12-15 (the user): the row's order is Groove, Click, Line. The darbuka has no groove, and the row ends at the header's right, so with Groove first Click and Line keep their places on both instruments. In the lists under the speaker and in the phone's settings Groove stays last, where leaving it out moves nothing.
- CONTEXT.md gains **Browser**, **Inspector**, **Bar ruler**, **Selected note**, **Editing** and **Stand view**, and loses **Theme** (as a look), **Tool palette** and **Practice view**.
- ADR 0014's shared desktop layout is kept: the header, with the screen switch, is the same on both screens.
