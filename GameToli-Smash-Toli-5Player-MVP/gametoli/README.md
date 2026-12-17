# GameToli Smash Toli — 5 Player MVP

Simple room flow:
1. Host creates room.
2. Host shares the room URL on WhatsApp.
3. 2–5 players open the link and join.
4. Lobby shows connected players.
5. Host starts.
6. All clients use the same start timestamp.
7. 2-minute arena battle: WASD/arrows move, SPACE attacks.
8. Hits award points; highest score wins.

Vercel root: `gametoli/frontend`
Build: `npm run build`
Output: `dist`

Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Commands:
```bash
cd /workspaces/Game_web
git add .
git commit -m "Add Smash Toli 5 player MVP"
git push origin main
```

This is a gameplay MVP. Hit validation is client-authoritative; an authoritative server should be added before competitive production launch.
