# GameToli Phase 5 — Ball Rush: Nightfall Overhaul

This phase fixes the core problems reported during runtime QA:

- Mode selection no longer starts the game or consumes the campaign timer.
- The game only mounts after **START RUN**, then the round timer starts after **START ROUND**.
- Phaser canvas sizing is constrained to a fixed 680×650 aspect ratio so the game does not jump/zoom when the screen changes.
- Ball Rush now has a long multi-round physics campaign with broken ground, raised routes, spike fields, saws, laser gates, crushers, jump pads, checkpoints, lives, dash, power choices and an AI rival in VS CPU mode.
- Timer pauses during intro, life-loss, power selection and pause screens.
- `R` restarts the current round; `P` pauses/resumes.
- Failure produces a result screen with **RETRY RUN**.
- Power choices modify the build across the campaign.
- Guest records remain local; authenticated scores are written to Supabase when configured.
- Login no longer crashes when Supabase variables are absent; it clearly explains that cloud login is not configured.

## Supabase

Create `frontend/.env.local` from `frontend/.env.example` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Do not commit `.env.local` or secrets.

Supabase browser auth uses the publishable key with `createClient`, and the browser client persists sessions by default.

## Run

```bash
cd game-platform/frontend
npm install
npm run build
npm run dev -- --host 0.0.0.0
```

## Ball Rush controls

- A / D or Left / Right — move
- Space / W — jump
- Shift — dash
- P — pause/resume
- R — restart current round

The campaign has seven rounds with escalating timers, hazard density and movement pressure.
