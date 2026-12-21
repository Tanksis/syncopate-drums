# 02: Volumes that open on a click

**The owner, 21 December 2026**, on ticket 01's panel: "it feels very weird to use from a UX perspective", then "Its more the 'feel' of it, hovering openeing it, then it delaying disappearing after my mouse moves awasy".

**Status:** done

**Depends on:** 01

- [x] Pointing at a button opens nothing
- [x] A speaker before the row, in place of its "Mix" label, opens every layer's volume at once, each under its own button
- [x] The panel stays while the pointer is elsewhere, and goes at once on the speaker again, `Esc` or a press outside
- [x] A click on a layer still mutes it, with the panel open or closed
- [x] The faders stand up, as the wheel and the arrow keys go, with a mark at 100% that a drag catches on
- [x] A percentage still being typed is kept when the panel closes
- [x] Under 1280 px wide, where the row has no percentages, the wheel and arrow keys on a button work only while the panel is open
- [x] Nothing in the header moves
- [x] Tried by the owner

Checked in Chrome with a real mouse, at 1200, 1280 and 1440 px wide. Not tried in Safari.

![The volumes, open](../mix-fader.png)
