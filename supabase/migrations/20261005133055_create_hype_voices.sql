/*
# Member hype voices: table + private storage bucket

Members can record or upload a short voice clip ("hype voice") that plays
on loop in the rage room while they rage.

1. New Table
- `hype_voices`
  - `id` (uuid, primary key)
  - `player_id` (text, not null) — the anonymous device id (x-player-id header)
  - `file_path` (text, not null) — object path inside the `hype-voices` bucket
  - `duration_seconds` (numeric) — clip length, informational
  - `created_at` (timestamptz)
  One active clip per device (player_id is unique).

2. New Storage Bucket
- `hype-voices` — PRIVATE bucket. Audio is only fetched through signed
  URLs; no public access.

3. Security
- RLS enabled on `hype_voices`.
- SELECT / INSERT / UPDATE / DELETE all require BOTH:
  - the row belongs to the calling device (`player_id = request_player_id()`)
  - the calling device holds an active, unexpired membership
    (`is_active_member()`, defined in an earlier migration)
- UPDATE is additionally revoked from anon/authenticated on the
  memberships-style pattern? No — full CRUD is device-scoped here, so
  grant-level defaults suffice; RLS gates everything.
- Storage policies on `hype-voices` objects mirror the table rules:
  a device may upload/read/delete only objects under its own
  `player_id/` prefix, and only while its membership is active.
  Path ownership is enforced with a definer-owned helper
  `hype_voice_owned_by_caller` so policies can't be tricked by crafted paths.
*/

CREATE TABLE IF NOT EXISTS hype_voices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id text NOT NULL UNIQUE,
  file_path text NOT NULL,
  duration_seconds numeric,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE hype_voices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "members_select_own_voice" ON hype_voices;
CREATE POLICY "members_select_own_voice" ON hype_voices FOR SELECT
  TO anon, authenticated
  USING (player_id = request_player_id() AND is_active_member());

DROP POLICY IF EXISTS "members_insert_own_voice" ON hype_voices;
CREATE POLICY "members_insert_own_voice" ON hype_voices FOR INSERT
  TO anon, authenticated
  WITH CHECK (player_id = request_player_id() AND is_active_member());

DROP POLICY IF EXISTS "members_update_own_voice" ON hype_voices;
CREATE POLICY "members_update_own_voice" ON hype_voices FOR UPDATE
  TO anon, authenticated
  USING (player_id = request_player_id() AND is_active_member())
  WITH CHECK (player_id = request_player_id() AND is_active_member());

DROP POLICY IF EXISTS "members_delete_own_voice" ON hype_voices;
CREATE POLICY "members_delete_own_voice" ON hype_voices FOR DELETE
  TO anon, authenticated
  USING (player_id = request_player_id() AND is_active_member());

-- Private bucket for voice clips
INSERT INTO storage.buckets (id, name, public)
VALUES ('hype-voices', 'hype-voices', false)
ON CONFLICT (id) DO NOTHING;

-- Definer-owned helper: does this object path belong to the calling device
-- AND does that device hold an active membership?
CREATE OR REPLACE FUNCTION hype_voice_owned_by_caller(path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_active_member()
    AND path = request_player_id() || '/'
    OR (is_active_member()
        AND substring(path from 1 for length(request_player_id()) + 2)
            = request_player_id() || '/');
$$;

DROP POLICY IF EXISTS "members_upload_own_voice" ON storage.objects;
CREATE POLICY "members_upload_own_voice" ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'hype-voices'
    AND hype_voice_owned_by_caller(name)
  );

DROP POLICY IF EXISTS "members_read_own_voice" ON storage.objects;
CREATE POLICY "members_read_own_voice" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'hype-voices'
    AND hype_voice_owned_by_caller(name)
  );

DROP POLICY IF EXISTS "members_delete_own_voice" ON storage.objects;
CREATE POLICY "members_delete_own_voice" ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (
    bucket_id = 'hype-voices'
    AND hype_voice_owned_by_caller(name)
  );
