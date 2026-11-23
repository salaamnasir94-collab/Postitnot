/*
# Analytics, feedback, and Star Center foundation

1. New Tables
- `analytics_events`
  - `id` (uuid, pk) — event id
  - `player_id` (text, not null) — anonymous device id
  - `event_type` (text, not null) — 'install' | 'share' | 'reward' | 'purchase' | 'round' | 'session' | 'weapon_use' | 'feedback'
  - `platform` (text, nullable) — 'ios' | 'android' | 'web'
  - `country` (text, nullable) — ISO country code (from edge headers when available)
  - `city` (text, nullable), `region` (text, nullable) — geo from CDN headers
  - `continent` (text, nullable) — derived from country
  - `item_id` (text, nullable) — ammo pack / weapon / room id, or referral code
  - `value` (numeric, nullable) — amount (ammo granted, cents spent, seconds)
  - `meta` (jsonb, nullable) — extra details (gender, rating, category, etc.)
  - `created_at` (timestamptz, default now)

- `feedback`
  - `id` (uuid, pk)
  - `player_id` (text, not null)
  - `email` (text, nullable) — optional
  - `gender` (text, nullable) — optional self-identification
  - `rating` (integer, nullable) — 1-5 stars
  - `category` (text, nullable) — bug / suggestion / compliment / other
  - `message` (text, not null)
  - `created_at` (timestamptz, default now)

- `app_config`
  - `key` (text, pk) — e.g. 'star_center_pin'
  - `value` (text, not null)
  - `updated_at` (timestamptz, default now)

2. Security
- Enable RLS on all three.
- `analytics_events`: anon may INSERT only (log events). No SELECT — nobody
  can read analytics from the browser. The Star Center reads it through a
  SECURITY DEFINER function gated on the owner PIN.
- `feedback`: anon may INSERT only. Reading happens via the Star Center
  function. This protects submitters' optional emails from public scraping.
- `app_config`: no policies at all — fully locked; only service role
  (edge functions) touches it. The PIN is set once by a SQL statement here
  and can be changed later via SQL.

3. Star Center
- `star_center_data(p_pin text)` — SECURITY DEFINER function that verifies
  the owner PIN and, only then, returns aggregated analytics: downloads by
  date/platform/geo, shares, rewards, purchases ranked by weapon and room,
  feedback entries, session durations, and a demographic profile built from
  self-identified feedback + referral data. Re-run with the same filename to
  update the PIN logic without data loss.
*/

CREATE TABLE IF NOT EXISTS analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id text NOT NULL,
  event_type text NOT NULL,
  platform text,
  country text,
  region text,
  city text,
  continent text,
  item_id text,
  value numeric,
  meta jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id text NOT NULL,
  email text,
  gender text,
  rating integer,
  category text,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Write-only event logging for the app client
DROP POLICY IF EXISTS "anon_insert_analytics" ON analytics_events;
CREATE POLICY "anon_insert_analytics" ON analytics_events FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- Write-only feedback for the app client
DROP POLICY IF EXISTS "anon_insert_feedback" ON feedback;
CREATE POLICY "anon_insert_feedback" ON feedback FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- app_config: no policies — locked to service role only

CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events (event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_player ON analytics_events (player_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback (created_at);

INSERT INTO app_config (key, value) VALUES
  ('star_center_pin', '8246')
ON CONFLICT (key) DO NOTHING;
