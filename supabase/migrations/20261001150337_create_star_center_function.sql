/*
# Star Center data function

SECURITY DEFINER function `star_center_data(p_pin text)`:
- Verifies the caller knows the owner PIN stored in app_config.
- Returns a single jsonb with every Star Center report:
  downloads (installs) by day with geo breakdown, shares, rewards, purchases
  ranked by weapon and by room, session/rage durations, rounds, feedback
  submissions, and a demographic snapshot from self-identified feedback.
- On wrong PIN: raises 'denied' so the caller gets a clean failure.

The client cannot read analytics_events or feedback directly (no SELECT
policies); this function is the only read path, gated by the PIN.

Run of the art: uses jsonb_build_object so the shape is stable for the UI.
*/

CREATE OR REPLACE FUNCTION star_center_data(p_pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored text;
  v_result jsonb;
BEGIN
  IF p_pin IS NULL THEN
    RAISE EXCEPTION 'denied';
  END IF;

  SELECT value INTO v_stored FROM app_config WHERE key = 'star_center_pin';
  IF v_stored IS NULL OR p_pin <> v_stored THEN
    RAISE EXCEPTION 'denied';
  END IF;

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
        'day', d,
        'count', c,
        'ios', ios,
        'android', android,
        'web', web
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
      'rounds',          (SELECT count(*) FROM analytics_events WHERE event_type = 'round'),
      'total_seconds',   (SELECT coalesce(sum(value),0) FROM analytics_events WHERE event_type = 'round'),
      'avg_seconds',     (SELECT coalesce(avg(value),0) FROM analytics_events WHERE event_type = 'round'),
      'max_seconds',     (SELECT coalesce(max(value),0) FROM analytics_events WHERE event_type = 'round')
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
$$;

REVOKE EXECUTE ON FUNCTION star_center_data(text) FROM anon;
GRANT EXECUTE ON FUNCTION star_center_data(text) TO authenticated;
