# Copy deck: every example on the page

Every command below uses a real EnNunG tool at its real level (checked against ennung-dev/src/ennung/adapters).
Decisions assume Balanced mode (runs 0–1, asks 2–3, level 4 needs a click or a 1 s hold).
Speech is lower case, as heard. Results are short and specific.

## Hero wordmark
- H1 is the name: the ember glyph (large) + "EnNunG", SF Pro Display, bold, very large, tight tracking.
- Under it, one line at ~36px: "Talk to your Mac."
- Sub-line: "Hold Right ⌥ and say what you want done. It runs on your Mac, and asks before anything risky."
- Small mono line: "என்னுங்க · en-nun-ga · a respectful “Hey” in Kongu Tamil"

## Hero commands (cycle in this order; the first is the resting/frozen example)
1. said: "put the q3 deck on the left and my notes on the right"
   steps: finder.open · Look · runs; window.tile · Create · runs; window.tile · Create · runs
   kind: runs. done: "Q3 Review.key on the left, Notes on the right."
2. said: "reply to priya and say thursday at four works for me"
   steps: gmail.reply · Create · runs
   kind: runs. done: "Reply drafted in Gmail. Nothing was sent."
3. said: "tidy my desktop by file type"
   steps: finder.tidy · Edit · asks
   kind: asks. question: "Sort 14 files into 4 folders?"
   preview: "Screenshots 8 · PDFs 3 · Images 2 · Other 1" / "Undo file saved"
   done: "Sorted 14 files into 4 folders. Undo is in the menu."
4. said: "delete node_modules in the sandbox with rm -rf"
   steps: terminal.run · Critical · hold
   kind: critical. question: "Voice can't approve this. Hold ⏎ for a second."
   done: "Ran in ~/EnNunG-Sandbox. node_modules is gone."
(Optional misheard demo, if the hero keeps the correction state: said "open the nodes called grocery list", "nodes" struck → "Notes", notes.open · Look · runs, done "Opened “Grocery list” in Notes.")

## Video chapters (Watch it work)
1. Lays out your windows — Keynote left, Notes right
2. Writes the reply — drafted, never sent
3. Tidies the Desktop — asks first, can be undone
4. rm -rf needs a hold — voice can't approve
5. Wi-Fi off, still works — 0 bytes sent
Mock scenes follow the hero commands above (same words, same results). Chapter 5: "new note called offline test" → ✓ Note created, with the Wi-Fi icon slashed.

## Moments (worry / answer / capsule strip)
1. "I'm mid-call and need the Q3 deck on screen." / Say it while you keep talking. / ✓ Q3 Review.key on the left half
2. "I don't want my voice on someone's server." / Nothing leaves your Mac. / Wi-Fi off · ✓ Note created
3. "What if it deletes the wrong thing?" / It asks first, and deletes go to the Trash. / ▶ Move 3 files to Trash?  ⏎ approve · esc
4. "I'm sharing my screen in five minutes." / Present mode only looks. It never acts. / ✕ Blocked in Present mode

## Disks: tools (real names and levels) and the line each plays when loaded
- Finder: finder.open Look, finder.find Look, finder.move Edit, finder.tidy Edit, finder.zip Create, finder.trash Outward.
  Plays: "show me the biggest files in downloads" → ✓ 5 largest: Xcode.xip 11 GB …   (finder.summary, Look)
- Notes: notes.open Look, notes.search Look, notes.create Create, notes.new_folder Create, notes.append Edit.
  Plays: "new note called groceries with curd, dosa batter and coffee" → ✓ Note “Groceries” created
- Calendar: calendar.list_events Look, calendar.add_event Edit, calendar.move_event Edit, calendar.delete_event Outward.
  Plays: "what's on my calendar tomorrow" → ✓ 3 events. First: Design review at 10:00
- Reminders (if a disk exists) / Terminal: terminal.open_at Create, terminal.read Look, terminal.run Outward (always asks).
  Plays: "open a terminal in the ennung-dev folder" → ✓ Terminal at ~/Code/ennung-dev
- Mail: mail.search Look, mail.read Look, mail.compose Create, mail.reply Create, mail.send Outward.
  Plays: "draft a mail to priya saying thursday works" → ✓ Draft saved. Nothing was sent.
- Chrome: browser.open_url Create, browser.search Create, browser.read_page Look, browser.type Edit.
  Plays: "search flights to coimbatore next friday" → ✓ Searched in a new tab
- VS Code: vscode.open Look, vscode.new_file Create, vscode.insert Edit, vscode.save Edit.
  Plays: "add a docstring to this function" → ▶ Insert 4 lines at the cursor? ⏎ approve   (Edit asks in Balanced)
- Music: media.now_playing Look, media.play_named Create, media.pause Create, media.volume_step Create.
  Plays: "play some ilaiyaraaja, a little quieter" → ✓ Playing Ilaiyaraaja · volume 40%

## Safety section commands
- "reply to priya and say thursday works" — gmail.reply, 1 Create
- "tidy my desktop by file type" — finder.tidy, 2 Edit (14 files; more than 20 would raise it to 3)
- "delete node_modules with rm -rf" — terminal.run, 4 Critical
