# 08. Verify the full lesson and the upgrade

**Status:** ready-for-agent

**Blocked by:** [07](07-step-editor.md)

The [first lesson](../spec.md#try-the-first-lesson) should work on a fresh device and beside a drummer’s existing kit library. Finish with a build the owner can try in [09](09-owner-checks.md). Don't merge it: `main` deploys immediately.

## First failing test

- [ ] Seed a disposable browser profile with a v12 kit exercise, folder and practice history. Open Darbuka, copy Maqsum, add Ka and reload. Confirm the v12 kit still plays with its original settings and the new exercise reopens at the right meter and tempo. Export all, import into a second profile and compare both exercises, including history and filing.

## Help and records

- [ ] Add the first lesson and a 2/4 example under Help → Guide → Practice. Explain the three letters and their hands, and what K means on each instrument. Keep kit Help, the Metronome and the existing Guide entries accessible. Include the audio credits.
- [ ] Add darbuka's terms to [CONTEXT.md](../../../CONTEXT.md), where **Stroke**, **Rhythm**, **Note** and **Built-in exercise** need care. Record the instrument tag and stroke-first entry in an ADR.

## Screens and sound

- [ ] Test 1280 × 800, 390 × 844, 320 × 640 and landscape 844 × 390 in both modes. Exercise keyboard, touch and accessible names. Check that K on a kit line still means kick. Rotate during a response and switch back to kit during playback. Ensure no second player starts.
- [ ] Compare the scheduled strokes of all four patterns with the [rhythm table](../spec.md#four-starting-rhythms). At 120 BPM, log Malfuf strokes at 0, 375 and 750 ms. With Call and response and Click on, confirm silence throughout 1–2 seconds and a new Dum at 2 seconds. Confirm a Ka is scheduled in the edited copy.

## Upgrade and recovery

- [ ] Rehearse on copies of real-shaped data. Fail a migration partway and confirm nothing changed.
- [ ] Leave a tab of the version live at the time (still v12) open through the upgrade and edit its kit exercise there. Released code can't be stopped from writing that exercise back as v12, so confirm the next launch migrates it again with nothing lost, and that the old tab neither lists nor alters a darbuka exercise.
- [ ] Build the recovery version: v13 with 06's constant off. It keeps every kit exercise and exports both instruments. Write down the steps. **Never recover by reverting to v12 code.** It would hide the drummer's whole Library, kit exercises included, since they are all v13 by then.
- [ ] Check full backup, ID conflicts, missing samples, write failures, fresh launch and missing last-open exercises. No silent loss of edits. Confirm the three shipped files match their selected sources.

## Ready for the owner

- [ ] Run typecheck, license and contrast checks, full Vitest and production build. Check the built app under `/syncopate-drums/`. Verify no comparison switcher, sample fallback or separate prototype player is included.
- [ ] Write down how to open the build on a phone over the home network. It needs HTTPS, since the app makes its IDs with `crypto.randomUUID`, which browsers withhold from plain HTTP. Use a local certificate, uncommitted, and no public tunnel.
- [ ] Leave the pull request in draft, with the results of this list in it.
