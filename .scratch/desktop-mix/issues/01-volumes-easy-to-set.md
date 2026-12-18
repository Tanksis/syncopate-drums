# 01: Desktop volumes that are easy to set

**The owner, 18 December 2026:** "the audio mix on desktop is very hard to control due to the sliding mechanism, but i still like the clean UI of it."

**Status:** done (#264)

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

- [x] A mockup to try, approved by the owner
- [x] Nothing else in the header moves when the panel opens
- [x] It doesn't open when the pointer only passes over, and doesn't close while dragging
- [x] The mouse wheel over a button changes its volume, and the arrow keys still do
- [x] Dragging sideways on the button goes, so a click always mutes
- [x] The percentage shows from 1280 px wide. Under that the header has no room for it, so it shows in the panel.
- [x] The phone doesn't change

## Built

The owner, on the first version: "Looks good but just show the slider right below the button - it doesnt have to say "the click" for example." So the panel is only the slider and the percentage, centred under its button. Moving the volume of a layer that's off turns it on.

![The panel under Click](../mix-panel.png)
