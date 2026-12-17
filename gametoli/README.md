# GameToli — Smash Toli 5 Player MVP (Lobby Sync Fix)

This version fixes the previous P1/P2-only lobby problem.

## What changed
- Uses **Supabase Presence** for the live player list instead of relying on one-time hello broadcasts.
- The room URL contains the **host ID**, so every device knows exactly who the host is.
- The host's lobby/start state is stored in Presence, so a player joining late can still detect that a match has started.
- Start is sent through both Presence and Broadcast for redundancy.
- Shared WhatsApp invite opens directly into the correct room.
- Host keeps host ownership after refreshing the invite link.
- Supports 2–5 players.

## Flow
1. Host clicks CREATE ROOM.
2. Host shares the generated URL on WhatsApp.
3. Every player opens that URL and appears in the same live lobby.
4. Host sees the player count and starts the match.
5. All connected players receive the same start timestamp.
6. 2-minute top-down battle begins.

## Vercel
Root Directory:
`gametoli/frontend`

Build Command:
`npm run build`

Output Directory:
`dist`

Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## Codespaces
From `/workspaces/Game_web` replace the active `gametoli` folder with this version, then:

```bash
npm install --prefix gametoli/frontend
npm run build --prefix gametoli/frontend
git add .
git commit -m "Fix Smash Toli multiplayer lobby sync"
git push origin main
```

Then Vercel deploys the new version.

## Important Supabase setting
Realtime must be enabled for the project. This game uses Realtime **Presence** and **Broadcast** only; no database table is required for the lobby.
