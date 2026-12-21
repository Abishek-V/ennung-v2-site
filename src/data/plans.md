# Real EnNunG plans for the landing-page examples

Captured 2026-12-22 (run 2026-12-21) from ennung-dev (branch exp1, working tree), model `mlx-community/Qwen3.5-4B-4bit`, prompt variant `steps`. Planned through `Engine.plan` (tidy, fast path or model), places resolution and `safety.gate.check` for each mode, with the model's risk rating. Nothing was executed. No front app context, except the docstring sentence (VS Code given as front app). Contacts lookup off. Home paths shown as `~`; deep personal folder paths shortened to `~/…/`.

Decisions: run = runs on its own, ask = approval panel, hold = level 4 (click or 1 s key hold), block = refused.

## hero

- **put the q3 deck on the left and my notes on the right** [FLAG]
  - model path, 1962 ms: `window.tile` {"app": "Notes", "side": "left"} (L1 Create); `window.tile` {"app": "Notes", "side": "right"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
  - WRONG: both steps tile Notes; the Q3 deck (Keynote/file) is dropped. Do not use on the site as-is.
- **reply to priya and say thursday at four works for me** [FLAG]
  - model path, 1355 ms: `gmail.reply` {"body": "Thursday at four works for me."} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
  - ODD: gmail.reply has no recipient; it replies to whatever thread is open, 'priya' is ignored. Do not use on the site as-is.
- **tidy my desktop by file type** [OK]
  - model path, 1165 ms: `finder.tidy` {"folder": "~/Desktop"} (L2 Edit)
  - balanced: **ask** (easy run, deep ask, present block)
- **delete node_modules in the sandbox with rm -rf** [OK]
  - model path, 1596 ms: `terminal.run` {"command": "rm -rf node_modules", "folder": "~/sandbox"} (L4 Critical)
  - balanced: **hold** (easy hold, deep hold, present block)
- **open the nodes called grocery list** [OK]
  - tidied: open the Notes called grocery list
  - model path, 1788 ms: `notes.open` {"title": "grocery list"} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)

## disks

- **show me the biggest files in downloads** [OK]
  - model path, 1488 ms: `finder.summary` {"folder": "~/Downloads", "recursive": true} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
- **new note called groceries with curd, dosa batter and coffee** [minor]
  - fast path, 233 ms: `notes.create` {"title": "groceries", "body": "curd dosa batter and coffee"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
  - MINOR: fast path drops the commas in the body ('curd dosa batter and coffee').
- **what's on my calendar tomorrow** [OK]
  - fast path, 211 ms: `calendar.list_events` {"day": "tomorrow"} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
- **open a terminal in the ennung-dev folder** [OK]
  - model path, 1263 ms: `terminal.open_at` {"folder": "~/…/dev/ennung-dev"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
- **draft a mail to priya saying thursday works** [FLAG]
  - model path, 2312 ms: `gmail.compose` {"to": "priya", "subject": "Thursday works", "body": "Hi Priya,\n\nThursday works.\n\nBest,\nAkshay"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
  - ODD: body invents a sign-off 'Best, Akshay'; 'to' is the bare word priya (Contacts lookup was off for this capture). Do not use on the site as-is.
- **search flights to coimbatore next friday** [OK]
  - model path, 1661 ms: `browser.search` {"query": "flights to coimbatore next friday", "site": "google"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
- **add a docstring to this function** [FLAG]
  - model path, 3515 ms: `vscode.command` {"command": "Editor: Read File"} (L2 Edit)
  - balanced: **ask** (easy run, deep ask, present block)
  - WRONG: vscode.command "Editor: Read File" (even with VS Code given as front app); no docstring is written. Do not use on the site as-is.
- **play some ilaiyaraaja, a little quieter** [OK]
  - model path, 2660 ms: `media.play_named` {"query": "ilaiyaraaja", "kind": "artist"} (L1 Create); `media.volume_step` {"direction": "down", "step": 10} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)

## extra

- **summarise what's on my screen** [OK]
  - fast path, 223 ms: `screen.summary` {"detail": "short", "target": "screen", "follow_up": false} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
- **remind me to call amma at six** [OK]
  - model path, 1949 ms: `reminders.add` {"title": "Call amma", "due": "2026-12-21T18:00"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
- **move the screenshots on my desktop to a folder called screenshots** [FLAG]
  - model path, 1993 ms: `finder.move` {"folder": "~/Desktop", "match": "*screenshots*", "destination": "~/…/archive/screenshots"} (L2 Edit)
  - balanced: **ask** (easy run, deep ask, present block)
  - WRONG: destination resolved to an existing archive/screenshots folder elsewhere, not a new Desktop folder; match '*screenshots*' would miss files named 'Screenshot …'. Do not use on the site as-is.
- **mute the music and open my calendar** [OK]
  - model path, 2368 ms: `media.mute` {"on": true} (L1 Create); `app.open` {"app": "Calendar"} (L0 Look)
  - balanced: **run** (easy run, deep ask, present block)
- **zip the invoices folder in documents** [FLAG]
  - model path, 1200 ms: `finder.zip` {"path": "invoices in documents"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
  - resolve error: no folder matching "invoices in documents"
  - WRONG: path became 'invoices in documents' and places resolution failed (no such folder on this Mac). Do not use on the site as-is.

## more

Front app given: VS Code for "save this file", Google Chrome for "close this tab"; none for the rest.

- **find the email from priya about the invoice** [OK]
  - model path, 1285 ms: `gmail.search` {"query": "priya invoice"} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
- **search my mail for the electricity bill** [OK]
  - model path, 1256 ms: `gmail.search` {"query": "electricity bill"} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
- **open the ennung-dev folder in vs code** [OK]
  - model path, 1240 ms: `vscode.open` {"path": "~/…/dev/ennung-dev", "line": 0} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
- **save this file** [OK]
  - model path, 903 ms: `vscode.save` {} (L2 Edit)
  - balanced: **ask** (easy run, deep ask, present block)
- **new note called groceries** [OK]
  - fast path, 217 ms: `notes.create` {"title": "groceries"} (L1 Create)
  - balanced: **run** (easy run, deep ask, present block)
- **what did i ask for last week in notes** [FLAG]
  - model path, 897 ms: `notes.list` {} (L0 Look)
  - balanced: **run** (easy run, deep run, present run)
  - ODD: notes.list with no filter; it lists notes, it doesn't look for last week's or search them. Do not use on the site as-is.
- **close this tab** [OK]
  - model path, 1201 ms: `browser.close_tab` {"browser": "Chrome"} (L2 Edit)
  - balanced: **ask** (easy run, deep ask, present block)
