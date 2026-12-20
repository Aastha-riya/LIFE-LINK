CREATE FUNCTION public.lifelink_require_active_user() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.account_status = 'ACTIVE') THEN
    RAISE EXCEPTION 'This LifeLink account is not active.' USING ERRCODE = '42501';
  END IF;
END; $$;
REVOKE ALL ON FUNCTION public.lifelink_require_active_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lifelink_require_active_user() TO authenticated;

ALTER FUNCTION public.cancel_blood_request(bigint) RENAME TO lifelink_cancel_blood_request_impl;
REVOKE ALL ON FUNCTION public.lifelink_cancel_blood_request_impl(bigint) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.cancel_blood_request(p_request_id bigint) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); PERFORM public.lifelink_cancel_blood_request_impl(p_request_id); END; $$;
REVOKE ALL ON FUNCTION public.cancel_blood_request(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_blood_request(bigint) TO authenticated;

ALTER FUNCTION public.get_blood_matches(bigint) RENAME TO lifelink_get_blood_matches_impl;
REVOKE ALL ON FUNCTION public.lifelink_get_blood_matches_impl(bigint) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.get_blood_matches(p_request_id bigint) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); RETURN public.lifelink_get_blood_matches_impl(p_request_id); END; $$;
REVOKE ALL ON FUNCTION public.get_blood_matches(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_blood_matches(bigint) TO authenticated;

ALTER FUNCTION public.discover_resources(text,text,text,text,text,integer,integer) RENAME TO lifelink_discover_resources_impl;
REVOKE ALL ON FUNCTION public.lifelink_discover_resources_impl(text,text,text,text,text,integer,integer) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.discover_resources(p_source_type text DEFAULT 'ALL', p_blood_group text DEFAULT NULL, p_city text DEFAULT NULL, p_state text DEFAULT NULL, p_postal_code text DEFAULT NULL, p_page integer DEFAULT 0, p_size integer DEFAULT 20) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); RETURN public.lifelink_discover_resources_impl(p_source_type,p_blood_group,p_city,p_state,p_postal_code,p_page,p_size); END; $$;
REVOKE ALL ON FUNCTION public.discover_resources(text,text,text,text,text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.discover_resources(text,text,text,text,text,integer,integer) TO authenticated;

ALTER FUNCTION public.create_blood_match(bigint,text,bigint) RENAME TO lifelink_create_blood_match_impl;
REVOKE ALL ON FUNCTION public.lifelink_create_blood_match_impl(bigint,text,bigint) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.create_blood_match(p_request_id bigint,p_source_type text,p_source_id bigint) RETURNS bigint
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); RETURN public.lifelink_create_blood_match_impl(p_request_id,p_source_type,p_source_id); END; $$;
REVOKE ALL ON FUNCTION public.create_blood_match(bigint,text,bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_blood_match(bigint,text,bigint) TO authenticated;

ALTER FUNCTION public.transition_blood_match(bigint,text) RENAME TO lifelink_transition_blood_match_impl;
REVOKE ALL ON FUNCTION public.lifelink_transition_blood_match_impl(bigint,text) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.transition_blood_match(p_match_id bigint,p_action text) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); PERFORM public.lifelink_transition_blood_match_impl(p_match_id,p_action); END; $$;
REVOKE ALL ON FUNCTION public.transition_blood_match(bigint,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_blood_match(bigint,text) TO authenticated;

ALTER FUNCTION public.list_my_blood_matches() RENAME TO lifelink_list_my_blood_matches_impl;
REVOKE ALL ON FUNCTION public.lifelink_list_my_blood_matches_impl() FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.list_my_blood_matches() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$ BEGIN PERFORM public.lifelink_require_active_user(); RETURN public.lifelink_list_my_blood_matches_impl(); END; $$;
REVOKE ALL ON FUNCTION public.list_my_blood_matches() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_blood_matches() TO authenticated;