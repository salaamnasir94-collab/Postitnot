-- F6: referral rows were readable by everyone, publishing every referral
-- code. The app's only legitimate read is "how many people used my code",
-- which is now served by a definer function that returns a count only.
-- F7: referral rows had no uniqueness and allowed self-referral, so the
-- count (and the bonus it drives) could be farmed.
DROP POLICY IF EXISTS anon_select_referrals ON public.referrals;
REVOKE SELECT, UPDATE, DELETE ON public.referrals FROM anon, authenticated;

DROP POLICY IF EXISTS anon_insert_referrals ON public.referrals;
CREATE POLICY players_insert_referrals ON public.referrals
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    code IS NOT NULL AND length(trim(code)) > 0
    AND referred_by IS NOT NULL AND length(trim(referred_by)) > 0
    AND code <> referred_by
  );

DELETE FROM public.referrals a
USING public.referrals b
WHERE a.code = b.code AND a.created_at > b.created_at;

DELETE FROM public.referrals WHERE code = referred_by;

CREATE UNIQUE INDEX IF NOT EXISTS referrals_code_key
  ON public.referrals (code);

ALTER TABLE public.referrals
  DROP CONSTRAINT IF EXISTS referrals_no_self_referral;
ALTER TABLE public.referrals
  ADD CONSTRAINT referrals_no_self_referral CHECK (code <> referred_by);

CREATE OR REPLACE FUNCTION public.referral_count(p_code text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT count(*)::int FROM referrals
  WHERE p_code IS NOT NULL
    AND length(trim(p_code)) > 0
    AND referred_by = p_code;
$function$;

REVOKE ALL ON FUNCTION public.referral_count(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.referral_count(text) TO anon, authenticated;