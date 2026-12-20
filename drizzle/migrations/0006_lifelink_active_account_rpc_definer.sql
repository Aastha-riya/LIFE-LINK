ALTER FUNCTION public.cancel_blood_request(bigint) SECURITY DEFINER;
ALTER FUNCTION public.get_blood_matches(bigint) SECURITY DEFINER;
ALTER FUNCTION public.discover_resources(text,text,text,text,text,integer,integer) SECURITY DEFINER;
ALTER FUNCTION public.create_blood_match(bigint,text,bigint) SECURITY DEFINER;
ALTER FUNCTION public.transition_blood_match(bigint,text) SECURITY DEFINER;
ALTER FUNCTION public.list_my_blood_matches() SECURITY DEFINER;