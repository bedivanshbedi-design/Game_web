# GameToli launch checklist

## 1. GitHub
- Create/push the `game-platform` project.
- Never commit `.env`, Razorpay secret keys, Supabase service-role keys or database passwords.

## 2. Railway
- Deploy the `game-platform` directory.
- Confirm build succeeds.
- Confirm `https://<railway-domain>/health` returns `{ "ok": true }`.
- Add environment variables from `server/.env.example`.

## 3. Domain
- In Railway custom domains add `gametoli.online`.
- At the domain DNS provider, add the exact CNAME and TXT values Railway displays.
- Wait for verification/SSL.
- Test `https://gametoli.online`.

## 4. Supabase
- Add production URL and redirect URL for `https://gametoli.online`.
- Enable email/password.
- Run `supabase-schema.sql`.
- Put only the URL + publishable key in frontend variables.

## 5. Razorpay
- Test mode first.
- Configure key ID + secret only on the server.
- Test success, failure, refresh, duplicate click and signature mismatch.
- Add webhook/reconciliation before treating purchases as final entitlements.

## 6. Multiplayer QA
- Test four separate browser/device sessions.
- Test create/join/start.
- Test player disconnect.
- Test mobile browser.
- Test slow network.
- Add authoritative movement/finish validation before competitive ranking.

## 7. Public launch
- Privacy policy
- Terms of service
- Refund/cancellation policy for paid games
- Support email
- Analytics/monitoring
- Error tracking
- Backup/recovery plan
