# GameToli — Smash Toli Coin Rush (Multiplayer Sync Fix)

This build fixes the two reported multiplayer problems:

- Every CREATE ROOM now generates a fresh 6-character room code using Web Crypto randomness.
- Player IDs are unique per room/session instead of relying on one global localStorage ID.
- WhatsApp invite always contains both the room code and the host ID.
- The host maintains a room state containing players, start time and coin layout.
- A joining player sends a `state_request` to the host after connecting.
- The host replies with the current room state, so a player cannot get stuck on “Waiting for host” if the original start broadcast was missed.
- The start state is sent through both Presence and Broadcast.

## Gameplay

- 2–5 players
- 2-minute match
- Rigid arena boundary
- 28 gold coins
- 1 coin = 1 point
- Live scoreboard
- Final winner/ranking screen
- Player name editing before start

## Vercel

Root Directory: `gametoli/frontend`

Build Command: `npm run build`

Output Directory: `dist`

Environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## Codespaces

```bash
cd /workspaces/Game_web
npm install --prefix gametoli/frontend
npm run build --prefix gametoli/frontend
git add .
git commit -m "Fix Smash Toli room and start synchronization"
git push origin main
```

Supabase Realtime must be enabled for the project.
