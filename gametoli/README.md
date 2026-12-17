# GameToli — Smash Toli 5 Player Coin Rush

Updated multiplayer game based on the fixed lobby version.

## Gameplay
- 2–5 players in one room.
- Host shares the room link through WhatsApp.
- Every player can edit their display name before the match starts.
- The arena has a **rigid boundary**; players cannot leave the playable region.
- 28 gold coins spawn at different positions for every match.
- The host controls coin collection so the same coin cannot be awarded twice.
- A player collects a coin by moving over it.
- Every collected coin = **+1 score**.
- Live scores are shown at the top of the game.
- Match duration is 2 minutes.
- When time reaches zero, the final scoreboard appears with the winner at the top.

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
git commit -m "Add Smash Toli coin rush gameplay"
git push origin main
```

Realtime Presence and Broadcast are used; no new database table is required.
