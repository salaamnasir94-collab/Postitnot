-- F9: keep only the privileges the app actually exercises. RLS already
-- denied these verbs (no matching policy), so this is defence in depth
-- against a future permissive policy.

-- analytics_events: client only inserts fire-and-forget events.
REVOKE SELECT, UPDATE, DELETE ON public.analytics_events FROM anon, authenticated;
GRANT INSERT ON public.analytics_events TO anon, authenticated;

-- feedback: client only submits feedback; reads happen via star_center_data.
REVOKE SELECT, UPDATE, DELETE ON public.feedback FROM anon, authenticated;
GRANT INSERT ON public.feedback TO anon, authenticated;

-- rage_shares: inserts only; reads are column-restricted already.
REVOKE UPDATE, DELETE ON public.rage_shares FROM anon, authenticated;
GRANT INSERT ON public.rage_shares TO anon, authenticated;

-- orders: written and read exclusively by the payment edge functions.
REVOKE ALL ON public.orders FROM anon, authenticated;

-- app_config: holds the owner PIN; only star_center_data may read it.
REVOKE ALL ON public.app_config FROM anon, authenticated;

-- rage_profiles: the app reads, inserts and updates its own row.
REVOKE DELETE ON public.rage_profiles FROM anon, authenticated;

-- hype_voices: the app reads, inserts, updates and deletes its own row.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hype_voices TO anon, authenticated;