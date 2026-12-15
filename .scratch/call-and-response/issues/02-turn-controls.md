# 02. The control and whose turn it is

**Status:** done (merged in PR #212, 2026-12-15)

**Blocked by:** [01](01-response-timing.md)

Let the drummer turn on Call and response and see from the stool whose turn it is. Follow the [playback rules](../spec.md#playback-rules).

- [x] Add a Call and response row after Loop in the desktop inspector's Playback section, and a switch in the phone's settings. Both show the same setting and work by keyboard and touch.
- [x] Show “Listen” or “Your turn” while playing on desktop, phone and Stand view, large enough to read from the stool. Change it with the sound heard, not the sound scheduled. Show the count-in as now.
- [x] Reserve the label's room. Turning the setting on, pressing Play and changing turns must not move the notation. Measure bar positions before and after.
- [x] Update the label when the bar and beat repeat, as in a one-bar loop in 1/4. `useBeatCount` compares only those today.
- [x] Show the turn when the Beat count is off. Announce it to screen readers at most once per turn.
- [x] Keep the turn through rotation into and out of Stand view. Page turns follow the response as they do the call.
- [x] Check library exercises, an example and a rudiment, in light and dark at 390 × 844, 844 × 390 and 1280 × 800. Record real-device and by-ear checks separately from simulation.
- [x] Define Call and response in [CONTEXT.md](../../../CONTEXT.md), and add it to Help's Words. The fuller explanation is [03](03-guide.md), which completes the build step in [next steps](../../next-steps.md#6-build-the-follow-ups).
- [ ] Left to the user: by ear at the kit, the label read from the stool, a real iPhone, and a real screen reader

## Comments

The browser checks are simulated, in Chromium, and listed in PR #212. Portrait scrolling through a long exercise wasn't measured; it follows the bar heard, whichever the turn. Exercises have no 1/4, so a unit test covers a bar and beat that repeat with the turn changed.

The phone has the same toggle button as Count-in rather than a track-and-knob switch, so the two match. While paused the label is hidden, like the beat count.
