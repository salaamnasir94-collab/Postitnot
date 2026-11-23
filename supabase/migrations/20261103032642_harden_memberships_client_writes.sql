-- F1: the browser must never be able to write a membership row.
-- Membership rows are written exclusively by the create-checkout /
-- verify-checkout / stripe-webhook edge functions via the service role,
-- which bypasses RLS, so removing client write access changes no feature.
DROP POLICY IF EXISTS insert_own_membership ON public.memberships;
REVOKE INSERT, UPDATE, DELETE ON public.memberships FROM anon, authenticated;
-- The app still reads its own membership through select_own_membership.
GRANT SELECT ON public.memberships TO anon, authenticated;