-- F4: player_id is a bearer credential in this app (every policy keys on it),
-- so the member feed must not publish it. Reads are narrowed to the columns
-- the feed actually renders; the client query is updated to match.
-- F8: posting into the member-only feed now requires owning the row and
-- holding an active membership.
REVOKE SELECT ON public.rage_shares FROM anon, authenticated;
GRANT SELECT (id, rage_name, room_id, caption, rounds, duration_seconds, created_at)
  ON public.rage_shares TO anon, authenticated;

DROP POLICY IF EXISTS players_insert_shares ON public.rage_shares;
CREATE POLICY members_insert_own_shares ON public.rage_shares
  FOR INSERT TO anon, authenticated
  WITH CHECK (player_id = request_player_id() AND is_active_member());