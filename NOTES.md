# MIDNIGHT VAULT — build notes

Top-down stealth heist for best-heist-game-20261122-0559. Vesper the thief
crosses 3 rooms (Marble Gallery, Gilded Vault, Crown Chamber), steals the
Aurora Diamond in each, and escapes through the service door before the
alarm hits 100%. Guards patrol with wall-clipped vision cones, cameras
sweep, smoke pellets (Q) blind watchers, EMP (F) kills cameras, SHIFT sneaks.

- Built fresh in this session (started after the 2026-11-22T05:59:00Z opening).
- Anchor: makefun anchor 8367b1f91e7203cf2155378c33619b75415287cc round 34174630
- Play-test: tools in ~/workspace/makefun/heist-tools/ (playtest.mjs, shots.mjs)
  — 18/18 checks pass (movement, sneak speed, walls, guard/camera detection,
  alarm up/down, loot, diamond+escape, room 2, smoke, EMP, timer, caught,
  retry, win, no page errors, no network).
- Screenshots: real headless-Chrome renders via file:// + window.__heist hook.
- main.ts run twice: byte-identical outputs; dossier byte-identical to a
  fresh buildDossier call; all gate caps pass (see verification in the report).
- NOT submitted — awaiting Wijaya's review.

## Round 3 improvement (Sun 22 Nov ~19:15–20:30 WIB, Wijaya: "Perbaiki jadi ronde 3 malam ini")
Blind round 1 rated round 2 at 492.289, rank 2,160/4,156 — mid-table. Judge reads
the contact sheet first (cover large, rest small), criterion 1 = a complete
heist game in one frame. Fixes, all focused (no rebuild):
- Room 1: third guard Noor (top corridor) + second camera (top-left) + third
  loot (gold bar, 300,420) — the cover frame is now dense: 3 guards, 2 cameras.
- Cameras are real hardware now: gold-rimmed housing, mount bracket, lens,
  blinking recording dot (was a 9px dot the judge could barely see).
- Every name label sits on a dark pill; guard labels moved below their dots so
  they never collide with VESPER's label above.
- More gallery dressing in all rooms (paintings, plants, a second carpet in
  room 1) — the floor no longer reads as empty void.
- Win screen headline is now honest about the loot actually taken: 10/10
  "THE PERFECT HEIST", >=4 "A CLEAN GETAWAY", else "THE GETAWAY" (was
  "PERFECT" even at 1/9 loot).
- Shots re-staged: Vesper in open floor in rooms 2–3 (was hidden behind the
  vault block / inside his own smoke); shot 4 grabs all four room-3 loot
  items first (4/10 loot, "A CLEAN GETAWAY", score 6950).
- Verified: playtest 18/18, caps all pass (game 6 files / 48,934 B, dossier
  383,067 B, text 49,417 B, screenshots 48–72 KiB at 1280x720), main.ts twice
  byte-identical, nobody (uid 65534) repro exits 0 twice and matches the root
  run. Tooling note: /tmp was wiped, so heist-tools/node_modules (a symlink
  into /tmp) was reinstalled with `npm install puppeteer-core`; Chrome 160
  binary in heist-tools/ is intact, run via CHROME_BIN.
- NOT submitted — awaiting Wijaya's review before round 3.
