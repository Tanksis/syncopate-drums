# Next steps (written 2026-12-12)

Where things stood after the redesign sessions of 11–12 December. Work from the top; the video is deliberately last.

## 1. Land the redesign docs

- [x] Unzip `console-redesign.zip` at the repo root (it adds `docs/adr/0020-one-console-layout-replaces-the-looks.md`, `.scratch/console-redesign/` and this file), commit on a `docs/` branch, merge.
- [x] Mark ADR 0013 superseded by 0020, and note in ADR 0017 that its entry (the tool palette) is superseded.
- Design canvas with every screen: https://claude.ai/artifact/2fKPUXaPYrG7Z36rKgcRSw (pages "Visual directions" and "B. Console: the rest").

## 2. Settle the spec's open questions, then triage

- [x] Dark by default, or Auto (follow the device)?
- [x] With a held note selected, does Delete remove the hold or the note?
- [x] Should the desktop sheet turn half a page at a time, like the phone's stand view?
- [x] **Rework the colours with `/impeccable` before ticket 01.** Done 2026-12-14: one blue (the original selection blue, with the strokes and the loop as steps of the same hue), approved on the canvas. Run `/impeccable` on the colour palette. I'm not a fan of the current accents:
  - **Phone screens:** the purple, orange and cyan (dum plum, tek coral, the blue selection and Play button).
  - **Desktop:** the yellow, orange, purple and cyan (ride gold, snare coral, kick plum, hi-hat mint, the blue selection).

  Keep the jobs the colours do, and change the colours themselves:
  - one colour per stroke, the same everywhere: dum/kick, tek/snare, ka/hi-hat, plus ride;
  - one colour for selection and the playhead;
  - one colour for the loop;
  - soft strokes outlined.

  They must still read on the dark Console chrome and, where they touch notation, next to the white sheet. Update the spec's "Stroke colours" line and tickets 01, 16 and 17 with the result, then show me the new palette on the canvas boards (Ideas page and B. Console) before building anything with it.
- [x] Move the 17 tickets in `.scratch/console-redesign/issues/` from `needs-triage` to `ready-for-agent`. 15 (tempo presets) and 16 (pattern strips) and the one-job phone practice screen in 12 came from Darbuka Companion, approved on 14 December (canvas page "Ideas from Darbuka Companion").

## 3. Build Console

- [x] Build all 17 Console tickets, finishing with 13 (Stand view).
- [ ] Test on a real iPhone: stand view in landscape, the metronome, audio with the silent switch on.

## 4. Quick win from the travel notes

- [x] Feedback button (launch list item 6): a link to a form or a GitHub issue template with the app version filled in. About an hour; can slot in anywhere.

## 5. Write the follow-up specs

- [x] Draft the [Metronome trainer spec](metronome-trainer/spec.md) and [three tickets](metronome-trainer/spec.md#build-order) for Gap and Ramp.
- [x] Confirm that the video uses a played exercise as the call. Draft [Call and response on Practice](call-and-response/spec.md).
- [x] Settle [longer exercises](call-and-response/spec.md#longer-exercises) (the response is as long as the loop) and [Gap and Ramp together](metronome-trainer/spec.md#gap-and-ramp-together) (an increase waits for the click to return). Both features have tickets ready to build.
- [x] Draft the [Darbuka spec and tickets](darbuka/spec.md), find [CC0 samples](darbuka/samples.md) and compare [three playable editors](darbuka/prototype.md). Animated hands still await the owner’s drawings.
- [ ] Optional: **video overlay view** (`?overlay`): only the notation, white ink, transparent background, Written / Played from the URL, so an OBS Browser Source can show the live app over camera footage. Not needed for the video.

## 6. Build the follow-ups

- [x] Build [Call and response on Practice](call-and-response/spec.md#build-order) for the video.
- [x] Build the [Metronome trainer](metronome-trainer/spec.md#build-order).
- [x] Choose a Darbuka editor: [A, stroke first](darbuka/prototype.md) (the owner, 15 December).
- [x] Confirm the Mix row order (Groove, Click, Line: the owner, 15 December) and triage the [Darbuka tickets](darbuka/spec.md#build-order).
- [ ] Build Darbuka, tickets 01–08, starting with [01](darbuka/issues/01-failed-saves.md). It ships on its own.
- [ ] Try Darbuka by ear and on a real phone, then decide on its release ([09](darbuka/issues/09-owner-checks.md)).

## 7. Last: the LinkedIn video

Record once everything above has shipped, so the app on screen is the finished one.

- Script, recording checklist and post text: [Syncopate! LinkedIn video script](https://claude.ai/artifact/AXuJh5SWmZmfemyzpvkZga). Seven scenes, about 56 seconds: why I built it, one bar played then written, the app flipping between them, a quick look at the rudiments, metronome and clean runs, call and response at 120 BPM, and a plain sign-off.
- [ ] Prepare one bar of jazz comping at 120 BPM. Record it on Practice, then enable [Call and response](call-and-response/spec.md#try-it-at-the-kit) on the same exercise. Play the answer during the silent bar.
- [ ] Make the Played and Written overlays: screenshot at 200% zoom, invert to white on black, Image source with Blending Mode Screen over a 45% black band in OBS.
- [ ] Record the feature clips for scene 5 and the app clip for scene 4.
- [ ] Set up the seven OBS scenes with hotkeys; check audio sync with a snare-on-the-click test.
- [ ] Record, cut, burn in captions, post with the link in the first comment.

## Parked

- Desktop wrapper (Electron or Tauri): after v1.0.
- MIDI input and timing feedback.
