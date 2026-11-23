-- F5: the owner analytics PIN was guessable at unlimited speed by anyone
-- holding the public anon key. Add a failed-attempt ledger with a lockout
-- and a fixed delay on every call, both enforced inside the function.
CREATE TABLE IF NOT EXISTS public.star_center_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caller text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.star_center_attempts ENABLE ROW LEVEL SECURITY;
-- No policies and no grants: only the SECURITY DEFINER function below
-- and the service role may touch this table.
REVOKE ALL ON public.star_center_attempts FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS star_center_attempts_caller_time_idx
  ON public.star_center_attempts (caller, created_at DESC);

CREATE OR REPLACE FUNCTION public.star_center_data(p_pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
v_stored text;
v_result jsonb;
v_caller text;
v_fails int;
BEGIN
v_caller := coalesce(nullif(request_player_id(), ''), 'unknown');

-- Fixed cost on every attempt: makes high-rate guessing impractical.
PERFORM pg_sleep(0.6);

DELETE FROM star_center_attempts WHERE created_at < now() - interval '1 day';

SELECT count(*) INTO v_fails
FROM star_center_attempts
WHERE caller = v_caller
AND created_at > now() - interval '15 minutes';

IF v_fails >= 8 THEN
RAISE EXCEPTION 'denied';
END IF;

IF p_pin IS NULL THEN
INSERT INTO star_center_attempts (caller) VALUES (v_caller);
RAISE EXCEPTION 'denied';
END IF;

SELECT value INTO v_stored FROM app_config WHERE key = 'star_center_pin';
IF v_stored IS NULL OR p_pin <> v_stored THEN
INSERT INTO star_center_attempts (caller) VALUES (v_caller);
RAISE EXCEPTION 'denied';
END IF;

-- Correct PIN: clear this caller's failure history.
DELETE FROM star_center_attempts WHERE caller = v_caller;

SELECT jsonb_build_object(
'generated_at', now(),

'totals', jsonb_build_object(
'installs',    (SELECT count(*) FROM analytics_events WHERE event_type = 'install'),
'shares',      (SELECT count(*) FROM analytics_events WHERE event_type = 'share'),
'rewards',     (SELECT count(*) FROM analytics_events WHERE event_type = 'reward'),
'purchases',   (SELECT count(*) FROM analytics_events WHERE event_type = 'purchase'),
'rounds',      (SELECT count(*) FROM analytics_events WHERE event_type = 'round'),
'feedback',    (SELECT count(*) FROM feedback),
'revenue_cents', (SELECT coalesce(sum(value),0) FROM analytics_events WHERE event_type = 'purchase')
),

'downloads_by_day', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'day', d, 'count', c, 'ios', ios, 'android', android, 'web', web
) ORDER BY d DESC), '[]'::jsonb)
FROM (
SELECT date_trunc('day', created_at) AS d,
count(*) AS c,
count(*) FILTER (WHERE platform = 'ios') AS ios,
count(*) FILTER (WHERE platform = 'android') AS android,
count(*) FILTER (WHERE platform = 'web') AS web
FROM analytics_events
WHERE event_type = 'install'
GROUP BY 1
) x
),

'downloads_by_geo', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'country', country, 'region', region, 'city', city, 'continent', continent, 'count', c
) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT country, region, city, continent, count(*) AS c
FROM analytics_events
WHERE event_type = 'install'
GROUP BY 1,2,3,4
) g
),

'shares_by_day', (
SELECT coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', c) ORDER BY d DESC), '[]'::jsonb)
FROM (
SELECT date_trunc('day', created_at) AS d, count(*) AS c
FROM analytics_events WHERE event_type = 'share'
GROUP BY 1
) s
),

'rewards_by_day', (
SELECT coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', c, 'ammo', a) ORDER BY d DESC), '[]'::jsonb)
FROM (
SELECT date_trunc('day', created_at) AS d, count(*) AS c, coalesce(sum(value),0) AS a
FROM analytics_events WHERE event_type = 'reward'
GROUP BY 1
) r
),

'weapon_ranking', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'item_id', item_id, 'purchases', c, 'revenue_cents', rev
) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT item_id, count(*) AS c, coalesce(sum(value),0) AS rev
FROM analytics_events
WHERE event_type = 'purchase' AND meta->>'item_kind' = 'weapon'
GROUP BY 1
) w
),

'room_ranking', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'item_id', item_id, 'purchases', c, 'revenue_cents', rev
) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT item_id, count(*) AS c, coalesce(sum(value),0) AS rev
FROM analytics_events
WHERE event_type = 'purchase' AND meta->>'item_kind' = 'room'
GROUP BY 1
) rm
),

'ammo_ranking', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'item_id', item_id, 'purchases', c, 'revenue_cents', rev
) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT item_id, count(*) AS c, coalesce(sum(value),0) AS rev
FROM analytics_events
WHERE event_type = 'purchase' AND meta->>'item_kind' = 'ammo'
GROUP BY 1
) a
),

'rage_durations', jsonb_build_object(
'rounds',        (SELECT count(*) FROM analytics_events WHERE event_type = 'round'),
'total_seconds', (SELECT coalesce(sum(value),0) FROM analytics_events WHERE event_type = 'round'),
'avg_seconds',   (SELECT coalesce(avg(value),0) FROM analytics_events WHERE event_type = 'round'),
'max_seconds',   (SELECT coalesce(max(value),0) FROM analytics_events WHERE event_type = 'round')
),

'demographics', jsonb_build_object(
'gender', (
SELECT coalesce(jsonb_agg(jsonb_build_object('gender', gender, 'count', c) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT meta->>'gender' AS gender, count(*) AS c
FROM analytics_events
WHERE event_type = 'feedback' AND meta->>'gender' IS NOT NULL
GROUP BY 1
) g
),
'by_geo', (
SELECT coalesce(jsonb_agg(jsonb_build_object('country', country, 'count', c) ORDER BY c DESC), '[]'::jsonb)
FROM (
SELECT country, count(*) AS c
FROM analytics_events
WHERE event_type = 'install' AND country IS NOT NULL
GROUP BY 1
) gg
),
'email_opt_in', (SELECT count(*) FROM feedback WHERE email IS NOT NULL),
'feedback_total', (SELECT count(*) FROM feedback)
),

'recent_feedback', (
SELECT coalesce(jsonb_agg(jsonb_build_object(
'email', email, 'gender', gender, 'rating', rating,
'category', category, 'message', message, 'created_at', created_at
) ORDER BY created_at DESC), '[]'::jsonb)
FROM (SELECT * FROM feedback ORDER BY created_at DESC LIMIT 100) f
)
)
INTO v_result;

RETURN v_result;
END;
$function$;