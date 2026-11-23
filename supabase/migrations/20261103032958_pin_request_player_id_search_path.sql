-- F10: pin the lookup path on the helper every ownership policy depends on.
CREATE OR REPLACE FUNCTION public.request_player_id()
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
SELECT COALESCE(
NULLIF(current_setting('request.headers', true)::json->>'x-player-id', ''),
''
);
$function$;