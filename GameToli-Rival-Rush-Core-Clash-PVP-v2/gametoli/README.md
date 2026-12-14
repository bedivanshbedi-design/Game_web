# GameToli — Rival Rush: Core Clash — Multiplayer Start Sync FIX v2

## What was fixed
- Fixed the `Date.now()` vs `performance.now()` clock mismatch.
- `startAt` is now interpreted consistently as a shared wall-clock timestamp.
- `GAME_START` now carries a nonce so each start command is unique.
- Both host and rival receive the same start timestamp.
- Opponent changes from "Joined room. Waiting for host" to "MATCH STARTING — 3… 2… 1… GO!" when the host starts.
- The Phaser scene resets countdown state when a start message is received.
- Added a visible MATCH STARTING indicator.
- Existing game mechanics are otherwise left unchanged.

## Important
This package contains the patched `src/main.tsx` and a small CSS snippet. Replace the corresponding file in your current
`gametoli/frontend/src/` project. If your existing `styles.css` is present, append the contents of
`styles.multiplayer-fix.css` to it.

## Vercel
Keep:
- Root Directory: `gametoli/frontend`
- Build Command: `npm run build`
- Output Directory: `dist`

Then:
```bash
cd /workspaces/Game_web
git add .
git commit -m "Fix Rival Rush multiplayer start synchronization"
git push origin main
```
