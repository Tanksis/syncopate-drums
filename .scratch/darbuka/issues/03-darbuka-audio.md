# 03. Hear the recorded strokes through the shared player

**Status:** needs-triage

**Blocked by:** 02

Use the three [verified FreePats recordings](../samples.md) in the existing Practice player. Keep the Metronome independent of the new assets.

## RED

- [ ] Start a D/T/K exercise through the transport with a controlled audio clock and distinguishable test buffers. Check the three sounds start once each at their scheduled times through Line. Muting Line leaves Click audible. A hold starts no second sound.

## Scope and acceptance

- [ ] Ship the Lab’s `dum.wav`, `tek.wav`, `ka.wav` and `CREDITS.txt` together under `public/darbuka/`. Check the production build serves each asset from the app’s base path. Preserve the [CC0 provenance](../samples.md) and identify Ka as a second tak take with undocumented playing hand.
- [ ] Use the shared Web Audio context, lookahead, transport cancellation and gain controls in `features/playback`. Cache decoded recordings. Keep the click, count-in, independent mutes and Line volume working. Neither lead changes nor Groove volume change the timbres.
- [ ] Verify silent response turns, loop boundaries and rapid Stop/Play. Stop or change instrument while a sample is still loading and confirm the old performance cannot start later.
- [ ] Simulate a missing or undecodable recording. Show a recoverable playback error, let a retry succeed, and keep kit and Metronome usable. Never substitute kit sounds.
- [ ] Listen to a repeated fast D/T/K line and to Malfuf with and without the click. Check for missing first strokes, clicks at the sample boundaries and audible overload. Record the device and result. Sample recording and a separate player are outside scope.
