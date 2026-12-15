# 02. The control and whose turn it is

**Status:** ready-for-agent

**Blocked by:** [01](01-response-timing.md)

Let the drummer turn on Call and response and see from the stool whose turn it is. Follow the [playback rules](../spec.md#playback-rules).

- [ ] Add a Call and response row after Loop in the desktop inspector's Playback section, and a switch in the phone's settings. Both show the same setting and work by keyboard and touch.
- [ ] Show “Listen” or “Your turn” while playing on desktop, phone and Stand view, large enough to read from the stool. Change it with the sound heard, not the sound scheduled. Show the count-in as now.
- [ ] Reserve the label's room. Turning the setting on, pressing Play and changing turns must not move the notation. Measure bar positions before and after.
- [ ] Update the label when the bar and beat repeat, as in a one-bar loop in 1/4. `useBeatCount` compares only those today.
- [ ] Show the turn when the Beat count is off. Announce it to screen readers at most once per turn.
- [ ] Keep the turn through rotation into and out of Stand view. Page turns follow the response as they do the call.
- [ ] Check library exercises, an example and a rudiment, in light and dark at 390 × 844, 844 × 390 and 1280 × 800. Record real-device and by-ear checks separately from simulation.
- [ ] Define Call and response in [CONTEXT.md](../../../CONTEXT.md), and add it to Help's Words. The fuller explanation is [03](03-guide.md), which completes the build step in [next steps](../../next-steps.md#6-build-the-follow-ups).
