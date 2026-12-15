# 01. Gap on the Metronome

**Status:** done (PR #215, 2026-12-15)

**Blocked by:** none

Let a drummer keep time through silent bars and check the next audible downbeat. Follow the [trainer spec](../spec.md#controls) for defaults, controls and live edits.

- [x] Add validated per-device Gap settings. Existing devices start with Gap off and one bar on, one off. Keep the settings across reloads and restart the cycle on Play.
- [x] Silence every scheduled click in the gap, including accents and clicks between beats. Preserve positions for the visuals, all configured levels and the volume. Use the existing click engine. Leave Practice playback and its Mix unchanged.
- [x] Add the Gap toggle beside Play and the linked controls in phone More and the desktop panel. Show the heard phase and bar. Keep the controls accessible by touch and keyboard.
- [x] Changing Gap while playing follows the [boundary rules](../spec.md#while-playing). Stop, meter changes, rotation, screen changes and starting an exercise follow the spec.
- [x] Test 1 on / 1 off, 2 on / 3 off, 1/4, 6/8, 7/8 and 16/16. Cover all clicks-per-beat options, an all-Off bar, a split window, repeated cycles and malformed storage. With Gap off, the existing schedule is unchanged.
- [x] Check portrait, landscape and desktop. At 120 BPM in 4/4, hear downbeats at 0 and 4 seconds with no clicks from 2 up to 4 seconds. Confirm Bounce, Ring, Flash and Off retain their behavior.
- [x] Define Gap in [CONTEXT.md](../../../CONTEXT.md#metronome) and update Metronome help. Add a Gap entry to the [Guide](../../call-and-response/issues/03-guide.md), linked from its controls: what it is for, how to use it and an exercise to try. If the Guide is not built yet, build its section here.

## Comments

- Verified in Chromium with keyboard and simulated touch at 390 × 844, 844 × 390 and 1280 × 800. Checked rotation during a silent phase, opening and closing More and its Guide entry, switching screens, stop and restart, starting Practice, and saved settings after reload.
- At 120 BPM in 4/4 with one click per beat, a browser AudioWorklet measured click onsets at 0, 0.50002, 1.00002, 1.50002 and 4 seconds. Bounce, Ring, Flash and Off kept their behavior through silence. Physical iPhone and kit listening checks remain on the device checklist.
