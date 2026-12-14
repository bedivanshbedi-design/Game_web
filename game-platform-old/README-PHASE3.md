# GameToli Phase 3 — Arcade Platform Upgrade

This build replaces the placeholder-heavy demo with a real multi-genre browser arcade foundation.

## Games
- Ball Rush: Nightmare Run — physics racing, 8 rounds/long run, obstacles and finish.
- Neon Drift X — arcade racing / survival.
- Cyber Arena: Last Core — twin-stick-style survival action.
- Sky Duel: Vector Clash — arcade combat / missile dodge.
- MindGrid: Overload — memory/puzzle score attack.

All scenes render procedurally with Phaser graphics/shapes, so there are no missing image assets that can produce a black game screen. Phaser 3.90 supports Arcade Physics, scenes, cameras and unified input for keyboard/mouse/touch; the project is intentionally asset-light for reliable first launch.

## Difficulty
Every game is marked NIGHTMARE and uses aggressive timers, faster hazards, more obstacles or stricter reaction windows.

## Run locally
```bash
cd frontend
npm install
npm run build
npm run dev
```

Server:
```bash
cd server
npm install
npm start
```

For production, build the frontend first so the Node server can serve `frontend/dist`.

## Production services
- Supabase: authentication/database foundation.
- Razorpay: keep payment creation and signature verification server-side.
- Railway/Render: persistent Node/WebSocket service.
- Cloudflare: DNS, TLS, caching/security layer if desired.

## Important
Real authentication/payment credentials must be supplied through environment variables. Never commit secrets.
