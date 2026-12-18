# The phone's look

**Status:** agreed with the owner on 16 December 2026.

Phone only. The desktop stays as it is. The picture to build from: [look.png](look.png), light and dark.

## Why

The owner, on 16 December 2026, shown three restyled Done buttons:

> i dont want it to say done. The phone UI doesnt feel as look and professional as the desktop. It feels to ai.

Then, shown the desktop's look folded onto the phone:

> The background doesnt need to be white. The bar look at that top menu bar on iphone makes it look like a webapp. it should just blend like how all apps ar edoing lately.

And of the screens in look.png: "This looks great. Only one concern, the black sheet makes the white notes pop a little too hard."

## Decided

- **One ground.** One colour runs from the status bar to the foot: near black in dark, white in light. The header and the tabs have no bar or line of their own.
- **No sheet on the phone.** The notation sits on the ground. In dark its ink is softer than the text, and the staff is softer still, behind the notes. The desktop keeps its white sheet in both modes.
- **Edges fade.** The notation and the lists fade out where they run under something.
- **Full screen from the Home Screen,** with the app's icon and no browser bars. An app for the App Store comes after that ([ticket 09](issues/09-app-store.md)).
- **The word Done goes.** A screen that slid in has a back arrow at the top left. A sheet from the foot has a cross at the top right.
- **One blue button on a screen:** Play, or Play bar. Home has none, but for Write bar 1 on a first visit. Blue otherwise marks what is chosen, playing or on.
- **Home:** the wordmark, then the first bars of the line last open, its name and a small arrow to the right, with no button. A tap on any of it slides Home off to the left, as it came ([ticket 11](issues/11-home-slides-left.md)). look.png still shows the Carry on button. The exercises are a list of rows with the rhythm strip and time signature at the right, not cards.
- **Practice:** Play, then the tempo in the desktop's dark display, without the position look.png shows ([ticket 12](issues/12-tempo-only.md)), over one strip with Slow, Normal, Goal, Click and Loop, all in one panel. The panel is as low as 44 px targets allow, as the notation comes first ([ticket 13](issues/13-smaller-panel.md)).
- **Practice sideways:** the same panel in one row, with Edit beside it and the exercise's name over the notation (the owner, 18 December 2026) ([mockups/sideways-now-and-proposed.png](mockups/sideways-now-and-proposed.png)).
- **Stand view:** the header has the tempo alone, without the position, and its boxes have no outlines.
- **The editor:** it sits on the ground with no bar of its own: bar numbers without boxes, a tray for each beat, one panel for the chosen note’s options (the strokes on the darbuka), then Play bar, the bin and the bar menu. Both instruments, and sideways too, where the rail gives way, the bar numbers join the header and the panel sits beside Play. The darbuka’s line of help is gone (the owner, 18 December 2026) ([ticket 06](issues/06-editor.md), [mockups/editor-drawings.png](mockups/editor-drawings.png)).
- **Settings:** one scrolling list of groups. A row has its name at the left and its value at the right, and opens in place, one at a time. Loop and Click aren't in it, as they're in Practice's panel ([ticket 05](issues/05-settings.md)).
- **Messages:** a failed save, or darbuka sounds that won't load, is a low panel like the transport's, with no line or bar. On Practice it lies over the notation's foot, or beside the name sideways. While editing it covers the bar numbers, so the line keeps its size.
- **Menus and dialogs sideways:** a menu too tall for the screen has two columns, and Filter and New from pattern sit wider and lower, so nothing is cut off.
- **Metronome:** the same foot as Practice, Play at the left, with Tap beside it and Meter, Clicks and Gap in the strip. Sideways − and + sit either side of Tap.

This changes three things in [phone navigation](../phone-navigation/spec.md): Settings had four tabs, Count-in and Call and response sat beside the tempo, and Home's button said Practice. The rest of that spec's "Decided" and "Must not be lost" lists stand.

## Rules

- The notation never moves when something is switched on or off.
- Touch targets stay at least 44 px, and everything works in light and dark.
- The notes' contrast stays over 7:1 in dark, as the drummer reads them from the stool.

## Still open

- Nothing has been tried on a real iPhone, sound first of all. The owner does that after ticket 01.
