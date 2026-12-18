# The same library everywhere, and a desktop app

**Status:** the desktop app is under way. Syncing is proposed, waiting for the owner's go-ahead.

## What the owner asked for

- The app on the desktop "without the webapp, similair to discord", on Windows and Mac, not built with Electron.
- The same grooves and history in every app: "it should leave off where i was whether i was on phone, laptop, or pc".
- For everyone in the end, for the owner alone first.
- Later, a "community browser" where people post the comping they've been practicing, for others to copy.

## The order

**The owner, 18 December 2026: the desktop app first, then syncing.** So steps 4 and 5 below come before step 1. Until syncing is built, Export and Import move exercises into the desktop app.

Why syncing was proposed first: a desktop app keeps its own storage, so without syncing it opens on an empty library. Syncing also helps at once: the website on the phone, the laptop and the PC share one library before any new app exists.

## Today

- Everything is saved in the browser's IndexedDB, behind one interface, `AppStorage` in `src/app/repository.ts`.
- An exercise has no time of its last change, so two copies can't be compared.
- A built-in exercise is never stored. Its clean runs are, but the tempo, loop and groove set on it are lost when the app restarts.

## Syncing

The app keeps saving on the device first and works offline as it does now. Signing in is optional.

### What follows you

| Follows you | Stays on the device |
|---|---|
| Your exercises, with their tempo, loop and groove | Volumes |
| Folders | Light or dark |
| Clean runs, the built-ins' too | Sidebars, folded sections and other layout |
| The tempo, loop and groove set on a built-in | Notation display settings |
| The exercise and the screen you were on | |
| The Metronome's settings, count-in, call and response | |

### Leaving off where you were

When the app opens or comes back to the front, it looks for a newer place from another device. If there is one, it opens that exercise with its tempo, loop and groove. It never does this while something is playing or an edit isn't saved. Play starts from the loop's start, as now; the beat you stopped on isn't kept.

### When two devices change the same thing

Nothing you wrote is ever lost silently.

| Clash | What happens |
|---|---|
| Different exercises | Both are kept |
| The same exercise's tempo, loop or groove | The latest wins |
| The same exercise's notes | The latest keeps the name, and the other is kept as a copy beside it |
| Clean runs | All are kept. One you removed stays removed. |
| Deleted on one, notes changed on the other | The exercise is kept |
| One from a newer version of the app | Left alone, as now |

"Latest" goes by when each device made the change. A change sent to the store names the version it was based on. If the store has moved on, the app fetches, merges and tries again, so a wrong clock can't make it overwrite something it hasn't seen.

### Signing in

An email address and a code sent to it. No password. The same screen works on the website, in the desktop app and in an iPhone app, with no jump to a browser. It also avoids Apple's rule that an app offering Google sign-in must [offer a more private one too](https://developer.apple.com/app-store/review/guidelines/#login-services).

- The first sign-in on a device adds its library to the account.
- Signing out asks whether to keep the library on that device.
- A device's library belongs to one account. Signing in with another never mixes them.

### Where it's kept

**Supabase**: a Postgres database with sign-in built in, and [rules in the database](https://supabase.com/docs/guides/database/postgres/row-level-security) that let each person reach only their own rows.

One table holds a row for each exercise, folder, clean run and the rest: owner, kind, id, the JSON we already export, version and a deleted mark. Only the publishable key goes in the app. This repo is public, so the secret key never goes near it.

| | Free | Pro |
|---|---|---|
| Price | $0 | [from $25 a month](https://supabase.com/pricing) |
| People | 50,000 a month | 100,000 a month |
| Database | 500 MB | 8 GB |
| Pauses when unused | [After a week of low activity](https://supabase.com/docs/guides/platform/free-project-pausing) | Never |

Free is enough for the owner alone. If it pauses, the app carries on from the device's own copy, and syncing resumes once the project is restored by hand.

**Cloudflare** was the other choice. Its [free plan](https://developers.cloudflare.com/d1/platform/pricing/) is generous, but we'd have to add and look after the sign-in ourselves, which is the part most dangerous to get wrong.

## The desktop app

**Tauri 2.** It puts the app we have in its own window, using the web engine already in the system: [Edge's on Windows, Safari's on the Mac](https://v2.tauri.app/reference/webview-versions/). Electron ships a whole Chromium with each app, so its downloads are much bigger.

It is still web technology inside, as Discord is. What makes it an app is what's round it:

- Its own window, icon and taskbar or Dock place, opening where it was left
- Everything on the computer, so it opens offline and with no page loading
- No browser right-click menu, and no shortcuts that reload or zoom the page
- The Mac's menu bar, and the system's own window for Import and Export
- One window: opening it again brings it to the front
- Updates from inside the app

### What to prove first

The click must stay steady with the window minimised, on both systems. Safari's engine is the bigger question, as the desktop layout has only been checked in Chrome. If the Mac can't do it, the sound moves to Rust.

### Building and installing

- The PC needs Rust and [Microsoft's C++ Build Tools](https://v2.tauri.app/start/prerequisites/). The Mac version is built on the Mac or by GitHub.
- Without a certificate, Windows [warns before a downloaded installer runs](https://v2.tauri.app/distribute/sign/windows/). Fine for the owner.
- For anyone else on a Mac it needs [Apple's developer account](https://v2.tauri.app/distribute/sign/macos/), $99 a year.

## Steps

Each is useful on its own.

1. **Ready to sync.** Note when each thing changed, remember deletions, and keep the tempo, loop and groove set on a built-in. The merge rules go in `src/core/`, with tests for every row in the table above. No account needed.
2. **The online store and sign-in.** The owner makes the Supabase project. Tests prove that one person can't read or change another's rows.
3. **Syncing on the website.** Phone, laptop and PC, for the owner alone: new sign-ups are closed. A picture of the sign-in and its place in Settings comes first.
4. **The desktop app on Windows**, after the sound test.
5. **The desktop app on the Mac.**
6. **Open to everyone.** Our own email sender, as Supabase's [only writes to the project's team, twice an hour](https://supabase.com/docs/guides/auth/auth-smtp); deleting your account in the app; a privacy page; limits on size and use; the paid plan; signed installers.

7. **The community browser**, below.

The [native iPhone app](../native-ios/spec.md) uses the same store. It can come before or after step 7.

## The community browser

An idea so far, not a design. It needs accounts for everyone, so it can't come before step 6. What it means for the steps before it:

- **A post is a separate, public copy**, in its own table. The private library stays private, and no rule ever opens it to others.
- **Posting sends the notes, tempo and groove**, never clean runs, folders or the email address. Posts carry a name the drummer picks.
- **Copying puts an ordinary exercise in your Library**, yours to change, saying whose it was. It doesn't change when the original does.
- **A post is checked like an import**, as it comes from a stranger.

Finding one: by instrument, style, time signature, tempo and how hard it is, with Play before you copy. No comments or messages at first, as they bring most of the moderation.

Two things to settle before building it:

- **Moderation.** For an app with posts, Apple asks for [a filter, a way to report, blocking, and contact details](https://developer.apple.com/app-store/review/guidelines/#user-generated-content). Someone has to answer the reports.
- **Other people's music.** The app is for typing in lines from drum books, and a published line may not be the drummer's to post. It needs a rule people agree to before posting, and a way to take a post down.

## Must not be lost

- The app works with no account and no internet, exactly as today.
- Before its first sync a device keeps a copy of its library, in case a merge goes wrong.
- No exercise leaves the device until the owner of it signs in.
