# GameToli — Coin Rush Multiplayer Update

## Features
- 2–5 players in one live room.
- Unique room code and invite URL.
- Join by room code or WhatsApp invite link.
- Player name editing in lobby.
- Host-only match duration: 1 through 10 minutes.
- Host-only selection of 4 colorful maps: Neon City, Jungle Run, Candy Land, Lava Core.
- Exactly 3 coins are active at any time. When one is collected, it is replaced at a new random location. Coin collection is synchronized for every player.
- More obstacles and rigid arena boundaries.
- Exactly three deadly holes appear at random locations.
- Entering a hole kills the player; respawn occurs after 5 seconds.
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

- Full 1600x900 arena is visible to all players at once (camera zoom 0.8).
- Small 2D child-style player avatars.
