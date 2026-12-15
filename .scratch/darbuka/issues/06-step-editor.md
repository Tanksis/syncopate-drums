# 06. Write and revise a darbuka bar

**Status:** needs-triage

**Blocked by:** 05

Allow entry on new and copied darbuka exercises. The [spec](../spec.md) and [local prototype comparison](../prototype.md) propose **A, stroke first**. Confirm the interaction choice during triage. Keep [ADR 0020](../../../docs/adr/0020-one-console-layout-replaces-the-looks.md) selection behavior intact for drum kit.

## RED

- [ ] Through public edit commands, hold D over positions 1–4, then put K at position 3. Expect D on 1–2 and K on 3–4. Undo restores the single four-position D. Redo restores both attacks. Verify the score and scheduled attacks agree, including after save and reload.

## Scope and acceptance

- [ ] Offer New in the Darbuka Library with a 4/4 or 2/4 choice. Create one silent bar, open it for editing and support multiple bars in that fixed meter. Use four cells per beat, with two beats per row on phones. Keep the notation visible while editing. Show which stroke is active, plus the beat and position in accessible cell names.
- [ ] In A, choose Dum, Tek or Ka, then tap a cell. An empty cell takes a one-position stroke. Tapping the same stroke on its attack clears it and its hold. Another stroke replaces the attack. Inserting inside a hold splits it and inherits the remaining length.
- [ ] Drag to change the hold or use a touch and keyboard accessible Hold control. Allow extension across beats, including the phone row break, stopping at the next attack or barline. Moving a pointer to set a hold must not also clear the note. One completed drag is one undo step.
- [ ] Allow keyboard travel, D/T/K entry, deletion, hold changes, undo/redo and Done editing or Escape. Check focus in name fields and dialogs. Keep kit shortcuts and bar data isolated, clearing clipboard and history after each successful instrument change.
- [ ] Check adding, duplicating and removing bars, valid loop bounds and undo back to the original. Prevent deleting the final bar. Refresh the strip, notation and playback from the same saved exercise.
- [ ] Try the whole edit on desktop and phone. Editing has no response turn. Read-only rhythms reject mutations even through shortcuts. Keep kit marks, row controls, triplets and cross-bar holds out of this editor.
