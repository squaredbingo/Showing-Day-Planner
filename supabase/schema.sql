-- Showing Day Planner — Supabase Schema
-- Run this script in your Supabase project's SQL Editor.

-- 1. Weather cache: stores one Open-Meteo JSON payload per GTA city.
CREATE TABLE IF NOT EXISTS public.weather_cache (
  city TEXT PRIMARY KEY CHECK (
    city IN ('toronto', 'mississauga', 'brampton', 'vaughan', 'oakville', 'milton')
  ),
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Saved showings: team bookings with a server-computed forecast snapshot.
CREATE TABLE IF NOT EXISTS public.saved_showings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city TEXT NOT NULL CHECK (
    city IN ('toronto', 'mississauga', 'brampton', 'vaughan', 'oakville', 'milton')
  ),
  address TEXT NOT NULL CHECK (char_length(btrim(address)) BETWEEN 3 AND 160),
  showing_date DATE NOT NULL,
  start_hour SMALLINT NOT NULL CHECK (start_hour IN (10, 12, 14, 16)),
  agent_name TEXT NOT NULL CHECK (char_length(btrim(agent_name)) BETWEEN 2 AND 80),
  booked_score SMALLINT NOT NULL CHECK (booked_score BETWEEN 0 AND 100),
  booked_label TEXT NOT NULL CHECK (booked_label IN ('Great', 'Good', 'Fair', 'Poor')),
  booked_reason TEXT NOT NULL CHECK (char_length(btrim(booked_reason)) BETWEEN 1 AND 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate bookings for the same address, date, and slot
-- regardless of extra spaces or letter casing.
CREATE UNIQUE INDEX IF NOT EXISTS saved_showings_unique_slot_idx
  ON public.saved_showings (lower(btrim(address)), showing_date, start_hour);

-- Helpful index for listing upcoming showings in chronological order.
CREATE INDEX IF NOT EXISTS saved_showings_date_hour_idx
  ON public.saved_showings (showing_date, start_hour);

-- ============================================================================
-- Security: Row Level Security (RLS) with NO anonymous access
-- ============================================================================
-- Enabling RLS without adding any policies for `anon` or `authenticated`
-- (and revoking table privileges from them) ensures that nobody can read or
-- modify these tables directly from the browser using Supabase's public key.
--
-- All reads and writes go exclusively through our Next.js server code using
-- the `service_role` key (which bypasses RLS and is never exposed to clients).
ALTER TABLE public.weather_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_showings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.weather_cache FROM anon, authenticated;
REVOKE ALL ON TABLE public.saved_showings FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.weather_cache TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.saved_showings TO service_role;
