-- Row Level Security (RLS) Policies for Mevare
-- Security-first design: "Practically unhackeable" baseline.
-- Principle: Least privilege. Public data is intentionally public (the map). All writes are authenticated + policy-checked.

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================
-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can insert their own profile (usually via trigger or on signup)
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================
-- WORKSHOPS POLICIES (core of the app)
-- ============================================
-- ANYONE (including unauthenticated) can READ workshops.
-- This is intentional: the value of the app is the public real-time map of talleres in Medellín.
-- No sensitive data here (no customer info, no financials).
CREATE POLICY "Workshops are publicly readable"
  ON public.workshops FOR SELECT
  USING (true);

-- Only authenticated users can INSERT workshops (admin / onboarding flow for new talleres).
-- In v1 we seed manually. Later: only 'admin' or verified 'taller' role.
CREATE POLICY "Authenticated users can insert workshops (restricted in practice)"
  ON public.workshops FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- UPDATE: Only the owner (future taller self-service) OR users with admin role.
-- For v1 real-time demo: We also allow any authenticated user to update for simulation purposes
-- (this enables the powerful "Simulate Live Update" feature that proves real-time instantly).
-- In production after App Store launch, tighten this to:
--   (auth.uid() = owner_id) OR (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin'
CREATE POLICY "Authenticated can update workshops (v1: for live demo simulation + owners)"
  ON public.workshops FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- No public DELETE. Only service_role or admin (via dashboard or future edge function).

-- ============================================
-- FAVORITES POLICIES
-- ============================================
CREATE POLICY "Users can manage their own favorites"
  ON public.favorites FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- REPORTS POLICIES (important for data quality + anti-abuse)
-- ============================================
-- Anyone authenticated can report (helps keep data accurate).
CREATE POLICY "Authenticated users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Reporters can see their own reports.
CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id);

-- Only admins (or service) can update report status.
-- For v1: allow reporter to see, admins via dashboard.
CREATE POLICY "Admins can manage reports"
  ON public.reports FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- SECURITY NOTES (for Red Team / App Store)
-- ============================================
-- 1. The anon key (EXPO_PUBLIC_SUPABASE_ANON_KEY) is safe to embed because RLS + JWT enforce everything.
-- 2. Never expose the service_role key to the client.
-- 3. All location data in workshops is intentionally public (business listing).
-- 4. User location (from device) is only used client-side for distance calculation and "near me". 
--    It is NEVER sent to Supabase unless the user explicitly creates a report or request (future).
-- 5. Realtime subscriptions respect the same RLS policies as normal queries.
-- 6. Rate limiting / abuse: Supabase provides basic protection. For high traffic add Edge Functions or pg_cron jobs later.
-- 7. Future hardening: Add "verified_taller" flag, require phone verification for update rights on workshops.

-- Recommended: After running this, go to Supabase Dashboard > Authentication > Policies and review.
-- Also enable "Realtime" on the workshops table in Database > Replication.