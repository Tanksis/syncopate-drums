# 08. Verify the full lesson and the upgrade

**Status:** done (on `feature/darbuka-mode`, draft PR #223, 2026-12-15)

**Blocked by:** [07](07-step-editor.md)

The [first lesson](../spec.md#try-the-first-lesson) should work on a fresh device and beside a drummer’s existing kit library. Finish with a build the owner can try in [09](09-owner-checks.md). Don't merge it: `main` deploys immediately.

## First failing test

- [x] Seed a disposable browser profile with a v12 kit exercise, folder and practice history. Open Darbuka, copy Maqsum, add Ka and reload. Confirm the v12 kit still plays with its original settings and the new exercise reopens at the right meter and tempo. Export all, import into a second profile and compare both exercises, including history and filing.

## Help and records

- [x] Add the first lesson and a 2/4 example under Help → Guide → Practice. Explain the three letters and their hands, and what K means on each instrument. Keep kit Help, the Metronome and the existing Guide entries accessible. Include the audio credits.
- [x] Add darbuka's terms to [CONTEXT.md](../../../CONTEXT.md), where **Stroke**, **Rhythm**, **Note** and **Built-in exercise** need care. Record the instrument tag and stroke-first entry in an ADR.

## Screens and sound

- [x] Test 1280 × 800, 390 × 844, 320 × 640 and landscape 844 × 390 in both modes. Exercise keyboard, touch and accessible names. Check that K on a kit line still means kick. Rotate during a response and switch back to kit during playback. Ensure no second player starts.
- [x] Compare the scheduled strokes of all four patterns with the [rhythm table](../spec.md#four-starting-rhythms). At 120 BPM, log Malfuf strokes at 0, 375 and 750 ms. With Call and response and Click on, confirm silence throughout 1–2 seconds and a new Dum at 2 seconds. Confirm a Ka is scheduled in the edited copy.

## Upgrade and recovery

- [x] Rehearse on copies of real-shaped data. Fail a migration partway and confirm nothing changed.
- [x] Leave a tab of the version live at the time (still v12) open through the upgrade and edit its kit exercise there. Released code can't be stopped from writing that exercise back as v12, so confirm the next launch migrates it again with nothing lost, and that the old tab neither lists nor alters a darbuka exercise.
- [x] Build the recovery version: v13 with 06's constant off. It keeps every kit exercise and exports both instruments. Write down the steps. **Never recover by reverting to v12 code.** It would hide the drummer's whole Library, kit exercises included, since they are all v13 by then.
- [x] Check full backup, ID conflicts, missing samples, write failures, fresh launch and missing last-open exercises. No silent loss of edits. Confirm the three shipped files match their selected sources.

## Ready for the owner

- [x] Run typecheck, license and contrast checks, full Vitest and production build. Check the built app under `/syncopate-drums/`. Verify no comparison switcher, sample fallback or separate prototype player is included.
- [x] Write down how to open the build on a phone over the home network. It needs HTTPS, since the app makes its IDs with `crypto.randomUUID`, which browsers withhold from plain HTTP. Use a local certificate, uncommitted, and no public tunnel.
- [x] Leave the pull request in draft, with the results of this list in it.

## Results on 15 December

- [Practice guide](../../../src/features/help/guide.ts), [audio credits](../../../public/darbuka/CREDITS.txt), [glossary](../../../CONTEXT.md) and [ADR 0021](../../../docs/adr/0021-instrument-and-stroke-first-entry.md) are in place.
- Ran the [upgrade rehearsal](../../../scripts/darbuka-upgrade.cjs) on disposable Chromium profiles with the deployed v12 code (`0238808`), v13 and v13 with Darbuka off. Both exercises survived export and restore with their settings, filing and clean runs. The old tab saw only its kit line. The next launch upgraded its edit again. A forced error on the second migration write left every store unchanged. Retry, a failed edit, conflicting IDs, missing last-open exercise and recovery export all passed. See [recovery instructions](../../../docs/darbuka-recovery.md).
- The production build under `/syncopate-drums/` passed the lesson at 1280 × 800, 390 × 844, 320 × 640 and 844 × 390 with keyboard and emulated touch. Checked accessible names, K on a kit line with sticking on, both screens, rotation during the response and stopping on a switch to kit. No duplicate playback. The header stays at 61 px on desktop. Switching instruments with both editors open kept the same sheet bounds even at 1025–1030 px.
- Recorded Web Audio starts for all four rhythms against the table. At 120 BPM Malfuf gave D 0, T 375, T 750 ms with clicks at 0 and 500 ms, no starts in the response, then Dum and click at 2000 ms. The edited Maqsum played Ka on beat 2. Blocking ka.wav showed retry and left the kit playable. Each shipped WAV matched the selected FLAC to PCM16 rounding after −3 dB. Production uses the shared player, with no prototype comparison or substitute stroke.
- Typecheck, license check, 150 contrast pairs, 1,724 Vitest tests and the production build passed. Vite warns about the bundle size. [Phone preview over HTTPS](../../../docs/darbuka-phone.md) tested on loopback. Physical phones, Safari, a screen reader and listening by ear remain unverified.

Close older tabs before upgrading. Two tabs can still overwrite edits to the same exercise. Export a backup first. [Ticket 09](09-owner-checks.md) and the owner's release decision remain open.
