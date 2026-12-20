ALTER TABLE public.profiles
  ADD COLUMN account_status text NOT NULL DEFAULT 'ACTIVE'
  CHECK (account_status IN ('ACTIVE','INACTIVE','BANNED'));
CREATE FUNCTION public.lifelink_is_active_user() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.account_status = 'ACTIVE') $$;
REVOKE ALL ON FUNCTION public.lifelink_is_active_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lifelink_is_active_user() TO authenticated, service_role;
ALTER POLICY profiles_update_own ON public.profiles
  USING (id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()))
  WITH CHECK (id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY donors_read_own ON public.donors
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY donors_insert_own ON public.donors
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY donors_update_own ON public.donors
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_banks_read_own ON public.blood_banks
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_banks_insert_own ON public.blood_banks
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_banks_update_own ON public.blood_banks
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_inventory_read_own ON public.blood_inventory
  USING ((SELECT public.lifelink_is_active_user()) AND EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_inventory.blood_bank_id AND b.user_id = (SELECT auth.uid())));
ALTER POLICY blood_inventory_insert_own ON public.blood_inventory
  WITH CHECK ((SELECT public.lifelink_is_active_user()) AND EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_inventory.blood_bank_id AND b.user_id = (SELECT auth.uid())));
ALTER POLICY blood_inventory_update_own ON public.blood_inventory
  USING ((SELECT public.lifelink_is_active_user()) AND EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_inventory.blood_bank_id AND b.user_id = (SELECT auth.uid())))
  WITH CHECK ((SELECT public.lifelink_is_active_user()) AND EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_inventory.blood_bank_id AND b.user_id = (SELECT auth.uid())));
ALTER POLICY blood_inventory_delete_own ON public.blood_inventory
  USING ((SELECT public.lifelink_is_active_user()) AND EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_inventory.blood_bank_id AND b.user_id = (SELECT auth.uid())));
ALTER POLICY blood_requests_read_own ON public.blood_requests
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_requests_insert_own ON public.blood_requests
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_requests_update_open_own ON public.blood_requests
  USING (user_id = (SELECT auth.uid()) AND status = 'OPEN' AND (SELECT public.lifelink_is_active_user()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND status = 'OPEN' AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY blood_matches_read_participant ON public.blood_matches
  USING ((SELECT public.lifelink_is_active_user()) AND (
    EXISTS (SELECT 1 FROM public.blood_requests r WHERE r.id = blood_matches.blood_request_id AND r.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.donors d WHERE d.id = blood_matches.donor_id AND d.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.blood_banks b WHERE b.id = blood_matches.blood_bank_id AND b.user_id = (SELECT auth.uid()))
  ));
ALTER POLICY notifications_read_own ON public.notifications
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
ALTER POLICY notifications_update_own ON public.notifications
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.lifelink_is_active_user()));
CREATE FUNCTION public.lifelink_block_inactive_user_write() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$ DECLARE v_user_id uuid := (SELECT auth.uid()); BEGIN
  IF v_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_user_id AND p.account_status = 'ACTIVE') THEN
    RAISE EXCEPTION 'This LifeLink account is not active.' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.lifelink_block_inactive_user_write() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_active_user_write BEFORE UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER donors_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.donors FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER blood_banks_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.blood_banks FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER blood_inventory_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.blood_inventory FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER blood_requests_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.blood_requests FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER blood_matches_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.blood_matches FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
CREATE TRIGGER notifications_active_user_write BEFORE INSERT OR UPDATE OR DELETE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.lifelink_block_inactive_user_write();
GRANT ALL ON public.profiles, public.user_roles, public.donors, public.blood_banks, public.blood_inventory, public.blood_requests, public.blood_matches, public.notifications TO service_role;