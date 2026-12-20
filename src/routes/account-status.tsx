import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Droplet, LogOut, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isLifeLinkAccountActive } from "@/lib/lifelink-validation";

export const Route = createFileRoute("/account-status")({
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
    if (isLifeLinkAccountActive(profile.account_status)) throw redirect({ to: "/" });
    return { accountStatus: profile.account_status };
  },
  head: () => ({ meta: [{ title: "Account status | LifeLink" }] }),
  component: AccountStatusPage,
});

function AccountStatusPage() {
  const { accountStatus } = Route.useRouteContext();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const isBanned = accountStatus === "BANNED";

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await navigate({ to: "/auth", replace: true });
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  return <main className="auth-wall">
    <Link to="/" className="brand"><span className="brand-mark"><Droplet size={19} fill="currentColor" /></span><span>LifeLink</span></Link>
    <section className="auth-wall-card">
      <p className="eyebrow"><ShieldCheck size={14} /> Account status</p>
      <h1>{isBanned ? "This account is blocked" : "This account is inactive"}</h1>
      <p>Your LifeLink workspace is unavailable right now. Your existing records remain private. Please contact the LifeLink administrator to request a review.</p>
      {signOutError ? <p role="alert">We couldn’t sign you out. Please try again.</p> : null}
      <button className="button button-outline" type="button" disabled={signingOut} onClick={() => void handleSignOut()}>
        <LogOut size={15} />{signingOut ? "Signing out…" : "Sign out"}
      </button>
    </section>
  </main>;
}