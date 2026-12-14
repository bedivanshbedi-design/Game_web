# GameToli — Production Platform Foundation

**Apni Game. Apni Toli.**  
**A Brand of VB Mannschaft**

This build is the Phase 2 production foundation for GameToli: a browser gaming platform with Phaser games, 8-round races, WebSocket multiplayer rooms, Supabase-ready authentication, Razorpay-ready premium games, a store, leaderboard foundation, responsive UI and Railway deployment configuration.

## Architecture

- Frontend: React + TypeScript + Vite + Phaser 3
- Realtime: Node.js + WebSocket (`ws`)
- Auth/database: Supabase (optional until env values are supplied)
- Payments: Razorpay server-side order + signature verification
- Deployment: Railway + custom domain

## Local development

### Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Set these in `frontend/.env.local` when using Supabase:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

### Server

```bash
cd server
cp .env.example .env
npm install
npm start
```

For premium checkout, set the Razorpay test/live credentials in `server/.env`.

### Production build

```bash
cd frontend
npm install
npm run build
cd ../server
npm install
npm start
```

The Node server serves `frontend/dist` and exposes WebSocket at `/ws`.

## Supabase setup

1. Create a Supabase project.
2. Enable email/password authentication.
3. Set the Site URL to `https://gametoli.online`.
4. Add `https://gametoli.online/**` as an allowed redirect URL as appropriate.
5. Run `supabase-schema.sql` in the SQL editor.
6. Add the Supabase URL and publishable key to the frontend deployment environment.

Supabase's current React documentation uses `@supabase/supabase-js`, and email/password auth uses `signUp()` and `signInWithPassword()`. Production email confirmation/redirect URLs should be configured in the Supabase dashboard.

## Razorpay setup

1. Create/verify the Razorpay business account.
2. Start with test-mode keys.
3. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to the server environment.
4. The backend creates the order server-side at `/api/payments/order`.
5. The browser checkout returns payment details.
6. The backend verifies the Razorpay signature at `/api/payments/verify` before the game is marked owned.
7. Move to live keys only after testing order creation, successful payment, failed payment, replay/double-click cases and webhook/reconciliation requirements.

## Railway + gametoli.online

1. Push this repository to GitHub.
2. Create a Railway project and deploy the `game-platform` directory.
3. Ensure the service runs `npm start` from the `server` directory, or configure the root/start command in Railway.
4. Generate a Railway domain and test `/health`.
5. In Railway → Settings → Networking → Custom Domain, add `gametoli.online`.
6. Railway will show the exact CNAME and TXT records for your domain. Add both at your registrar/DNS provider.
7. Wait for verification and automatic SSL.
8. Open `https://gametoli.online` and verify `/health` and multiplayer rooms.

Do not put Razorpay secrets or Supabase service-role keys in frontend variables. Only the public Supabase publishable key belongs in `VITE_*` frontend configuration.

## Current product scope

- GameToli visual identity and logo
- `A Brand of VB Mannschaft` footer branding
- 8-round Ball Rush series with progressively longer/harder tracks
- Neon Dodge escalating survival rounds
- Orbital Clash escalating arena rounds
- Practice, VS CPU product path, multiplayer room path
- 2–4 player WebSocket rooms
- Premium game store
- Supabase-ready real account login/signup
- Razorpay-ready premium purchase flow
- Leaderboard foundation
- Health endpoint
- Responsive game UI

## Before public launch

The following should be completed with real account access and production credentials:

- Configure Supabase and verify email flows on the live domain.
- Configure Razorpay and complete payment/reconciliation testing.
- Add persistent server-side purchase entitlements (do not rely on localStorage for ownership).
- Persist scores and build the real leaderboard queries.
- Make multiplayer server-authoritative for competitive scoring.
- Add reconnect/heartbeat handling and room cleanup.
- Add anti-cheat validation.
- Add privacy policy, terms, refund policy and support contact.
- Test desktop, Android Chrome and iPhone Safari.
- Configure backups, monitoring and error reporting.
