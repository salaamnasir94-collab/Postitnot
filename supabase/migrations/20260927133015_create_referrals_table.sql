/*
# Create referrals table

1. New Tables
- `referrals`
  - `id` (uuid, primary key, auto-generated)
  - `code` (text, not null) — the referral code of the NEW user who was referred
  - `referred_by` (text, not null) — the referral code of the EXISTING user who referred them
  - `created_at` (timestamptz, default now)

2. Security
- Enable RLS on `referrals`.
- Single-tenant, no-sign-in app: every request runs as `anon`.
- Allow anon + authenticated to INSERT (record a referral) and SELECT (count referrals)
  because referral codes are intentionally public/shared identifiers with no
  sensitive data attached.
*/

CREATE TABLE IF NOT EXISTS referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  referred_by text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_insert_referrals" ON referrals;
CREATE POLICY "anon_insert_referrals" ON referrals FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_select_referrals" ON referrals;
CREATE POLICY "anon_select_referrals" ON referrals FOR SELECT
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_referrals_referred_by ON referrals (referred_by);
