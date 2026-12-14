# GameToli — Rival Rush: Core Clash

A new 2D browser arcade PvP game built for GameToli.

## Concept

**RIVAL RUSH: CORE CLASH** is a real-time 2-player side-scrolling race with a Sega-era arcade feel and modern competitive mechanics:

- Two players share a neon course.
- Auto-run momentum keeps the game fast.
- A/D or Left/Right changes speed.
- Space/W jumps over blocks, mines, laser gates and low-ceiling challenges.
- Core Shards charge a Pulse.
- Shift fires the Pulse and can knock the rival backward.
- First player to the Core Citadel wins.
- No login is required for the match lobby.
- Room codes are used to create/join matches.
- Supabase Realtime Broadcast carries the live PvP state.

## Current architecture

- React + TypeScript + Vite
- Phaser 3.90+
- Supabase Realtime Broadcast for browser-to-browser multiplayer state
- Vercel-compatible frontend deployment

Supabase Realtime Broadcast is used because it is designed for low-latency client messaging and custom game events. Public channels can be used without requiring player login when public channel access is enabled in the Supabase project.

## Codespace setup

```bash
cd /workspaces/Game_web/game-platform/frontend
npm install
```

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxx
```

Then:

```bash
npm run dev
```

Production build:

```bash
npm run build
```

## Supabase Realtime

No database table is required for the current PvP prototype. The game uses a public Realtime Broadcast channel named:

`rival-rush:<ROOM_CODE>`

If a match stays offline, open Supabase:

**Project → Realtime → Settings**

and make sure the Realtime service is enabled and public channels are allowed.

## Controls

- A / D or Left / Right — control speed
- Space / W — jump
- Shift — Pulse attack when charged

## Important scope

This is the first PvP gameplay foundation. The next passes should focus on level design, hit feedback, balancing, matchmaking/presence, anti-cheat/server authority, mobile controls and competitive progression before adding more games.
