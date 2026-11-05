# GameToli Phase 4 — Hardcore Arcade Upgrade

This release replaces the old short demo-style game flow with a configurable arcade run system.

## What changed
- Pre-game mode selection: Solo / VS CPU / Multiplayer where supported.
- Explicit START RUN flow instead of launching immediately on card click.
- 5 distinct genres remain, but each now has a multi-round run.
- Round timers and a total run target are shown before play.
- Power/build choice between rounds.
- Harder rounds through increasing speed, enemy counts, damage and target counts.
- Retry after failure and choose-another-game after completion.
- Pause (`P`), restart round (`R`), keyboard capture and clear controls.
- Procedural background music / sound tones using Web Audio; no third-party music license is required.
- Guest records stored locally; authenticated records are inserted into Supabase `scores`.
- Player level, XP, coins, wins and best scores are tracked.
- Multiplayer lobby supports create/join room codes and ready state through the existing WebSocket server.
- WebSocket state relay has been added as a foundation for synchronized multiplayer movement.
- Supabase schema now includes player profiles, score fields, indexes and a profile creation trigger.

## Run locally
```bash
cd game-platform/frontend
npm install
npm run dev -- --host 0.0.0.0
```

Production build:
```bash
npm run build
```

Server:
```bash
cd game-platform/server
npm install
npm start
```

## Supabase
Run `supabase-schema.sql` in the Supabase SQL editor. Configure:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- optional `VITE_WS_URL` if WebSocket is hosted separately.

## Multiplayer
The current release provides a real room/lobby layer and state relay. Full server-authoritative physics, anti-cheat and synchronized projectile simulation should be the next multiplayer engineering phase before calling competitive multiplayer production-ready.
