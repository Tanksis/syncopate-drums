# 01. The response in the schedule and timeline

**Status:** done (merged in PR #208, 2026-12-15)

**Blocked by:** none

Play the loop range, then the same bars in silence, on one unbroken clock. Follow the [playback rules](../spec.md#playback-rules). This ticket adds the behavior behind a default-off device setting. Ticket 02 exposes it.

- [x] Add the setting to `DeviceSettings`, off for new and existing devices. Keep it out of exercises and exports.
- [x] Carry the turn in `PlayPosition`, so a response bar differs from the same bar of the call. The wrap at the end of the loop range goes from call to response and back. The count-in comes once, before the first call.
- [x] In the response, schedule the beats so the position keeps moving, and play no line, groove or click. Leave the mutes and volumes alone.
- [x] Give the playhead no staff hit during the response. Check the first response beat, the call's return and a timeline trimmed in between.
- [x] Pause and resume in the same turn. Stop and Play start from the call.
- [x] Turning the setting off, or starting to edit, during a response brings the sound back at the same place in the bar. Editing never adds a response.
- [x] Test a one-bar loop, bars 3–4, the whole exercise, 6/8, 7/8, swing, each layer muted, and a loop changed in either turn. Many short windows give the same events and times as one long window. With the setting off, the existing schedule is unchanged.
- [x] Test a call that opens with a flam or drag. Its grace notes sound just before beat 1, at the end of the response, as they do on any repeat.
- [x] Replay the [kit example](../spec.md#try-it-at-the-kit): at 120 BPM in 4/4, sound from 0 to 2 seconds, none from 2 to 4, and the call again at 4.
- [ ] By ear, left to the user: the kit example, once ticket 02 adds the control

## Comments

Exercises have no 7/8, so the tests cover the five time signatures they do have (4/4, 3/4, 2/4, 6/8 and 12/8).

The spec didn't settle two things, so these were chosen here. When the loop changes and playback is already past its new end, it jumps to the new range's call in either turn, so a range is always heard before it's answered. A double held past the end of the loop loses its second stroke while the setting is on, as it would sound in the response.

For 02: the setting is `callAndResponse`, and the turn is `position.response` on the playhead. `useHeardPosition` compares only bar and tick, as `useBeatCount` does, so it misses a change of turn too.
