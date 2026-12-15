# 01. The response in the schedule and timeline

**Status:** ready-for-agent

**Blocked by:** none

Play the loop range, then the same bars in silence, on one unbroken clock. Follow the [playback rules](../spec.md#playback-rules). This ticket adds the behavior behind a default-off device setting. Ticket 02 exposes it.

- [ ] Add the setting to `DeviceSettings`, off for new and existing devices. Keep it out of exercises and exports.
- [ ] Carry the turn in `PlayPosition`, so a response bar differs from the same bar of the call. The wrap at the end of the loop range goes from call to response and back. The count-in comes once, before the first call.
- [ ] In the response, schedule the beats so the position keeps moving, and play no line, groove or click. Leave the mutes and volumes alone.
- [ ] Give the playhead no staff hit during the response. Check the first response beat, the call's return and a timeline trimmed in between.
- [ ] Pause and resume in the same turn. Stop and Play start from the call.
- [ ] Turning the setting off, or starting to edit, during a response brings the sound back at the same place in the bar. Editing never adds a response.
- [ ] Test a one-bar loop, bars 3–4, the whole exercise, 6/8, 7/8, swing, each layer muted, and a loop changed in either turn. Many short windows give the same events and times as one long window. With the setting off, the existing schedule is unchanged.
- [ ] Test a call that opens with a flam or drag. Its grace notes sound just before beat 1, at the end of the response, as they do on any repeat.
- [ ] Replay the [kit example](../spec.md#try-it-at-the-kit): at 120 BPM in 4/4, sound from 0 to 2 seconds, none from 2 to 4, and the call again at 4.
