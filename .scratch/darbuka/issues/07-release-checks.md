# 07. Verify the full lesson and the upgrade before release

**Status:** needs-triage

**Blocked by:** 06

The [first lesson](../spec.md#try-the-first-lesson) should work on a fresh device and beside a drummer’s existing kit library. Keep work on the feature branch until this checklist passes. Main deploys immediately.

## First failing test

- [ ] Seed a disposable browser profile with a v12 kit exercise, folder and practice history. Open Darbuka, copy Maqsum, add Ka and reload. Confirm the v12 kit still plays with its original settings and the new exercise reopens at the right meter and tempo. Export all, import into a second profile and compare both exercises, including history and filing.

## Release checks

- [ ] Add the first lesson and a 2/4 example under Help → Guide → Practice. Explain the three letters and their hands. Keep kit Help, the Metronome and the existing Guide entries accessible. Update the domain glossary and record the accepted instrument and editor choices in an ADR.
- [ ] Test 1280 × 800, 390 × 844, 320 × 640 and landscape 844 × 390 in both modes. Exercise keyboard, touch and accessible names. Check that K on a kit line still means kick. Rotate during a response and switch back to kit during playback. Ensure no second player starts.
- [ ] Check playback of all four patterns by ear against the [rhythm table](../spec.md#four-starting-rhythms). At 120 BPM, log Malfuf strokes at 0, 375 and 750 ms. With Call and response and Click on, confirm silence throughout 1–2 seconds and a new Dum at 2 seconds. Confirm Ka is audible in the edited copy. Check Safari audio on a physical iPhone, including the silent switch, and Chrome on Android. Record results and device versions.
- [ ] Rehearse an interrupted upgrade on copies of real-shaped data. Confirm the migration transaction rolls back cleanly on failure. Check that a second, older tab cannot replace a newer row after migration. Preserve the original backup and test a recovery build that reads v13 with entry to new features disabled. Verify the recovery build can export both instruments. Reverting to code that only reads v12 would hide new records.
- [ ] Check full backup, ID conflicts, missing samples, write failures, fresh launch and missing last-open exercises. No silent loss of edits. Include the audio credits and confirm the three shipped files match their selected sources.
- [ ] Run typecheck, license and contrast checks, full Vitest and production build. Check the built app under `/syncopate-drums/`. Verify no comparison switcher, sample fallback or separate prototype player is included. Release by squash PR only after the integration and rollback checks are documented.
