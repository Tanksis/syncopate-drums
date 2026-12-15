# Which editor works best at the drum?

**Chosen on 15 December 2026: A, stroke first.** The owner chose A (“Looks perfect”). They also found that the desktop changed too much between Drum kit and Darbuka and that the instrument toggle looked poor. Commit `6fd2a25` keeps one desktop for both instruments and has new instrument tabs. The owner approved both. Commit `536a59a` proposes putting Groove first in the Mix row, so hiding it for Darbuka leaves no gap. That order is still to confirm. The comparison below is at `279c8e2`.

The [local prototype](http://localhost:5390/syncopate-drums/?variant=A) compares three ways to enter the same one-bar exercise. Local branch `chore/darbuka-prototype`, commit `279c8e2`. In the `SyncopateDarbukaLab` worktree run `npm run dev -- --port 5390 --strictPort`. Its storage is separate from the live site. The Darbuka copies reset on reload. Open the [phone preview](http://localhost:5390/syncopate-drums/?view=phone&variant=A) on a laptop and choose Rotate to turn the same exercise sideways during playback.

| Editor | Try it | Trade-off |
| --- | --- | --- |
| [A · Stroke first](http://localhost:5390/syncopate-drums/?variant=A) | Choose Ka, tap beat 2, then choose Hold and tap its next cell. | Repeated strokes take one tap each. Alternating hands requires changing the selected stroke. |
| [B · Three rows](http://localhost:5390/syncopate-drums/?variant=B) | Choose a stroke and its time in one tap. Tap the same hit to remove it. | Fast for replacements. The extra rows take more height and this sketch has no separate hold tool. |
| [C · Step entry](http://localhost:5390/syncopate-drums/?variant=C) | Clear the bar. Tap Dum, Hold, Tek, Ka. The cursor advances after each entry. | Good for entering a phrase in order. Long gaps need Rest or Skip. |

At `279c8e2`, use the bottom arrows or the left and right keys to compare the same bar. Select a built-in rhythm in the Browser to practise it or copy it to edit. On a phone, open the menu first. The active editor is encoded in the URL. The controls for comparing editors stay on this branch.

**Why A was recommended.** A keeps the complete two-beat rows in view on a typical phone while representing holds explicitly. Try adding a single Ka to Maqsum, then entering a full alternating line in C. Compare wrong taps and corrections as well as speed.

## Evidence from the prototype

- Inspected all three editors on a 1280 × 800 desktop and simulated 390 × 844, 320 × 640 and 844 × 390 screens. At 390 × 844 all three fit. At 320 × 640 they scroll vertically. Landscape puts notation beside the editor. A fits without scrolling at 844 × 390 and B and C need vertical scrolling. No horizontal overflow in the editor at those sizes.
- Chromium and WebKit desktop and simulated touch checks covered stroke placement, hold, undo, clear, editor changes, switching rhythms, copying and reset. Desktop also covered switching to the kit and back.
- With Click and Call and response enabled, Chromium’s Web Audio calls at 120 BPM scheduled the three Malfuf strokes at 0, 375 and 750 ms, two clicks at 0 and 500 ms and the next call at 2 s. This verifies scheduling. The Windows WebKit test environment lacked Web Audio. Real phone playback and audible latency still need checking.
- The build, dependency license checks, 136 existing contrast pairs and 1,366 existing tests passed. These tests cover the existing app. The proposed production tickets add coverage for the new domain behavior.

## Limits

This is a comparison of entry methods with a playable bar. The lab uses its own short lookahead, 90 BPM starting tempo, in-memory exercises and the [three recordings](samples.md). It shows a synthesized fallback if loading fails. The production spec uses the shared transport. Full persistence, multi-bar work, lead changes, keyboard navigation within a grid, redo, drag-to-hold and Stand view still belong to the production tickets. The comparison does not include hand animation.
