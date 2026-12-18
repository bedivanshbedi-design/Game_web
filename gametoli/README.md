# GameToli — Coin Rush

## Current update
- Small right-bottom 2D mobile joystick, with full horizontal/vertical movement.
- Same GameToli logo in the website header and browser tab.
- Coin Rush is the only playable game on the home page; upcoming games are presented as dummy/poster content.
- Home page includes profile, future login/sign-up and future paid-game UI.
- Three active coins are continuously replaced and now use safer, reachable spawn validation plus a larger collection radius.
- Elimination holes are randomized and synchronized; when a player is eliminated, the hole layout is reshuffled to make the next attempt harder.
- Larger 2600×1600 playfield with larger visual areas.
- Multiplayer room sharing works with either a room code or a URL containing only `?room=ROOM`; the host is discovered from Supabase Presence.
- WhatsApp invite action is placed directly under the WhatsApp invite link box.

## Vercel
Root Directory: `gametoli/frontend`
Build Command: `npm run build`
Output Directory: `dist`

Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
