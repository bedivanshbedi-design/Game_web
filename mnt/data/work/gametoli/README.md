# GameToli — Coin Rush Multiplayer Update

## Features
- 2–5 players in one live room.
- Unique room code and invite URL.
- Join by room code or WhatsApp invite link.
- Player name editing in lobby.
- Host-only match duration: 1, 2, 3, 4 or 5 minutes.
- Host-only selection of 4 colorful maps: Neon City, Jungle Run, Candy Land, Lava Core.
- Exactly 3 coins are active at any time. When one is collected, it is replaced at a new random location.
- More obstacles and rigid arena boundaries.
- Three deadly holes appear at random locations.
- Entering a hole kills the player; respawn occurs after 2 minutes.
- Live scoreboard and final winner/ranking.
- Supabase Realtime Presence + Broadcast synchronization.

## Run
npm install
npm run dev

## Build
npm run build

## Vercel
Root Directory: `gametoli/frontend`
Build Command: `npm run build`
Output Directory: `dist`

Environment variables:
- VITE_SUPABASE_URL
- VITE_SUPABASE_PUBLISHABLE_KEY
