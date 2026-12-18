# 01: Desktop volumes that are easy to set

**The owner, 18 December 2026:** "the audio mix on desktop is very hard to control due to the sliding mechanism, but i still like the clean UI of it."

**Status:** needs-info (a mockup for the owner to approve)

**Depends on:** None

## Why it's hard

From `src/features/playback/HeaderMix.tsx`:

- Nothing shows a track or a handle, so there's no target to aim for.
- The whole range, 0 to 150%, is 300 px of dragging, on a button about 100 px wide.
- A drag shorter than 4 px counts as a click and mutes the layer.
- Under 1400 px wide the percentage is hidden, so you drag without seeing the value.
- The header has no way to type a value or go back to 100%.

## Proposed

The row looks as it does now, and a click still mutes. Pointing at a button, or focusing it, opens a small panel right under it with the app's own slider, a percentage you can type in, and double-click for 100%.

- [ ] A mockup to try, approved by the owner
- [ ] Nothing else in the header moves when the panel opens
- [ ] It doesn't open when the pointer only passes over, and doesn't close while dragging
- [ ] The mouse wheel over a button changes its volume, and the arrow keys still do
- [ ] Dragging sideways on the button goes, so a click always mutes
- [ ] The percentage shows at every width the row does
- [ ] The phone doesn't change
