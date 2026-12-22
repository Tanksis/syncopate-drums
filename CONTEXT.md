# Syncopate!

Syncopate! (repo `syncopate-drums`) is a personal drum practice tool: enter rhythm exercises (e.g. lines from Ted Reed's *Syncopation*), see the sticking, add a groove layer on top, and hear and play along with them against a metronome.

## Language

### Exercises

**Exercise**:
An ordered run of bars practiced as one unit on one **Instrument**, often one numbered line from a method book. Known to the user by a free-text name, which need not be unique.
_Avoid_: Line, pattern, piece

**Instrument**:
The drum an exercise is written for, Drum kit or Darbuka. It determines how to read the bars, which editor opens and which sounds play. It stays with the exercise when copied or exported (ADR 0021).
_Avoid_: Mode, sound, preset

**Exercise library**:
All the exercises saved on this device: the **Browser**'s Library.
_Avoid_: Playlist

**Folder**:
A named group of exercises in the exercise library, made by the user; one level deep. An exercise is in one folder or in none. Both instruments share the folders, so renaming or deleting one is for both; deleting it keeps its exercises.
_Avoid_: Category, tag, collection

**Example**:
One of the exercises built into the app to show what it does, listed in the **Browser**'s Examples collection. Never stored and read-only: its practice settings can be changed to try it but aren't kept, and Copy to Library makes an ordinary exercise from it.
_Avoid_: Demo, template, preset

**Rudiment**:
One of the 40 PAS rudiments, built into the app and listed by PAS number in the **Browser**'s Rudiments collection, in the folding families Rolls, Diddles, Flams and Drags. Read-only like an **Example**, written as the fewest bars that bring it back to its starting hand, with every hand stored as a **Sticking override** and always printed. Its **Lead hand** can be changed to practice it from the left; its sticking mode and pattern can't (ADR 0018). Copy to Library makes an ordinary exercise from it.
_Avoid_: Sticking pattern, lick

**Rhythm**:
One of four one-bar **Built-in exercises** in the darbuka's Rhythms collection. Maqsum, Baladi and Saidi are in 4/4 and Malfuf is in 2/4. Each teaches one way to play the rhythm. Copy to Library opens an editable darbuka exercise.
_Avoid_: Pattern, groove, preset

**First run**:
A first visit to the drum kit, with no kit exercise in the library: the app opens an empty Untitled exercise, and its sheet teaches instead of showing an example. Four empty bars, faded, under "Write a line from your book", a line of help and Write bar 1, which starts editing on bar 1; under the sheet, the examples to hear first. Writing a note, or opening anything, ends it.
_Avoid_: Onboarding, welcome, tutorial

**Built-in exercise**:
An **Example** or **Rudiment** on the drum kit, or a **Rhythm** on the darbuka. The app supplies the read-only exercise. Practice changes last while it is open and **Clean runs** stay on the device. Copy to Library takes the current practice settings and gives the copy a new identity and empty history.
_Avoid_: Preset, template

**Home**:
The phone's exercises page. It slides in from the left over Practice or the Metronome, from its tab or on a swipe right, and the **Tab bar** stays where it is. A swipe back or another tab returns. An exercise plays on until Home is all the way in, so a swipe that turns back doesn't end a take. The Metronome keeps going. The app's name, **Instrument switch**, Appearance and Help stay in view as the list scrolls, upright or sideways. Appearance sets the **Mode** for all three screens. At its top, the **Last line** shows the first bars of the open instrument's last exercise, fading out where they run on, then its name, its book (the **Folder**, or Library if it has none), tempo and loop range. A built-in shows Example, its PAS number or Rhythm in the book's place. Tap anywhere on it and Home slides back to the left, off Practice. On a **First run**, "Write a line from your book" takes its place, with Write bar 1 to open the editor and Examples chosen below. The invitation is on the Practice sheet too.

**Browser**:
Where the drummer chooses an exercise. On the desktop it's the left sidebar, named Collections both open and collapsed. A phone shows it on **Home**. Each collection has a count. The drum kit has Library (the **Exercise library**), Rudiments and Examples. The darbuka has Library and Rhythms. On a phone the collections sit in one row above the exercises, which are a list, one to a row, or two with the phone sideways. A row has the name, best clean tempo, rhythm strip and time signature, and the open one is tinted. A dot marks the open exercise's collection when another is showing. Home remembers each instrument's collection, search, filters, open families and scroll position until the app reloads, but comes back on the Library once that has gained an exercise.

The phone's Library has Search, Filter, + New and ⋯ in one row. Filter offers a book (a **Folder**), recent first and time signature. Choosing a book also offers Rename folder and Delete folder. + New makes an exercise or folder, with New from pattern on the kit and a choice of time signature on the darbuka. ⋯ has Select, Import and Export all, and Duplicate and Delete for the open exercise. A tap on a row opens it on Practice. After Select the rows have boxes and a tap ticks one: the header counts them, and Move to, Duplicate, Export and Delete take the **Tab bar**'s place at the foot. It lists them as they were filtered. An action or Cancel goes back to Home, and a swipe doesn't.

The desktop has a tree of folding folders or rudiment families, with exercises indented and the open one in the selection fill. In the Library the drummer can make, filter, duplicate, import and export exercises, rename them and drag them into folders. The **Instrument switch** is at the foot (ADR 0020, 0022).
_Avoid_: Library sidebar, file tree, tabs

**Instrument switch**:
Drum kit | Darbuka, named at the foot of the **Browser** on the desktop. On a phone the switch shows two icons in the header of **Home**. Screen readers announce each by name. Switching stops the exercise, saves every edit and opens the other instrument's last exercise. The first time on the darbuka, that's Maqsum. If a save fails, the current instrument stays open with its edits and undo history intact. Only exercises for the open instrument are listed. Switching never converts them.
_Avoid_: Mode, instrument filter

**Bar**:
One measure within an exercise.
_Avoid_: Measure

**Note**:
A single attack at a position within a bar, together with its written duration. On the kit it belongs to a snare or kick row. On the darbuka it carries a **Stroke**. A tie extends the same note without another attack.
_Avoid_: Hit, stroke, event

**Stroke**:
Which sound and hand a darbuka note calls for. D is Dum in the centre with the **Lead hand**, T is Tek on the rim with the lead hand and K is Ka on the rim with the other hand. Mirroring the hands keeps the letters and sounds. K in drum kit sticking still means kick.
_Avoid_: Note, sticking, kit row

**Loop range**:
The span of bars within an exercise that repeats during practice; the whole exercise by default. Set on the **Bar ruler**.

**Bar ruler**:
The thin strip between the exercise's name and the sheet, a cell per bar with its number. The loop range is a slate brace over its bars on a pale band: dragging across the ruler sets it, a click on one bar loops that bar, a double-click loops all bars again. While editing, the bar being edited is braced in the selection blue and a click on a bar edits it; while playing, the bar being heard has its number lit. With more bars than fit, it scrolls sideways.
_Avoid_: Timeline, overview

**Practice settings**:
How an exercise is practiced rather than what it contains: BPM, loop range, pattern, bass drum, hi-hat foot and swing amount. Remembered per exercise.

**Inspector**:
The right desktop sidebar for Practice settings, named Settings on screen both open and collapsed, arranged as four foldable sections: Time (meter and swing), Groove (pattern and feet), Sticking (mode and lead hand), and Playback (tempo, count-in, loop, call and response, and click). A setting's value opens its control in place. Folded sections are remembered per device. Rudiments hide Pattern and Sticking mode; their stored hands remain fixed and Lead hand remains available. On the darbuka, Strokes takes the place of Groove and Sticking: the lead hand, and a button to hear each stroke with the hand that plays it. The meter is fixed there, there is no swing, and a **Rhythm** has its Practice tip. On a phone, Settings is the same sections as one scrolling list over the whole screen, Playback first, then the Mix and Display, with one row open at a time. Loop and Click are left out there, as they're in the **Practice panel**.

**Tempo presets**:
Three one-tap tempos on every exercise: **Slow** (80% of Normal, to a whole BPM), **Normal** (the exercise's own tempo) and **Goal** (the best clean run plus 4, or Normal plus 4 before the first). The one the tempo is at is lit; a tempo set any other way lights none. Normal stays where it was when the tempo moves off it, and is set in the inspector's Tempo presets (a tempo at Normal moves with it). Under the sheet beside the clean runs on the desktop; on a phone, the first three cells of the strip in the **Practice panel**, where a long press and a drag sideways sets the tempo.
_Avoid_: Speed levels, tempo steps

**Clean run**:
A tempo an exercise was played cleanly at, and the day: logged with "Played it clean at 72" at the end of the strip of chips under the sheet ("64 · 5 Dec", oldest first, the best in the selection blue; when they don't all fit, the newest, after a "+N" that opens the list of them all), kept one a day at each BPM, and removable from its chip's menu or that list. The **Browser** shows a small trophy and the best one beside an exercise. A stored exercise keeps its own, which go with it on export and start afresh on a copy; a **Built-in exercise**'s are kept on the device beside it (ADR 0019).

**Device settings**:
How the app is set up on this computer rather than how an exercise is practiced: volumes and mutes (the Mix), the count-in toggle, **Call and response**, the **Mode**, the notation's fit, the **Beat count**, the flash in **Stand view** and the version of the line it shows (as written or as played), which exercise was last open on each instrument and which of them was open last of all, which collection the **Browser** shows (Library, Rudiments, Examples or Rhythms), which folders are collapsed and which rudiment families open, which **Inspector** sections are folded, which of Practice and the Metronome was last shown, and the metronome's settings. Kept per device and never exported. Editing is temporary app state, not a device setting.

**Mix**:
How loud each playback layer (click, exercise, groove) plays on this device, and which are muted, set on the desktop in the header's **Mix row** on the Practice screen: a toggle per layer (Groove, Click, Line) showing its volume or Off, clicked to mute, and a speaker before them that opens their volumes, a fader under each. The darbuka has no groove layer, so it has no Groove here; with Groove first in the row and last in the lists under the speaker and on a phone, nothing moves without it. Under 1200 px wide the row folds into the header speaker's panel; on the Metronome screen the speaker opens the metronome's sound and volume; on a phone, the settings' Mix group, a row per layer. A muted layer plays nothing, so the drummer can practice against any combination; a muted click still plays the count-in. The click's mute is also in the Practice screen's transport.
_Avoid_: Volume (for the section)

**Transport display**:
The recessed panel in the desktop header, beside Play, of figures in the mono face: POSITION (bar . beat . sixteenth, or eighth in compound time; the count-in is bar 0), TEMPO, a number to type into, with − and + from 960 px wide, and METER, or LOOP while a loop range is set. The phone's **Practice panel** has one with only TEMPO.
_Avoid_: Counter, LCD

**Practice panel**:
The transport on a phone held upright, one panel above the **Tab bar**: Play beside the tempo, with − and +, over a strip of five cells, the **Tempo presets** Slow, Normal and Goal, then Click and Loop. Loop shows All or the bars that loop, and opens the bar picker over it. A swipe up on the panel opens the editor. Sideways the same controls are in one row, with Edit beside it.
_Avoid_: Toolbar, controls

**Mode**:
Whether the app draws light or dark: Auto (follows the device), Light or Dark, chosen in Appearance; Dark is the default. The app has one look, Console, in both (ADR 0020); there is no choice of themes or looks any more. In code it is the `theme` device setting.
_Avoid_: Theme (for the mode, or for a look: there is one), Look, skin

**Snare row**:
One of an exercise's two rhythms over the same bars: the notes played on the snare with the hands, written in the hands part. Sticking gives this row's notes their hands; a kick row note gets K only where no hand plays with it.
_Avoid_: Voice, lane, track

**Kick row**:
The exercise's other rhythm: the notes played on the bass drum with the feet, written in the feet part. A beat's grid (sixteenths or triplets) is shared by both rows.
_Avoid_: Voice, lane, track

### Practice

**Notation view**:
What the drummer reads while practicing. On the kit the staff shows the exercise and its groove layer, with sticking below. On the darbuka a single percussion line has stems up and a **Stroke** letter under each attack. The desktop prints it on a white sheet in both modes. A phone has no sheet: the notation sits on the ground, the one colour behind every phone screen, and in dark its ink is light (ADR 0023).
_Avoid_: Score, sheet

**Stand view**:
Turn a phone sideways while playing on Practice to read two large bars at a time. As bar 2 starts, bar 3 takes bar 1’s place so the bar being played stays put. One or two bars fill the width without turning. The header shows the tempo, exercise name, bar numbers and four beat squares, and whose turn it is with **Call and response** on. Stop is the only control. A band flashes on beat 1 by default, with a switch under Display in Practice settings. Stopping or turning the phone upright returns to the usual Practice layout. Turning it upright keeps playback going.

**Editing**:
The temporary app mode entered with Edit and left with Done editing (on a phone, the back arrow), Esc, a switch to the Metronome or, on a phone, opening Home. On the desktop it stays on across exercises and instruments. A built-in hides the editor until the drummer opens an exercise of their own or makes a copy. On a phone, choosing an exercise from the Browser opens it for practice. On the desktop the button is at the right end of the row under the sheet, over where the bar editor opens. The desktop opens Practice with the Browser, desk and Inspector visible and no bar editor. On desktop the editor appears below the notation and uses the remaining height; on a phone it opens as a sheet, where a swipe on the squares goes to the bar before or after and a drag on a note sets its hold. On a phone the back arrow, the name, Undo and Redo are in the header, and the bars' numbers and + under it, or beside the name when sideways, where the rail gives way. The editor is the same on both instruments and either way round: a tray for each beat (two to a row upright, all in one sideways), the kit's with one menu, for its grid, a rest and ties; under them one panel, the selected note's options on the kit and the strokes on the darbuka (beside Play sideways); and Play bar N, which repeats the bar being edited as the squares light up, with the bin and the bar menu. Nothing covers the squares. The saved loop stays as it was, and is set on Practice. The notation stays in place on the desktop. On a phone, the notation becomes one long line, as Written or Played as it was, with the bar being edited in the middle and part of the bars either side: it follows the swipe, and a tap on a bar or its number goes there. Adding a note, a mark or Play doesn't move it. Hands on the staff are swapped only while editing. Practicing on the desktop, an exercise too long for the sheet turns half a page at a time while it plays, like a music stand: when one half of the page starts playing, the other half takes the lines after it, so the line being read never moves. Built-in exercises remain read-only and offer Copy to Library to make an editable exercise.
_Avoid_: Practice view, focus mode, full screen, stage mode

**As written**:
An exercise's line alone, as it was entered: straight, on the snare and kick rows, with no groove layer and no feet. When the exercise is played differently (swing, a pattern, the bass drum or the hi-hat foot is on), a Written | Played switch lets the notation view show it (ADR 0016).

**As played**:
An exercise as the drummer hears it: swung onto the triplet grid, with the groove layer and the feet. The notation view shows it unless As written is chosen; when nothing changes the line in playback, the two are the same.

**Limbs view**:
The desktop's third choice beside Written and Played: the line as written, and under every line of it what each limb plays, each hit directly below the written note it is played with. First the count (every beat, and other steps only where something is played), then a row per limb that plays anywhere in the exercise (ride or hi-hat with the right hand, snare with the left, or both hands with no cymbal, kick with the right foot, hi-hat with the left foot). A cymbal is a cross, small and thin when soft; a drum is a dot, larger for an accent and in parentheses when soft. With sticking on, a snare hit is printed as its R or L, as the rows take the sticking's place. The playhead line runs down through the rows. Each line of music has room for the rows whichever choice is shown, so switching moves nothing. Read from the same played groove the audio uses. A phone shows it as played.
_Avoid_: Piano roll, grid view

**Hands part**:
Everything on the staff played with the hands (snare, ride, hi-hat), written stems up as one rhythm: hits that land together share a stem, and a rest appears only where no hand plays. In a bar where the feet only play with the hands, or never do (a linear fill such as `RLKK`), the feet's notes hang on its stems too (one voice).
_Avoid_: Upper voice

**Feet part**:
Everything on the staff played with the feet (bass drum, hi-hat foot), written stems down below the hands part with its own rests, in a bar where a foot plays without the hands. Otherwise the feet join the hands part.
_Avoid_: Lower voice

**Playhead**:
The line across the staff during playback that marks the position of the latest hit, from any instrument.

**Bar editor**:
Where the user enters and edits an exercise, one bar at a time, under the sheet while editing: a column per beat with its grid, the snare and kick rows of grid positions, the position names and the hands under the hits, under a toolbar with the sticking pattern box, Fill bar and Kicks in the gaps. Clicking an empty position, or one a note is held through, adds a hit and selects it; clicking a hit selects it (the **Selected note**), and clicking it again removes it; dragging a note right sets its hold. On a phone the bar shows as a tray a beat in the editor sheet, and a tap does the same. The notation view mirrors it. Entry is the grid only (ADR 0009). The app decides the spelling (notes, rests, dots, ties). On the darbuka it's the bar's **Steps** under the **Stroke choice** instead, at the same height; on a phone a tray a beat, as the kit's are, with the strokes under them.
_Avoid_: Grid editor, beat strip, sequencer, piano roll

**Step**:
A sixteenth of a darbuka bar in its bar editor, four to a beat: struck (its stroke's letter on the stroke's colour), held (a dash) or a rest (a dot). The **selected step** is the one last tapped or moved to, ringed in the selection blue; the keys act on it. Unlike the kit's **Selected note**, it can be a rest.
_Avoid_: Cell, slot, tile

**Stroke choice**:
What a tap on a step writes: Dum, Tek, Ka or **Hold**, chosen first, over the steps (on a phone, under them, in the panel where the kit has the note's options) or with D, T, K and -. Choosing a stroke plays it. A stroke goes on an empty step, takes the place of another, splits a hold it lands in, and is cleared by a tap with the same stroke. Hold lengthens the stroke just before the step, or ends a hold there. A drag from a stroke sets its hold whatever is chosen. It isn't saved.
_Avoid_: Tool, brush, armed stroke, mode

**Selected note**:
The struck note the bar editor rings in the selection blue, which the **Note inspector** and the keys act on: A, G, F, D, O and Z toggle its marks, H cycles its hand (Auto, the other hand, Auto), Delete or Backspace removes it (its hold with it), and the arrows select the struck note before or after it, or the other row's at the same place. It follows its note through edits and clears when the note goes; it isn't saved.

**Note inspector**:
The top of the inspector while editing: the selected note, named by its row and place ("Snare · bar 2, beat 2 &"), with its Hand (Auto shows the computed hand), Dynamic, Grace, Roll and Hold (a kick has only Hold), then the bar being edited: each beat's grid, the tie over the barline into it, and Duplicate, Copy, Paste over and Delete. The practice sections fold under them while editing.
_Avoid_: Note panel, properties
_Avoid_: Cursor (the beat the keys and pastes start from)

**Beat figure**:
One of the 22 one-beat rhythms the speller knows (e.g. two eighths, or a triplet with the middle note left out), defined only by where its hits fall on a sixteenth or triplet grid; each note holds until the next hit or the end of the beat. Internal to the app since ADR 0009: the drummer never picks one, but a beat whose hits match one is written with its default holds.
_Avoid_: Cell, pattern

**Hold**:
How long a note is written to last. On the kit it defaults to the next hit or the end of the beat. Drag to set it, including across beats, and use “Tie over the barline” on the next bar's first beat to continue into that bar. On the darbuka a new note on an empty **Step** lasts one sixteenth. Choose Hold or drag to lengthen it up to the next stroke or the barline. A hold never stretches or repeats the sound.
_Avoid_: Length, sustain

**Note mark**:
Something a struck snare note carries besides its rhythm, drawn on the staff and shown in small print on its grid position in the bar editor: a dynamic (an **Accent** or a **Ghost note**), a **Grace note** or a **Roll stroke** (ADR 0017). A tied continuation carries none, and neither does a kick.
_Avoid_: Articulation, ornament

**Accent**:
A note mark: the note is played from the snare's accent band, louder than the normal notes around it, and drawn `>` just above its stem, level across a beam group. A note is accented or a ghost note, never both: each replaces the other.
_Avoid_: Emphasis, stress

**Ghost note**:
A note mark: the snare note's soft dynamic, the other of the **Accent**. It's played from the snare's ghost band, softer than the normal notes and than a grace note, and drawn with parentheses round its notehead (only the snare's, in a chord). It sets the level of every stroke the note plays, a double's second stroke and a buzz too; its grace notes keep the grace level.
_Avoid_: Soft note, dead note

**Grace note**:
A note mark: a **Flam** (one grace note) or a **Drag** (two), each replacing the other. They are played soft from the snare's grace band a short fixed time ahead of the note, by the other hand, and drawn small just before it: a flam's slashed, a drag's two beamed with no slur. The sticking prints their hands small and in lower case before the note's (`lR`, `llR`).
_Avoid_: Ornament, ruff

**Roll stroke**:
A note mark: a **Double** or a **Buzz**, each replacing the other, played by the note's own hand. A double is two strokes, the second halfway through the note's time (its tied continuations too), at the normal level (the ghost level on a ghost note); it's drawn as one thin slash across the stem. A buzz is one stroke from the snare's buzz strokes, drawn as a Z across the stem. Both sit on the stem between its top notehead and its beam or flag.
_Avoid_: Tremolo

**Grid position**:
One place a hit can fall within a beat: one of its four sixteenths, or one of its three triplet eighths when the beat is on the triplet grid. Each beat is on one grid or the other; only the downbeat is on both.
_Avoid_: Cell, step, slot

**Selected note**:
The one struck note the editor acts on, picked by clicking a hit (ADR 0020); clicking it again removes it. Its hand, note marks and hold are set in the inspector or with keys; the arrow keys move the selection to the next or previous struck note in its row, across bars, and up or down to the other row. It follows its note through edits to its hold and grid switches that keep it, and is cleared when the note goes. A selection is always a hit, never a hold, a rest or a tied continuation. On a phone held upright, tapping an empty or held position adds a hit and selects it, and the **note strip** under the squares shows its options as the signs they put on the staff (Accent, Ghost, Flam, Drag, Hand, Remove). The strip is always there, and says how to add a note when none is selected. Tapping a beat's card outside its squares, or going to another bar, deselects.
_Avoid_: Cursor, focus, active note

**Click**:
The exercise's metronome sound: every beat of the bar, with beat 1 accented. The Metronome screen has its own clicks.
_Avoid_: Beep, tick

**Count-in**:
One bar of click, in the exercise's time signature, played before an exercise starts.

**Call and response**:
Playing the **Loop range**, then leaving the same bars silent for the drummer to play back, over and over. The app's pass is the **call**, labelled **LISTEN**, and the drummer's the **response**, labelled **PLAY**. Each is a **turn**. Line, groove and click are all silent in the response, while the beat count, bar shading and page turns carry on. The label shows while playing, at the top left of the sheet or in the **Stand view** header, even with the beat count off. Off at first, switched in the Inspector's Playback section or the phone's settings, on this device. Editing has no response.
_Avoid_: Trading, echo, question and answer

**Beat count**:
The large count of the bar's beats (1 2 3 4 in 4/4) in the notation view's top-right corner while an exercise plays: the beat being heard is enlarged, beat 1 is in the accent colour, and **count-in** shows beside it during the count-in. On by default. Switch it off in Appearance on the desktop or under Display in Practice settings on a phone.

### Metronome

**Screen**:
What the app shows. The desktop switches between **Practice** (the exercise, its notation and editor) and **Metronome** in the header and reopens on the last one shown. A phone opens on **Home**. A reload in the same tab returns to Home, Practice or Metronome, whichever was showing. With session storage blocked it opens on Home (ADR 0014, 0022).
_Avoid_: Mode (that is light or dark)

**Pattern strip**:
An exercise's rhythm at a glance in the library: a mark per struck snare note on its grid position, wider where it's held, and a thin line under each bar, over its first four bars. Kicks are left out so it stays readable. Muted, or the selection blue on the open exercise. A darbuka exercise has a mark per stroke in the stroke's colour, the Dum taller than the Tek and the Ka, over a thick blue line when it's open; its rows have one on the desktop too.
_Avoid_: Thumbnail, preview

**Tab bar**:
At the foot of a phone held upright, **Home**, **Practice** and **Metronome**. Opening an exercise from Home goes to Practice. Sideways, a rail down the left holds the same three as icons, with the clean runs and the screen's settings at its foot except on Home.
_Avoid_: Bottom nav

**Metronome**:
The screen that plays a click on its own, with its own BPM, time signature, clicks per beat, beat levels, sound and visual, remembered on the device. Not part of any exercise. Both layouts have beat blocks with the bounce over them, Meter and Clicks, the tempo wheel with − and + beside it, and Tap, Play and Gap. On a phone the foot is a panel like the **Practice panel**: Play, then Tap, over a strip of Meter, Clicks and Gap; sideways, − and + move into it, either side of Tap. On a phone the settings button or a swipe left slides in Metronome settings for click sound, volume, visual and trainer, and a swipe right closes them. On the desktop More opens the panel on the right and the speaker opens sound and volume.

**Gap**:
On the Metronome, a repeating cycle of bars with the click (**Bars on**) and bars with every click silent (**Bars off**). It starts off, with one bar each way. Both lengths are 1 to 16 bars, saved on this device. Choose them under Trainer in Metronome settings (More on the desktop). Play starts with the click. Changing the cycle or meter starts it again on the next available downbeat. The beat blocks and selected visual keep time during silence. Practice has its own click.

**Ramp**:
On the Metronome, increase the tempo by **Add** (1 to 20 BPM) after **Every** interval (1 to 16 bars) and hold at **Target** (20 to 300 BPM). Ramp starts off. The defaults under Trainer are 5 BPM every 4 bars up to 120 BPM. With **Gap**, silent bars count but an increase due in silence waits until the click returns. The next interval starts there. Lowering Target never slows a run. Turning Ramp off holds the current tempo until Stop, which restores the saved start. Changing tempo by hand during a run turns Ramp off and saves the new start. While stopped, it only sets the start.

**Metronome visual**:
What shows the beat besides the lit block: **Bounce** (the default), a dot that arcs from block to block and lands on each exactly on its beat, timed from the audio clock; **Ring**, the tempo wheel's dot for the beat lit; **Flash**, a band across the top on beat 1 or on every beat; or Off. A moving marker with a clear landing drives timing nearly as well as sound, where flashes do poorly (Iversen et al. 2015; Hove et al. 2013).
_Avoid_: Animation, light

**Time signature**:
An exercise's beats per bar, written at the start of its staff: 4/4, 3/4, 2/4, 6/8 or 12/8, and 4/4 for a new exercise. It is part of the exercise, not a practice setting: changing it cuts each bar to its first beats or pads it with rest beats, and can be undone. The metronome has its own, any of 1–16 over 2, 4, 8 or 16, its BPM counting that note value.

**Compound time**:
6/8 and 12/8: two or four beats to the bar, each a dotted quarter of three eighths. The BPM, the click and the beat count follow the dotted quarter. Each beat's eighths are the triplet grid's positions, written without the "3", and nothing is swung (ADR 0015).
_Avoid_: Triple time

**Beat level**:
How a metronome beat plays: Accent, Normal, Soft or Off, set by tapping its beat block. Accent is the loudest, high click; Normal is the same high click, quieter, a lighter accent; Soft is exactly a Soft click between the beats. A changed time signature resets them to beat 1 Accent and the rest Soft.
_Avoid_: Volume (for a single beat)

**Clicks per beat**:
How many clicks each metronome beat has (1, 2, 3, 4 or 6), the beat itself and the rest evenly between, drawn as one beat: a line to the next beat with a dot where each click falls, under its counting syllable (1 e & a, 1 trip let). The beat's own mark is set by its block; each other dot is tapped to cycle Soft (the same low click as a Soft beat), Normal and Off. A common rhythm is named ("the shuffle"), and Start from shortcuts (Quarters, Eighths, Triplets, Shuffle, Sixteenths, Dotted, Gallop, Sextuplets) set the clicks. It replaced twelve subdivision pictures, which a stored metronome is read as.
_Avoid_: Subdivision (the old pictures), pattern

### Sticking

**Sticking**:
The hand (R or L) assigned to each note of the snare row, with K under each kick that no hand plays with. It belongs to the exercise as printed, not to a playback pass: every loop repeat, and any loop range, plays the printed hands.

**Sticking off**:
A sticking mode in which no hands are shown, for lines where the other hand is busy with the groove (e.g. right hand on the ride, left hand comping).

**Alternate sticking**:
Sticking that strictly alternates hands over the notes actually played, ignoring rests and tied continuations, and carrying on across bar lines.

**Natural sticking**:
Sticking where each hand is bound to a grid position, so the hands keep moving through rests. The grid is chosen per beat (the finest subdivision used in that beat). Straight beats (eighths, sixteenths) always start on the lead hand; a run of back-to-back triplet beats alternates continuously, starting on the lead hand.
_Avoid_: Hand-to-hand

**Lead hand**:
The hand that plays the first grid position under natural sticking, or the first note under alternate sticking; R by default. Lead hand L mirrors every hand, the sticking overrides too, so an exercise can be practiced leading with either hand. On the darbuka it plays the Dum and the Tek, and the other hand the Ka.

**Sticking pattern**:
A short run of R, L, K (kick) and `.` (rest), such as `RLRK`, laid on a grid (sixteenths or triplets) and repeated through a bar or an exercise by a **pattern fill**, which writes the typed hands as the sticking. In the sticking line under the staff, a kick that isn't played with a hand shows K.
_Avoid_: Permutation, rudiment

**Kicks in the gaps**:
Turning every grid position where neither row strikes into a kick, on the grid each beat is already on: a GRID line such as `RLRL RL.L` becomes `RLRL RLKL`.

**Sticking override**:
A hand the user has set manually on one note, replacing the computed sticking; always the hand opposite the one computed when it was set. It is stored as for a right lead, and with **Lead hand** L it is shown and played mirrored (ADR 0018). Hidden but kept when sticking is off. Only the snare row's notes carry one.

### Groove

**Groove layer**:
Extra drum-set instruments (e.g. jazz ride pattern and hi-hat on 2 & 4) written on the same staff as an exercise's notes, in the hands part or the feet part, and played back with it.
_Avoid_: Overlay, accompaniment, backing

**Pattern**:
The part of the groove layer played on the hands, the same in every bar, picked by name from a list grouped by style (Jazz, Rock & pop…) that shows only the patterns fitting the time signature: **Ride** (the jazz ride) and **Hi-hat 8ths**, or none. A pattern has no feet of its own. Picking Ride on a straight exercise also sets Triplet swing, and the hi-hat foot to 2 & 4 if it was off (in 4/4); the picker says so, with an Undo.
_Avoid_: Groove preset (its old name, which also held the feet)

**Bass drum**:
A practice setting under the Groove group's **Feet**: off, or **feathered**, played softly on every beat (each dotted quarter in compound time), with any pattern or none. The kick row's notes are the exercise's own bass drum; this is the groove's.
_Avoid_: Kick (the kick row)

**Hi-hat foot**:
A practice setting under the Groove group's **Feet** that plays the hi-hat pedal in every bar (on 1, on the beats, 2 & 4 or the &s), with any pattern or none (ADR 0010). Only what fits the meter is offered: 2 & 4 only in 4/4, and 1 or the beats in compound time. Under a pattern it is written as part of the groove; with none, as an ostinato under the line (ADR 0012).
_Avoid_: Hi-hat row, chick

**Swing feel**:
Playback where off-beat eighths are delayed into a long-short (triplet-like) feel; the opposite is straight feel.
_Avoid_: Shuffle

**Swing amount**:
How long the first eighth of each beat is, as a share of the beat: 50% is straight (where a new exercise starts), 66.7% is triplet swing (set when Ride is picked on a straight exercise). It is the amount at slow and medium tempos; playback eases it toward straight as the tempo rises. Notated triplets are never swung. It is picked from three presets, **Straight** (50%), **Triplet** (66.7%) and **Dotted** (75%), or as a **Custom** amount anywhere from 50% to 75%; an amount that isn't one of the three is a custom one.
