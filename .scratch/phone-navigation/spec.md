# Phone navigation: one Home, and clearer editing

**Status:** agreed with the owner on 16 December 2026, and the hold on building is over. The [tickets](issues/) list dependencies and outstanding design decisions.

16 December 2026 · Phone only, below 640 px, apart from [ticket 02](issues/02-desktop-editing-stays-on.md), which is the desktop's · Mockups: [recommended](mockups/recommended.png), [editing, first mockup](mockups/editing.png), [editing, agreed prototype](mockups/editing-prototype.png), [the switch and Select](mockups/questions.png), [A](mockups/a-home-and-drawer.png), [B and C](mockups/b-c-alternatives.png)

A drummer opens the app on Home, sees the line from yesterday and taps Practice. From anywhere, Home is one tap away at the foot, and it is the only place to pick an exercise.

## The problems (the owner, 16 December)

1. There is no home screen, so it's easy to get lost. The app reopens on Practice or the Metronome, whichever was last.
2. The exercises screen is top-heavy: instrument tabs, three collection rows, a toolbar, the filter and the chips. On a 390 × 780 screen the first card starts 423 px down. Its **Done** is left from when the panel only slid in.
3. Library and Rudiments in the tab bar switch collections on one page, which its own rows do too. Examples has no tab.
4. The same page is reached four ways: those tabs, the Metronome's ☰, Practice's back arrow and a swipe right. The slide is the one that feels right.
5. The Metronome's top right button opens the exercise's settings, so it can change the tempo or time signature of an exercise that isn't showing. A swipe left and the sideways rail's button do the same.

## Decided

- **Home is the exercises page.** The tab bar is Home, Practice and Metronome. Library and Rudiments (Rhythms) leave it.
- **The app opens on Home** (the owner). At its top is **Carry on**: the last exercise's name, its book, its tempo and its loop, and Practice. The whole card is tappable.
- **On a first visit** Home has today's invitation in Carry on's place (Write a line from your book, Write bar 1), with Examples chosen under it.
- **The collections are one row** of segments with counts: Library, Rudiments and Examples on the drum kit, Library and Rhythms on the darbuka. Under it, for the Library, one row of tools: search, Filter (book, recent, time signature), a labelled New, and ⋯.
- **Done goes.** So do Practice's back arrow and the Metronome's ☰ (the owner). The names move to the left and get the room.
- **Home slides in** from the left over Practice or the Metronome, from its tab or on a swipe right, which it follows. A swipe back returns. The tab bar stays in place.
- **The top right button opens the settings of the screen showing.** On the Metronome they are what More holds (click, volume, visual, trainer), headed Metronome settings, and the More circle goes. [Ticket 01](issues/01-metronome-settings-button.md). They slide in from the right over the whole screen as Practice's do, and a swipe back closes them (the owner, after trying the bottom sheet). [Ticket 14](issues/14-settings-after-trying.md).
- **The instrument switch is two icons** in Home's header, as in the mockup (the owner, over a named one, a menu and a row of its own). Each still has its name for a screen reader.
- **The boxes on the cards are hidden until Select**, in ⋯ (the owner). Then taps tick cards, Move to, Duplicate, Export and Delete sit at the foot, and Cancel puts it back.
- **Opening Home stops a playing exercise**, from the tab or a swipe, once Home is fully open, so a half swipe doesn't end a take (the owner). The Metronome keeps going.
- **Count-in and Call and response share the tempo's row** in Practice's settings (the owner wanted them smaller). [Ticket 14](issues/14-settings-after-trying.md).
- **Help shows on Home without scrolling** (the owner).
- **It is always spelled Practice**, the verb too (the owner). The mockups still say Practise.
- **The whole app's own controls are on Home:** the instrument switch, Help and Appearance (light or dark). Beat count and the Stand view flash stay in Practice's settings.

## Assumed, unless the owner says otherwise

- Opening on Home means a fresh start. If the phone reloads the page after a switch to another app, it returns to the screen it was on, so a practice session isn't interrupted.
- Home remembers its collection, filters, open families and scroll position until the app is next opened fresh.
- Turned sideways, the rail has Home, Practice, Metronome, clean runs and settings. Stand view is unchanged.

## Must not be lost

- New, New from pattern, New folder; on the darbuka, New in each time signature
- Duplicate, Delete, Move to a folder, and Export of a selection; Import and Export all
- Renaming and deleting a folder, from the book chosen in Filter
- Copy in Edit's place on a built-in exercise; a tap on the line under the name for the clean runs
- The failed-save and Not saving messages, on every screen
- Swipe left for settings, swipe up to edit
- Each instrument's own last exercise

## Why not the others

- **A, a separate Home with the exercises in a drawer:** it puts a main destination behind a small button in the far corner, and reaching an exercise from Home takes an extra step. GPT-6.3-Astra's review argued this too.
- **C, four tabs:** Home and Exercises do nearly the same job.

## Editing on the phone

The owner finds Edit hard to find and the edit screen confusing. Checked with real taps at 390 × 780 on 16 December:

1. Written | Played is drawn over the bar strip, hiding bars 1 and 2 and which one is being edited. Both lie over the top of the notation.
2. There are two Dones once a note is selected: one closes the note, the other leaves editing.
3. Adding a hit also selects it, so a panel opens on every tap. It covers the kick squares of beats 3 and 4, which then can't be tapped.
4. The snare and kick rows aren't named. Only the hint names them, and it goes with the first hit.
5. Each beat has a 16ths | trip switch and a ⋯: twelve small controls for four beats.
6. The bar strip and the dots at the foot both change bar. The bin beside the dots deletes the whole bar without asking (Undo brings it back).
7. Nothing plays while editing. `PhoneDesk`'s comment still promises a floating play button. Undo is at the top left and Redo at the bottom left.

The owner added, on 16 December:

8. With the editor open only one bar of the notation shows, so there is no full picture, and it's hard to tell where bar 1 ends and bar 2 begins.

Decided (the owner, from the [first mockup](mockups/editing.png)):

- A labelled **Edit** button in Practice's header, where a built-in exercise has Copy.
- One bar strip and one Done. The dots go, and a **swipe** on the grid changes bar too.
- **The rows are not named.** It takes room for nothing.
- Each beat has one control, its grid (16ths, triplets), whose menu also has Rest the beat and the ties.
- **The bin stays** beside ⋯.
- The notation keeps the view the drummer had chosen, **Written or Played**, while editing.
- The strip for the note's options is always there, so nothing moves. Before a note is selected it says how to add one.

Decided from the prototype (the owner: "Sliding", and "Yes. Perfect" to the rest):

- **The whole line in view is Sliding:** every bar on one long line that follows the swipe, with the bar being edited in the middle and part of the bars either side showing. Two a row and As today are dropped.
- The beats as four separate dark cards with a gap between them.
- The note's options drawn as the signs they put on the staff, with a small name under each. Accent and Ghost share a box, Flam and Drag another, then Hand and Remove.
- **Play bar N** at the foot: it repeats the bar being edited, and the squares light up as they sound. The saved loop isn't changed.

The prototype is throwaway: branch `chore/phone-editing-prototype`, worktree `PersonalProjects/SyncopateEditLab`, `npx vite build` then `npx vite preview --port 5391`. Screenshots: [prototype](mockups/editing-prototype.png).

Found while building it:

- In Sliding on a 390 × 664 screen the notation gets about 150 px. The staff and stems fit, but the sticking letters under it, and a tuplet bracket below the staff, are cut off. They have to show when built.
- Adding a note, a mark and Play leave the line where it was; the swipe, a bar number, + and a tap on a bar in the notation move it.

Still to design: the same for the darbuka (in the prototype, but not checked), and the phone turned sideways, where the sheet leaves only the tops of the notes showing.

## Next

[01](issues/01-metronome-settings-button.md) and [02](issues/02-desktop-editing-stays-on.md) shipped in #225 and #226. The Metronome, Gap, Ramp and desktop Editing entries and Help reflect those changes.

Start with [sliding notation](issues/03-sliding-notation.md) or [Home](issues/06-home.md). Record the launch and tab bar decisions in an ADR when the tabs change. Keep CONTEXT.md and Help in step with each ticket.
