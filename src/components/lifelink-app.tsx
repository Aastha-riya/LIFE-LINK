import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Activity, Bell, Droplet, HeartPulse, Home, LogOut, Search, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AuthPanel } from "@/components/auth-panel";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: Home },
  { to: "/requests", label: "Blood requests", icon: Droplet },
  { to: "/donor", label: "Donor profile", icon: HeartPulse },
  { to: "/blood-bank", label: "Blood bank", icon: ShieldCheck },
  { to: "/discover", label: "Discover", icon: Search },
  { to: "/activity", label: "Activity", icon: Activity },
] as const;

export function PageFrame({ title, eyebrow, children, headerAction }: { title: string; eyebrow: string; children: ReactNode; headerAction?: ReactNode }) {
  const { user, name, loading, signOut, updateDisplayName } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [signingOut, setSigningOut] = useState(false);
  const profile = useQuery({
    queryKey: ["my-account-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,email,phone,account_status").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => { if (profile.data?.full_name) updateDisplayName(profile.data.full_name); }, [profile.data?.full_name, updateDisplayName]);

  if (loading) return <div className="boot-screen"><span className="brand-mark"><Droplet size={20} fill="currentColor" /></span><span>Opening your LifeLink…</span></div>;
  if (!user) {
    return <main className="auth-wall"><Link to="/" className="brand"><span className="brand-mark"><Droplet size={19} fill="currentColor" /></span><span>LifeLink</span></Link><section className="auth-wall-card"><p className="eyebrow">A private workspace</p><h1>Sign in to continue</h1><p>Your LifeLink records are visible only to you and the people involved in a match.</p><AuthPanel /></section></main>;
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await signOut();
      await navigate({ to: "/auth", replace: true });
    } catch { toast.error("We couldn't sign you out. Please try again."); } finally { setSigningOut(false); }
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link to="/" className="brand brand-sidebar"><span className="brand-mark"><Droplet size={19} fill="currentColor" /></span><span>LifeLink</span></Link>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="LifeLink navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to || (item.to === "/requests" && pathname.startsWith("/matches/"));
            return <Link key={item.to} to={item.to} className={active ? "side-link is-active" : "side-link"}><Icon size={18} /><span>{item.label}</span>{item.label === "Activity" ? <span className="nav-live-dot" /> : null}</Link>;
          })}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-safety"><ShieldCheck size={17} /><span>Your details stay private</span></div><button className="side-signout" type="button" disabled={signingOut} onClick={() => void handleSignOut()}><LogOut size={17} />{signingOut ? "Signing out…" : "Sign out"}</button></div>
      </aside>
      <div className="workspace-body">
        <header className="workspace-header"><div className="workspace-header-title"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div><div className="workspace-header-tools">{headerAction}<span className="header-user"><span className="user-initial">{(profile.data?.full_name || name).trim().charAt(0).toUpperCase()}</span><span className="header-user-info"><strong>{profile.data?.full_name || name}</strong><small>{user.email}</small></span></span><button className="header-signout-mobile icon-button" type="button" aria-label="Sign out" disabled={signingOut} onClick={() => void handleSignOut()}><LogOut size={16} /></button></div></header>
        <main className="workspace-content">{children}</main>
        <footer className="workspace-footer"><span>LifeLink · blood care, connected</span><span><ShieldCheck size={14} /> For coordination only — not clinical advice</span></footer>
      </div>
    </div>
  );
}