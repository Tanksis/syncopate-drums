# Call and response on Practice

Ready to build · 15 December 2026

The app plays a bar of the open exercise. The drummer plays it back in the next bar while the app stays silent. Repeat without adding an empty bar to the exercise. This is the call and response for the [jazz-comping video](../next-steps.md#7-last-the-linkedin-video).

## Try it at the kit

Open one bar of jazz comping in 4/4 at 120 BPM. Choose the ride pattern and hi-hat foot on 2 and 4. Leave Line and Groove audible, mute Click and turn on Call and response. Press Play. Measure from the first downbeat after any count-in.

| Time | Turn | What happens |
| --- | --- | --- |
| 0–2 s | Listen | Hear the exercise with the ride and hi-hat foot. |
| 2–4 s | Your turn | Play back the phrase. The app plays no line, groove or click. |
| 4 s | Listen | The same call returns on beat 1 with the original mix. |

## Playback rules

- Start with Call and response off. Remember it on the device, like Count-in. Offer it beside Loop in the desktop Playback inspector and the phone’s Practice settings. Keep the normal Play and Stop controls.
- Use the exercise’s tempo, meter, swing, note marks and Mix for the call. Count in once if enabled. During the response, silence all three layers even if Click is on. Preserve the drummer’s mute and volume choices.
- Keep the notation visible. Show “Listen” or “Your turn” on desktop, phone and Stand view. Keep the beat count, bar shading and page turns moving through the response. Hide the playhead line, which would otherwise stay on the call's last hit. Rotation preserves the turn. Pause resumes in the same turn. Stop resets to the call.
- Turning it on while playing makes the current pass the call. Turning it off during a response brings the sound back at once, at the same place in the bar. Starting to edit does the same.
- Use the same playback rules for library exercises, examples and rudiments. Leave the exercise, its export and the standalone [Metronome](../metronome-trainer/spec.md) unchanged. Editing still previews the current bar.
- Keep the turn in the [exercise schedule](../../src/core/schedule.ts) and [playback timeline](../../src/core/timeline.ts). The same bar and beat occur twice, so the position alone cannot identify whose turn it is. Test across scheduling windows and use the audio clock to change the label.

## Longer exercises

Settled 15 December 2026. The response is as long as the loop range. With no loop set, that is the whole exercise. Selecting bars 3–4 would play 3 and 4, leave two bars for the response, then return to 3. Selecting a single bar gives the video example.

Changing the loop while playing follows the existing rule in both turns: it applies at the next wrap, or at once from a bar already past its end.

## Guide

The app explains what Call and response is for and how to practise with it, in a Guide section of Help that the control links to. Gap and Ramp add their own entries when they are built.

## Scope

Separate call and response lengths, alternating one bar at a time, a click during the response, and recording or judging the answer remain separate work.

## Build order

1. [The response in the schedule and timeline](issues/01-response-timing.md)
2. [The control and whose turn it is](issues/02-turn-controls.md)
3. [The guide, starting with Call and response](issues/03-guide.md)
