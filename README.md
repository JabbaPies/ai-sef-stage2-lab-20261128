# Block Stack

A local AI-SEF Stage 1 game. Three Codex workers used the Windows MXC sandbox to edit their own Git worktrees for the game engine, browser interface and tests. Astra verified their edits, committed each contribution and combined them on `direct/integration`.

## Play on Windows

From this checkout, run `node serve.mjs 8767` and open `http://127.0.0.1:8767`. Use the arrow keys to move, rotate and step down. Use Space to drop and P to pause. The same controls are available on screen. Restart begins the same seeded sequence. Press Ctrl+C in the terminal to stop the server.

## Check the integration

Run `node --test --test-isolation=none` from this checkout. See `CONTRACT.md` for the game rules, engine API and scoring. The worker launcher and run evidence are in `orchestration` and `evidence` at the lab root, two directories above this checkout.
