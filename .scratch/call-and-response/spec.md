# Call and response on Practice

Draft for review · 15 December 2026

The app plays a bar of the open exercise. The drummer plays it back in the next bar while the app stays silent. Repeat without adding an empty bar to the exercise. This is the call and response for the [jazz-comping video](../next-steps.md#7-last-the-linkedin-video).

## Try it at the kit

Open one bar of jazz comping in 4/4 at 120 BPM. Choose the ride pattern and hi-hat foot on 2 and 4. Leave Line and Groove audible, mute Click and turn on Call and response. Press Play. Measure from the first downbeat after any count-in.

| Time | Turn | What happens |
| --- | --- | --- |
| 0–2 s | Listen | Hear the exercise with the ride and hi-hat foot. |
| 2–4 s | Your turn | Play back the phrase. The app plays no line, groove or click. |
| 4 s | Listen | The same call returns on beat 1 with the original mix. |

## Proposed playback rules

- Start with Call and response off. Offer it beside Loop in the desktop Playback inspector and the phone’s Practice settings. Keep the normal Play and Stop controls.
- Use the exercise’s tempo, meter, swing, note marks and Mix for the call. Count in once if enabled. During the response, silence all three layers even if Click is on. Preserve the drummer’s mute and volume choices.
- Keep the notation visible. Show “Listen” or “Your turn” on desktop, phone and Stand view. Keep the beat count moving through the response without highlighting a stale hit. Rotation preserves the turn. Pause resumes in the same turn. Stop resets to the call.
- Use the same playback rules for library exercises, examples and rudiments. Leave the exercise, its export and the standalone [Metronome](../metronome-trainer/spec.md) unchanged. Editing still previews the current bar.
- Keep the turn in the [exercise schedule](../../src/core/schedule.ts) and [playback timeline](../../src/core/timeline.ts). The same bar and beat occur twice, so the position alone cannot identify whose turn it is. Test across scheduling windows and use the audio clock to change the label.

## Longer exercises

The proposed rule gives the drummer as many bars to answer as the selected loop takes to play. With no selection, use the whole exercise. Selecting bars 3–4 would play 3 and 4, leave two bars for the response, then return to 3. Selecting a single bar gives the video example.
