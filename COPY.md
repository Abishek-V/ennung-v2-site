# Copy deck v2 (approved direction: written by the person who built it)

Voice: one person showing you a tool they built for their own Mac. Normal sentences of varied length,
specific scenes, the occasional dry or Tamil touch. Say each claim once, where it matters.
Never: stacked fragments ("Fast. Local. Safe."), "It X. It Y." rhythm, lists of three for effect,
slogans, "seamless", "powerful", "AI-powered", "magic", em-dash flourishes, all-caps labels.
Example commands and results come from `src/data/plans.json` (real `ennung plan` output); where a
line below quotes a result, use the captured one if it differs.

## Pinned header (stays on screen)
Wordmark (small) · How it works · Apps · Safety · Install · GitHub
After the hero scrolls away, the header's centre shows the current section's name in a tiny capsule
(e.g. "● Safety"), like the app's state word.

## Hero  (icon: none, the wordmark is the image)
- Wordmark: EnNunG (logo A)
- Line: Hold a key and tell your Mac what to do.
- Body: EnNunG listens while you hold Right Option, works out the steps and does them in your apps.
  Anything that sends, deletes or runs a command waits for your OK, and none of it needs the internet.
- Buttons: "Copy install command" (→ "Copied") · "See it work (40 s)"
- Small: Free and open source · Apple silicon Macs · என்னுங்க (en-nun-ga) is how people in Kongu Nadu say a polite “hey”.
- Capsule at rest: "Hold ⌥ to talk"
- Hero commands, in order, all from plans.json (planned correctly; never show a flagged plan):
  1. "remind me to call amma at six" → reminders.add (Create, runs) → "Reminder set: Call Amma, today at 6:00 PM"
  2. "open the nodes called grocery list" → heard fix "nodes" → "Notes" → notes.open (Look, runs) → "Opened “Grocery list” in Notes"
  3. "play some ilaiyaraaja, a little quieter" → media.play_named + media.volume_step (Create, runs) → "Playing Ilaiyaraaja, volume down a step"
  4. "tidy my desktop by file type" → finder.tidy (Edit, asks) → panel "Tidy the Desktop by file type?" → "Tidied the Desktop. Undo is in the menu."
  5. "delete node_modules in the sandbox with rm -rf" → terminal.run (Critical, hold) → "Ran in the sandbox. node_modules is gone."
  Under the plan rows, a small mono line: "planned in 0.2 s on the fast path" or "planned in 1.8 s by the local model" using the captured plan_ms.

## How it works (id="video", icon: play)
- H2: Forty seconds, one take
- Line: Recorded on a MacBook Air with the Wi-Fi switched off, so nothing you see is waiting on a server.
- Chapters: Fixes a name it misheard · Two jobs in one sentence · Tidies the Desktop · Won't take “yes” for rm -rf · Still works offline
  (sub-lines: “nodes” becomes Notes · plays Ilaiyaraaja, turns it down · asks first, can be undone · needs a one-second hold · “what's on my calendar tomorrow” with Wi-Fi off)

## The capsule (id="capsule", icon: notch)
- H2: It lives in the notch
- Line: The black capsule is the whole interface. Click through what it shows, from the moment you press the key to the moment it's done.
- State captions (one under the stage, changes with the state):
  - Rest: Sitting quietly beside the camera until you hold the key.
  - Listening: Your words appear as you say them.
  - Heard: When it mishears a name, it fixes it and shows you what it changed.
  - Understanding: Planning on your Mac's own GPU.
  - Waiting: Anything risky stops here until you answer. Thirty seconds of silence counts as no.
  - Acting: Each step shows up as it runs.
  - Done: A one-line receipt, then it folds back into the notch.
  - Blocked: In Present mode it only looks, so nothing pops up while you share your screen.
- Menu bar caption: The glyph in the menu bar says the same thing at a glance. Click it for the menu.

## Where it helps (icon: mic-wave)
- H2: The small moments it's built for
- 1. You're in the middle of a thought and don't want to leave the editor. → Hold the key, say “remind me to call amma at six” and keep typing. The reminder is there when you look.
- 2. You'd rather your voice didn't go to a data centre. → Speech becomes text on your Mac's GPU. Turn the Wi-Fi off and it works the same.
- 3. You're worried it'll delete the wrong thing. → Deletes go to the Trash, never rm. Bulk moves show a dry run first and leave an undo file.
- 4. You're about to share your screen. → Switch to Present mode and it will only look. Actions are blocked outright, not even asked about.

## Apps (id="apps", icon: floppy-disk)
- H2: Every app it knows is a disk
- Line: Pull one out to read exactly what EnNunG may do in that app, and how careful it is about each thing. Drop it into the notch to try a real command.
- Panel hint: Drag a disk up into the notch, or click one to read its label.
- Blank disk: "Your app here" / "one Python class adds an app"
- Loaded lines: the captured plans for each app's sentence (only ones plans.md marks correct). Disks with no correct capture show their tool list only, with the line "No recorded example yet" omitted entirely — simply don't offer Load for them.

## Safety (id="safety", icon: shield-levels)
- H2: You set how careful it is
- Line: Every step gets a level, from 0 (just looking) to 4 (can't be undone). Your mode decides which levels go ahead on their own and which wait for you.
- Mode notes: Easy: looks, creates and edits go ahead; sends, Trash and commands wait. · Balanced: looks and new things go ahead; edits and anything outward wait. · Deep work: only looking goes ahead. · Present: only looking goes ahead, and everything else is blocked.
- Commands to pick from (real plans): "remind me to call amma at six" (reminders.add, 1) · "tidy my desktop by file type" (finder.tidy, 2) · "delete node_modules in the sandbox with rm -rf" (terminal.run, 4). Show the captured decision for each mode from plans.json.
- Facts (icons: hold-ring, undo, lock):
  - Level 4 steps need a click or a one-second key hold. Saying “yes” won't do it.
  - If you don't answer within 30 seconds, the answer is no.
  - Text it reads in emails and web pages is treated as text, never as instructions.

## Install (id="install", icon: terminal)
- H2: Install
- Line: You need an Apple silicon Mac and uv. The speech and planning models download the first time it runs, so keep about 10 GB free.
- Commands: `uv tool install git+https://github.com/Abishek-V/ennung-dev` # installs the ennung command · `ennung doctor` # checks permissions and models · `ennung run` # hold Right ⌥ and talk
- Permissions: macOS will ask for the microphone, Accessibility, Input Monitoring, Automation and Calendars. EnNunG never asks for Full Disk Access.

## Compared (icon: wifi-off)
- H2: How it differs from cloud assistants
- Where your voice goes: Sent to their servers | Stays on your Mac
- Without internet: Stops working | Works the same
- Before it acts: Depends on the assistant | Waits for you on anything that sends, deletes or runs a command
- What it costs: Usually an account, often a plan | Free, Apache 2.0, no account
- The code: Closed | Open, and every safety rule is readable

## Questions (icon: none per item; section icon: check-capsule)
- Will it run on my Intel Mac? — No. The speech and planning models need Apple silicon. Any M-series Mac with 16 GB of memory works.
- Is it always listening? — No. The mic is open only while you hold Right Option. There's an optional wake phrase, and even then the audio stays in memory and is never saved.
- Which apps can it drive? — Finder, Notes, Calendar, Reminders, Contacts, Terminal, VS Code, Mail, Gmail and Docs in the browser, Chrome, Safari, Firefox, Music and Spotify, plus the menus of any other app.
- What if it gets something wrong? — A wrong plan shows up in the panel before it does anything, as long as it's above your mode's limit. Moves and tidies leave an undo file, and deletes go to the Trash.
- Can I teach it a new app? — Yes. An app is one Python class listing its tools and how risky each one is. The README walks through one.
- Does it understand other languages? — English only for now.

## Footer
- Wordmark + glyph.
- Line: EnNunG is open source under Apache 2.0. என்னுங்க is how people in Kongu Nadu say a polite “hey”, which felt right for something you talk to all day.
- Links: GitHub (repo) · README (repo#readme) · Licence (repo/blob/main/LICENSE) · Report a bug (repo/issues/new)

## Disk loaded lines (final, all real captures from plans.json)
- Finder: "show me the biggest files in downloads" → finder.summary (Look, runs)
- Notes: "new note called groceries" → notes.create (Create, runs)
- Calendar: "what's on my calendar tomorrow" → calendar.list_events (Look, runs)
- Terminal: "open a terminal in the ennung-dev folder" → terminal.open_at (Create, runs)
- Gmail (rename the Mail disk to Gmail; tools gmail.search 0, gmail.read 0, gmail.compose 1, gmail.reply 1, gmail.send 3): "search my mail for the electricity bill" → gmail.search (Look, runs)
- Chrome: "search flights to coimbatore next friday" → browser.search (Create, runs)
- VS Code: "open the ennung-dev folder in vs code" → vscode.open (Create, runs). Second example for the panel: "save this file" → vscode.save (Edit, asks)
- Music: "play some ilaiyaraaja, a little quieter" → media.play_named + media.volume_step (runs)
Show the real level from plans.json (e.g. vscode.open captured as level 1), not the table default.
