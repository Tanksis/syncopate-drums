# 02: The header: transport display and Mix row

**What to build:** one desktop header for both screens: the name, the Practice | Metronome switch, Play, the **transport display** and the **Mix row**, with the Edit button at the right on Practice (ticket 04).

- The transport display is a recessed panel in Geist Mono with small labels over the figures: POSITION (bar . beat . sixteenth, from `positionLabel`), TEMPO (the BPM with two decimals), and METER, or LOOP while a loop range is set. The figures are tabular so nothing shifts as they change.
- The Mix row replaces the header's Mix panel: three toggles, Click, Line and Groove, each with a dot that is lit when the layer plays and its volume as a percentage, or Off. A click toggles the mute; the volume is set by dragging on the toggle or from a small popover (builder's call).
- The Practice screen's own transport bar over the notation goes; its tempo controls move to the inspector's Playback section (ticket 05).

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `positionLabel` in the core, tested in 4/4, 3/4 and 6/8
- [ ] Header with the switch, Play, transport display and Mix row
- [ ] The Mix panel removed; mutes and volumes unchanged in the store
- [ ] Space still plays and stops; the keyboard help lists the header's controls
