# 03. Ramp controls and combined runs

**Status:** needs-info

The Ramp controls and playback checks depend on whether Gap can run alongside Ramp and when the tempo changes. See [open question](../spec.md#choice-to-review-before-building).

**Blocked by:** [02](02-ramp-timing.md)

Let the drummer set a target, follow the current tempo and take over by hand. Use the [same controls](../spec.md#controls) in phone More and the desktop panel.

- [ ] Add the Ramp switch, Add, Every and Target. Label units, handle partial input and limits, and explain when Target is too low. Keep the transport on one row with Gap beside Play.
- [ ] Show the heard BPM, interval or target state, and Gap phase without moving controls. Keep wheel accessibility values, the visual and clicks per beat in sync across an increase. Check reduced motion and keyboard focus.
- [ ] Exercise steppers, wheel, drag, keys and Tap during a ramp. A manual change uses the heard tempo, turns Ramp off and saves the chosen tempo. A lone tap leaves Ramp running.
- [ ] Replay the [combined timing example](../spec.md#worked-timing-check). Check the silent increase, the next audible downbeat, target hold and restart. Verify device choices survive reload, while run progress and automatic BPM changes do not. Confirm the open exercise is untouched.
- [ ] Check light and dark at 390 × 844, 740 × 360, 844 × 390 and 1280 × 800, including the longest labels and 16 beat blocks. Keep Play reachable without closing the desktop panel. Record real-device and by-ear checks separately from simulation.
- [ ] Define Ramp in [CONTEXT.md](../../../CONTEXT.md#metronome), update Metronome help and mark the build step in [next steps](../../next-steps.md#6-build-the-follow-ups) when shipped.
