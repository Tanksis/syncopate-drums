# 03. Ramp controls and combined runs

**Status:** done (PR #217, 2026-12-15)

**Blocked by:** [02](02-ramp-timing.md)

Let the drummer set a target, follow the current tempo and take over by hand. Use the [same controls](../spec.md#controls) in phone More and the desktop panel.

- [x] Add the Ramp switch, Add, Every and Target. Label units, handle partial input and limits, and explain when Target is too low. Keep the transport on one row with Gap beside Play.
- [x] Show the heard BPM, interval or target state, and Gap phase without moving controls. Keep wheel accessibility values, the visual and clicks per beat in sync across an increase. Check reduced motion and keyboard focus.
- [x] Exercise steppers, wheel, drag, keys and Tap during a ramp. A manual change uses the heard tempo, turns Ramp off and saves the chosen tempo. A lone tap leaves Ramp running.
- [x] Replay the [combined timing example](../spec.md#worked-timing-check). Check that a due increase waits through silence and lands on the next audible downbeat. Check the target hold and restart. Verify device choices survive reload, while run progress and automatic BPM changes do not. Confirm the open exercise is untouched.
- [x] Check light and dark at 390 × 844, 740 × 360, 844 × 390 and 1280 × 800, including the longest labels and 16 beat blocks. Keep Play reachable without closing the desktop panel. Record real-device and by-ear checks separately from simulation.
- [x] Define Ramp in [CONTEXT.md](../../../CONTEXT.md#metronome), update Metronome help, add a Ramp entry to the [Guide](../../call-and-response/issues/03-guide.md) that covers using it with Gap, and mark the build step in [next steps](../../next-steps.md#6-build-the-follow-ups) when shipped.

## Comments

2026-12-15. All 1,366 tests and the build passed. Checked in simulated Chromium, not on a real phone:

- The combined example scheduled clicks at 0, 4.000, 8.000 (130 BPM), 11.692 and 15.385 seconds (135 BPM). The wheel followed, held at the target and returned to 120 on Stop. No control moved during the run.
- The stepper, wheel, drag, keys and repeated taps each took over from the heard tempo and turned Ramp off. A lone tap left it running.
- A reload during a run kept the settings and the saved start. The open exercise was unchanged.
- Light and dark at all four sizes with 16 beat blocks and the longest labels. Done stays in reach in the landscape sheet. With reduced motion, the bounce marks beats without travelling.
- Changing the tempo while stopped leaves Ramp on and only moves the start. The target hint has its own line above the fields, so it is never below the fold.

Still to check by ear and on a real iPhone: see the [device checklist](../../next-steps.md#3-build-console).
