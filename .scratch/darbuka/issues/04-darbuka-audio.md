# 04. Hear the recorded strokes through the shared player

**Status:** ready-for-agent

**Blocked by:** [03](03-rhythms-and-schedule.md)

Use the three [verified FreePats recordings](../samples.md) in the existing [engine](../../../src/features/playback/engine.ts). Keep the kit and the Metronome independent of the new assets.

## RED

- [ ] Start a D/T/K exercise through the transport with a controlled audio clock and distinguishable test buffers. Check the three sounds start once each at their scheduled times through Line. Muting Line leaves Click audible. A hold starts no second sound. (The engine has no tests yet. Stub `AudioContext`, `Worker` and `fetch`.)

## Scope and acceptance

- [ ] Ship `dum.wav`, `tek.wav`, `ka.wav` and `CREDITS.txt` together under `public/darbuka/`, copied unchanged with `git checkout 536a59a -- public/darbuka`. Check the production build serves each asset from the app’s base path. Preserve the [CC0 provenance](../samples.md) and identify Ka as a second tak take with undocumented playing hand.
- [ ] Load the darbuka's recordings apart from the kit's. Today every start, the Metronome's included, waits for one shared load, so a missing darbuka file added there would silence the whole app. Darbuka playback waits only for its own three.
- [ ] Use the shared Web Audio context, lookahead, transport cancellation and gain controls. Keep decoded recordings when the context is replaced. Keep the click, count-in, independent mutes and Line volume working. Neither lead changes nor Groove volume change the timbres.
- [ ] Set the strokes' level against the click and the kit's Line by measuring, as the engine's comments do for the kick and ride. The final balance is by ear, in [09](09-owner-checks.md).
- [ ] Give the strokes a one-shot preview, for 06 and 07. Like the Metronome's sound preview, it plays nothing while anything is playing.
- [ ] Verify silent response turns, loop boundaries and rapid Stop/Play. Stop or change instrument while a sample is still loading and confirm the old performance cannot start later. A cancelled start that fails late must not stop a newer one, or show it as stopped.
- [ ] Simulate a missing and an undecodable recording. Say that the darbuka sounds couldn't be loaded, with Try again, and let the retry succeed. Today a failed start only returns Play to its stopped state. Keep kit and Metronome usable. Never substitute kit or synthesized sounds.
