-- Mevare - Supabase Schema for Real-time Motorcycle Workshops Visualizer (Medellín)
-- Version: 1.0.0 (Production-ready foundation)
-- Focus: Simple, secure, real-time visualization of talleres in Medellín/Robledo.

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- For future geo queries (highly recommended for production):
-- CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================
-- PROFILES (extends auth.users, for roles)
-- ============================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('motociclista', 'taller', 'admin')) DEFAULT 'motociclista',
  display_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- WORKSHOPS (core entity - real-time visualized)
-- ============================================
CREATE TABLE public.workshops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL,
  direccion TEXT NOT NULL,
  barrio TEXT NOT NULL DEFAULT 'Robledo',
  ciudad TEXT NOT NULL DEFAULT 'Medellín',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  telefono TEXT,
  whatsapp TEXT,
  horario TEXT,
  especialidades TEXT[] NOT NULL DEFAULT '{}',
  servicios TEXT[] NOT NULL DEFAULT '{}',
  rating NUMERIC(2,1) DEFAULT 4.5 CHECK (rating >= 0 AND rating <= 5),
  num_reviews INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Real-time fields (critical for live visualization)
  current_status TEXT NOT NULL DEFAULT 'open' 
    CHECK (current_status IN ('open', 'busy', 'closed', 'emergency_only')),
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT, -- e.g. "Llegamos en 15 min", "Solo emergencias por lluvia"
  
  -- Ownership / moderation (for future taller self-service)
  owner_id UUID REFERENCES public.profiles(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance (real-time + queries)
CREATE INDEX idx_workshops_barrio ON public.workshops(barrio);
CREATE INDEX idx_workshops_status ON public.workshops(current_status);
CREATE INDEX idx_workshops_active ON public.workshops(is_active);
CREATE INDEX idx_workshops_location ON public.workshops(lat, lng);
-- For array search (especialidades, servicios):
CREATE INDEX idx_workshops_especialidades ON public.workshops USING GIN (especialidades);
CREATE INDEX idx_workshops_servicios ON public.workshops USING GIN (servicios);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER workshops_updated_at
  BEFORE UPDATE ON public.workshops
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- FAVORITES (user can save workshops)
-- ============================================
CREATE TABLE public.favorites (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  workshop_id UUID REFERENCES public.workshops(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, workshop_id)
);

-- ============================================
-- REPORTS (user-generated signals for data quality / moderation)
-- ============================================
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  workshop_id UUID REFERENCES public.workshops(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL CHECK (report_type IN ('closed', 'wrong_location', 'wrong_info', 'not_responding', 'other')),
  notes TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime on the workshops table (the heart of the feature)
-- This must be enabled in Supabase Dashboard > Database > Replication OR via SQL if supported:
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.workshops;
-- (Usually done in UI for safety)

COMMENT ON TABLE public.workshops IS 'Primary entity. Changes to this table are streamed in real-time to all connected clients via Supabase Realtime. Public read data for the map visualizer.';
COMMENT ON COLUMN public.workshops.current_status IS 'Live operational status. Updated by workshop owners or simulation. Drives UI indicators and filters.';
COMMENT ON COLUMN public.workshops.last_seen_at IS 'Last time the workshop confirmed activity. Used for "recently updated" trust signals.';