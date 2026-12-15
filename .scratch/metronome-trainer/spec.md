# Metronome trainer

Ready to build · 15 December 2026

A drummer wants to find out whether they keep time when the click drops out, then build speed without reaching for the phone every few bars. **Gap** alternates bars of click and silence. **Ramp** raises the tempo in steps and holds at a target.

The [Console plan](../console-redesign/issues/14-metronome-in-console.md) puts Gap beside Play and both trainers in More. [ADR 0014](../../docs/adr/0014-metronome-is-its-own-screen.md) keeps the metronome independent of the exercise. The ranges, defaults and live-edit rules below are proposals for the first version.

## Call and response

The [played call and response](../call-and-response/spec.md) belongs on Practice. The app plays the exercise with its groove, then leaves room for the drummer to answer. Gap controls only the standalone Metronome’s clicks.

## Gap and Ramp together

Settled 15 December 2026. Both can be on at once, and every bar counts toward the next increase, silent or not. An increase that falls due in silence waits for the click to return. Otherwise a drummer could keep perfect time through the gap and still come back in wrong. Counting starts again on the bar where the tempo rises, so a return is never more than one Add faster.

With the defaults, one bar on, one off and an increase every four bars, each increase already falls on an audible bar and nothing waits.

## Try it at the kit

1. Set the Metronome to 4/4 at 120 BPM. Turn Gap on and press Play. Count four clicks, play through four silent beats and listen for the next downbeat. It should land exactly four seconds after the first.
2. For a longer test, open More and set two bars on and two off. The silent bars include every click between beats. When sound returns, the accents and other clicks are exactly as the drummer set them.
3. Start at 92 BPM with Ramp set to add 5 BPM every four bars up to 105. Bars 1–4 play at 92, 5–8 at 97, 9–12 at 102 and 13 onward at 105. Stop returns the wheel to 92.

## Controls

| Control | Initial value | Allowed values |
| --- | --- | --- |
| Gap | Off | On or Off |
| Bars on | 1 | 1–16 whole bars |
| Bars off | 1 | 1–16 whole bars |
| Ramp | Off | On or Off |
| Add | 5 BPM | 1–20 whole BPM |
| Every | 4 bars | 1–16 whole bars |
| Target | 120 BPM | 20–300 whole BPM |

- **Phone.** Put Gap to the right of Play, opposite Tap. Keep one transport row in both orientations. In More, place Trainer below Visual. Group Bars on and Bars off with the Gap switch, and Add, Every and Target with Ramp. Show units and singular forms. Opening or closing the sheet leaves playback alone.
- **Desktop.** Use the same transport order. More opens the existing right panel with Trainer below Visual. Keep Space, T, arrows and ± working outside editable controls. A field consumes its own keys.
- **Feedback.** Both Gap controls reflect one setting. Show the current phase and bar within it on the Gap control, for example “On 2/4” or “Silent 1/2”. Give it a stable accessible name and pressed state. Show the current BPM on the wheel. While Ramp is enabled, use the tempo name’s space for “+5 every 4 bars” or “At target”. Keep the BPM readable and avoid moving the controls.
- **Timing cues.** Keep the beat blocks, clicks per beat and chosen visual running during silence. A silent bar has no extra cue at either end. Respect Visual Off and reduced motion. Avoid screen reader announcements on every beat.
- **Input.** Give each field its own label and units. Allow a temporary blank while typing. Commit on Enter or blur, clamp whole numbers to range, and restore the last valid value on Escape, blank or invalid input. Steppers stop at their limits.

## Playback rules

- Play starts at the saved metronome BPM on beat 1 of bar 1. Gap always begins with the click enabled. Stop clears all progress. Restart always starts over. An interruption that stops playback does the same. Opening a sheet, rotating the phone or leaving and returning to a still-playing Metronome preserves the run. Starting an exercise stops it.
- Use the Metronome's definition of a bar. At 120 BPM, 6/8 lasts three seconds because the metronome counts six eighths. Clicks per beat never change the bar length. A bar with all beat levels Off still counts.
- Gap and Ramp can run together. Count silent bars toward each tempo change. Hold an increase due in a silent phase until the first bar of the next On phase, then start a new interval from that bar. A bar whose beats are all set to Off still belongs to the On phase. Keep the gap cycle going as the tempo changes.
- The first On-phase downbeat after each completed Ramp interval starts the faster tempo. Finish the previous beat at the old tempo. Clamp the last increase to Target and keep playing. If Target equals the starting tempo, show “At target”. If Target is lower, hold the start and show “Raise target above 92 BPM” in More using the actual starting value. At 300 BPM, show “At maximum” instead. Never slow the drummer down.
- Volume, sound, beat levels, clicks per beat and Visual keep their current behavior. Editing them leaves both bar counts intact. Changing meter starts a fresh trainer cycle at the next available downbeat in the new meter, using the saved starting BPM.

### While playing

Apply trainer changes at the first downbeat the engine has yet to schedule. The current bar finishes as planned. Show the requested setting immediately and keep the phase and BPM tied to what the drummer hears. Several edits before that downbeat resolve to the latest values.

| Action | What happens |
| --- | --- |
| Enable Gap or change its lengths | Begin a fresh audible phase. Ramp keeps its place. |
| Disable Gap | Resume ordinary clicks. Preserve beat levels, volume and the Ramp count. A waiting increase lands on that downbeat. |
| Enable Ramp | Begin a full interval at the current tempo. Gap keeps its place. |
| Change Add, Every or Target | Begin a new interval at the current tempo. A lower target holds that tempo. |
| Disable Ramp | Hold the current tempo until Stop. Leave the saved start untouched. |
| Set tempo manually | Use the displayed tempo as the starting point for a nudge or drag. A committed tempo change becomes the saved BPM and switches Ramp off. Keep Gap in phase. |

Manual tempo changes retain the existing response at the next unscheduled tick. This covers the wheel, steppers, keyboard and Tap once it has enough taps. A single tap or an unchanged value does nothing to Ramp. While stopped, a tempo change only sets where the next run starts and leaves Ramp on. Manual changes take precedence over a pending automatic increase.

## Worked timing check

At 4/4 and 120 BPM, set Gap to one bar on and one off. Add 10 BPM every three bars with a target of 135. Times are measured from Play's first downbeat and rounded here only.

| Bar | Start (s) | BPM | Click |
| --- | ---: | ---: | --- |
| 1 | 0.000 | 120 | On |
| 2 | 2.000 | 120 | Silent |
| 3 | 4.000 | 120 | On |
| 4 | 6.000 | 120 | Silent |
| 5 | 8.000 | 130 | On |
| 6 | 9.846 | 130 | Silent |
| 7 | 11.692 | 130 | On |
| 8 | 13.538 | 130 | Silent |
| 9 | 15.385 | 135 | On |

The first increase falls due at bar 4, waits out the silence and lands at bar 5. The return at 8.000 seconds checks that the silent bar kept the old tempo. Counting restarts at bar 5, so the next increase falls due at bar 8 and lands at bar 9, exactly on the target.

## Scheduling and storage

- Extend `MetronomeSettings` in [metronome.ts](../../src/core/metronome.ts) with Gap and Ramp settings. Save switches and valid parameters on the device through `setMetronome`. Validate each field independently in `metronomeSettingsFrom`. Missing or malformed fields take their defaults. Old devices start with both switches off. Keep automatic tempo, bar counters, pending changes and phase in the current run only. No exercise migration or export changes.
- Keep bar decisions pure in `src/core/`. For an uninterrupted run, bar index `b` starts at zero. Gap is silent when enabled and `b % (on + off) >= on`. For example, two bars on and one off gives two bars of click followed by one silent bar. For Ramp, carry the current BPM and the bar `s` where its interval began. At each On-phase downbeat, if `b - s >= every` and the BPM is below Target, set it to `min(target, bpm + add)` and `s` to `b`. With Gap off this equals `min(max(start, target), start + floor(b / every) * add)`. After an edit count from the affected trainer's own restart bar.
- In `metronomeSchedule`, preserve each scheduled position through silence. Use the existing Off level for silent beat and between-beat events. The engine already skips zero-gain voices. Keep original settings intact, including intentionally Off clicks.
- Accumulate time in constant-tempo spans. A scheduling window can cross an increase. Carry the first unscheduled position and its correct time into the next window. Keep the same results whether one call or many windows cover the run. Use the existing audio clock and worker.
- Carry the scheduled tempo and phase to the heard timeline in [engine.ts](../../src/features/playback/engine.ts). The dial, beat progress, bounce, ring, flash and click highlights should read the heard position, including silent beats. Preserve a beat anchor through between-beat clicks when trimming the timeline. Keep UI refresh separate from timing decisions. No timer-driven muting or per-beat storage writes.

## Scope and handoff

Exercise playback, automatic changes to exercise BPM, random gaps, continuous acceleration and saved trainer presets remain separate work.

## Build order

1. [Gap on the Metronome](issues/01-gap.md)
2. [Ramp timing and the heard tempo](issues/02-ramp-timing.md)
3. [Ramp controls and combined runs](issues/03-ramp-controls.md)

The [device checklist](../next-steps.md#3-build-console) stays open for the real iPhone. Include a run with the silent switch on, a silent bar with the screen awake and an increase that waits for the click to return.
