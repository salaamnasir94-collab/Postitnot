/*
# Memberships, rage profiles, and member-only share feed

1. New Tables
- `memberships`
  - `player_id` (text, pk) — anonymous device id, one membership per device
  - `active` (boolean, default false) — set true only by the service role
    (Stripe webhook / verify-checkout) when payment confirms
  - `expires_at` (timestamptz, not null) — 3 days after purchase
  - `created_at` / `updated_at` (timestamptz)

- `rage_profiles`
  - `player_id` (text, pk) — one profile per device
  - `rage_name`, `age`, `ethnicity`, `hometown` — all optional
  - `created_at` / `updated_at`

- `rage_shares`
  - `id` (uuid, pk), `player_id`, `rage_name`, `room_id`, `caption`,
    `rounds`, `duration_seconds`, `created_at`
  - Member-only feed of rage-room experiences shared inside the app.

2. Security
- RLS enabled on all three tables.
- This app has NO sign-in: identity is an anonymous device id sent by the
  browser as an `x-player-id` request header. Helper functions read it:
  - `request_player_id()` — the device id from the current request header
  - `is_active_member()` — true when THAT device has an active, unexpired
    membership. Memberships can only be activated by the service role, so
    the browser can never grant itself one.
- `memberships`: client can SELECT/INSERT own row via header match;
  UPDATE is fully revoked from anon/authenticated (service role only).
- `rage_profiles`: SELECT/INSERT/UPDATE scoped to the requesting device.
- `rage_shares`: SELECT requires is_active_member(); INSERT allowed for
  any player (rows carry no sensitive data).
*/

CREATE TABLE IF NOT EXISTS memberships (
  player_id text PRIMARY KEY,
  active boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '3 days',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rage_profiles (
  player_id text PRIMARY KEY,
  rage_name text,
  age integer,
  ethnicity text,
  hometown text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rage_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id text NOT NULL,
  rage_name text,
  room_id text NOT NULL,
  caption text,
  rounds integer DEFAULT 0,
  duration_seconds integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE rage_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rage_shares ENABLE ROW LEVEL SECURITY;

-- The browser cannot activate or extend memberships — service role only
REVOKE UPDATE ON TABLE memberships FROM anon, authenticated;

-- Helper: device id sent by the app on every request
CREATE OR REPLACE FUNCTION request_player_id()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.headers', true)::json->>'x-player-id', ''),
    ''
  );
$$;

-- Helper: does the requesting device hold an active membership?
CREATE OR REPLACE FUNCTION is_active_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE player_id = request_player_id()
      AND active = true
      AND expires_at > now()
  );
$$;

-- Memberships: device reads its own status
DROP POLICY IF EXISTS "select_own_membership" ON memberships;
CREATE POLICY "select_own_membership" ON memberships FOR SELECT
  TO anon, authenticated
  USING (player_id = request_player_id());

DROP POLICY IF EXISTS "insert_own_membership" ON memberships;
CREATE POLICY "insert_own_membership" ON memberships FOR INSERT
  TO anon, authenticated
  WITH CHECK (player_id = request_player_id());

-- Profiles: device-scoped CRUD
DROP POLICY IF EXISTS "select_own_profile" ON rage_profiles;
CREATE POLICY "select_own_profile" ON rage_profiles FOR SELECT
  TO anon, authenticated
  USING (player_id = request_player_id());

DROP POLICY IF EXISTS "insert_own_profile" ON rage_profiles;
CREATE POLICY "insert_own_profile" ON rage_profiles FOR INSERT
  TO anon, authenticated
  WITH CHECK (player_id = request_player_id());

DROP POLICY IF EXISTS "update_own_profile" ON rage_profiles;
CREATE POLICY "update_own_profile" ON rage_profiles FOR UPDATE
  TO anon, authenticated
  USING (player_id = request_player_id())
  WITH CHECK (player_id = request_player_id());

-- Share feed: active members only
DROP POLICY IF EXISTS "members_read_shares" ON rage_shares;
CREATE POLICY "members_read_shares" ON rage_shares FOR SELECT
  TO anon, authenticated
  USING (is_active_member());

DROP POLICY IF EXISTS "players_insert_shares" ON rage_shares;
CREATE POLICY "players_insert_shares" ON rage_shares FOR INSERT
  TO anon, authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_shares_created ON rage_shares (created_at);
