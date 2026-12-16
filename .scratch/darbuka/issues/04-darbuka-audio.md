# 04. Hear the recorded strokes through the shared player

**Status:** done (on `feature/darbuka-mode`, PR #223, 2026-12-15)

**Blocked by:** [03](03-rhythms-and-schedule.md)

Use the three [verified FreePats recordings](../samples.md) in the existing [engine](../../../src/features/playback/engine.ts). Keep the kit and the Metronome independent of the new assets.

## RED

- [x] Start a D/T/K exercise through the transport with a controlled audio clock and distinguishable test buffers. Check the three sounds start once each at their scheduled times through Line. Muting Line leaves Click audible. A hold starts no second sound. (The engine has no tests yet. Stub `AudioContext`, `Worker` and `fetch`.)

## Scope and acceptance

- [x] Ship `dum.wav`, `tek.wav`, `ka.wav` and `CREDITS.txt` together under `public/darbuka/`, copied unchanged with `git checkout 536a59a -- public/darbuka`. Check the production build serves each asset from the app’s base path. Preserve the [CC0 provenance](../samples.md) and identify Ka as a second tak take with undocumented playing hand.
- [x] Load the darbuka's recordings apart from the kit's. Today every start, the Metronome's included, waits for one shared load, so a missing darbuka file added there would silence the whole app. Darbuka playback waits only for its own three.
- [x] Use the shared Web Audio context, lookahead, transport cancellation and gain controls. Keep decoded recordings when the context is replaced. Keep the click, count-in, independent mutes and Line volume working. Neither lead changes nor Groove volume change the timbres.
- [x] Set the strokes' level against the click and the kit's Line by measuring, as the engine's comments do for the kick and ride. The final balance is by ear, in [09](09-owner-checks.md).
- [x] Give the strokes a one-shot preview, for 06 and 07. Like the Metronome's sound preview, it plays nothing while anything is playing.
- [x] Verify silent response turns, loop boundaries and rapid Stop/Play. Stop or change instrument while a sample is still loading and confirm the old performance cannot start later. A cancelled start that fails late must not stop a newer one, or show it as stopped.
- [x] Simulate a missing and an undecodable recording. Say that the darbuka sounds couldn't be loaded, with Try again, and let the retry succeed. Today a failed start only returns Play to its stopped state. Keep kit and Metronome usable. Never substitute kit or synthesized sounds.

## Comments

For 06 and 07, from `transport.ts`: `hearStroke(stroke)` auditions a stroke and `loadDarbukaSounds()` is Try again. `DarbukaSoundsMessage` says the recordings couldn't be loaded. It isn't on any screen yet: 06 mounts it over the sheet, and keeps it mounted so it's announced.

Levels were set by measuring (first 400 ms, RMS): Dum -21.5 dB, Tek -23.0 and Ka -23.1, against -38.7 for the kit's snare. Nobody has listened to them yet, which is 09's.

Where the ticket was silent:
- A muted Line silences the previews too.
- Try again loads the sounds and doesn't start playing.
- Opening an exercise for the other instrument stops the transport.

Also fixed, for the kit too: a muted Line came back audible once the system had stopped the audio and Play made a new context.

Not tested: iOS and Safari.
