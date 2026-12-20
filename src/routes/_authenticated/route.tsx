import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isLifeLinkAccountActive } from "@/lib/lifelink-validation";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_status")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError || !profile) throw redirect({ to: "/auth" });
    if (!isLifeLinkAccountActive(profile.account_status)) throw redirect({ to: "/account-status" });
  },
  component: () => <Outlet />,
});