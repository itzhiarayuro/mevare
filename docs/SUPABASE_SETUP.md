# Supabase Setup for Mevare (Production)

This document is the single source of truth for setting up the backend. Follow exactly.

## 1. Create Supabase Project (2 minutes)

1. Go to https://supabase.com and sign up / log in (free tier is excellent for this).
2. Create new project → name it `mevare-prod` (or `mevare`).
3. Choose a strong database password (save it!).
4. Select a region close to users (South America / São Paulo is good for Medellín latency).
5. Wait for project to provision.

## 2. Get Your Keys (Critical for Security)

In your Supabase project dashboard:

- Go to **Project Settings** → **API**
- Copy:
  - **Project URL** → `EXPO_PUBLIC_SUPABASE_URL`
  - **anon public** key → `EXPO_PUBLIC_SUPABASE_ANON_KEY`  (this one is safe to put in the app)

**NEVER** put the `service_role` key in the client or .env exposed to the app.

## 3. Run the Schema, RLS and Seed (MANDATORY FOR SECURITY + REAL-TIME)

In Supabase Dashboard → **SQL Editor** → New query. Run the files **in order**:

1. Copy & paste contents of `docs/supabase/01-schema.sql` → Run
2. Copy & paste contents of `docs/supabase/02-rls.sql` → Run
3. Copy & paste contents of `docs/supabase/03-seed.sql` → Run

**Verify**:
- Go to **Table Editor** → You should see `workshops` with 5 rows.
- Go to **Database** → **Replication** (or Publications) → Make sure `workshops` table has Realtime enabled (toggle on the `supabase_realtime` publication for the table if needed).

## 4. Authentication Setup (Security)

In Supabase Dashboard:

- **Authentication** → **Providers**
  - Enable **Email** (password + magic link recommended for v1)
  - (Optional but recommended for Colombia) Enable **Phone** (SMS) — requires Twilio or similar config later.

- **Authentication** → **URL Configuration**
  - Add your app's deep link scheme for magic links / redirects later (e.g. `mevare://` or your custom scheme).

- For production App Store: Consider adding "Email confirmations" and rate limits.

## 5. Create .env (Local Development)

In the project root, create `.env` (never commit this):

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Also create `.env.example` with placeholders (committed).

## 6. Enable Row Level Security Verification (Red Team Step)

After running the SQL:

- Go to **Table Editor** → each table → click the lock icon or "RLS" and confirm policies are active.
- Test: Use the SQL editor as "anon" role (or use the API in the app) — you should be able to SELECT workshops but not bypass policies on writes.

## 7. Real-time Test (Do this before submitting to App Store)

1. Run the app on two devices/simulators.
2. In one device, use the "Simulate Live Update" feature (or go to Table Editor and change `current_status` or `notes` of one workshop).
3. Within 1-2 seconds, the change must appear on the other device(s) without refresh.

If it doesn't update: Check that Realtime is enabled on the `workshops` table in Replication settings.

## 8. Production Hardening Recommendations (Post v1)

- Move workshop updates behind a Supabase Edge Function that validates the caller is the legitimate taller (phone verification + owner_id).
- Add PostGIS for proper radius searches.
- Set up database backups (Supabase does daily by default).
- Monitor with Supabase Logs + add Sentry in the app.
- Add a "verified" flag + stricter RLS for UPDATE on workshops.

## 9. Cost & Scaling

Free tier is more than enough for hundreds of concurrent users viewing the map. Real-time connections are metered but very generous for a city-focused app.

When you grow: Upgrade to Pro for more compute / connections.

---

**This setup + the RLS policies in 02-rls.sql is the foundation of Mevare being practically unhackeable for its threat model.**

Any deviation must be reviewed by the Security Architect.
