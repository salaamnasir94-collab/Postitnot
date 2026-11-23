-- F9 (continued): TRUNCATE is not filtered by row level security, so leaving
-- it granted to anon left every table open to mass deletion if it could ever
-- be reached. TRIGGER and REFERENCES are likewise unnecessary for a client.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'analytics_events','app_config','feedback','hype_voices','memberships',
    'orders','rage_profiles','rage_shares','referrals','star_center_attempts'
  ]) LOOP
    EXECUTE format('REVOKE TRUNCATE, TRIGGER, REFERENCES ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;