import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowDownRight, ArrowRight, Bell, Droplet, HeartPulse, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { AuthPanel } from "@/components/auth-panel";
import { PageFrame } from "@/components/lifelink-app";
import { AccountProfileCard } from "@/components/account-profile-card";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { isLifeLinkAccountActive } from "@/lib/lifelink-validation";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LifeLink — blood care, connected" },
      { name: "description", content: "Coordinate blood requests, verified donors, and blood-bank availability in one private workspace." },
      { property: "og:title", content: "LifeLink — blood care, connected" },
      { property: "og:description", content: "Connect people coordinating an urgent blood need with verified local resources." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user, name, loading } = useAuth();
  const navigate = useNavigate();
  const requestCount = useQuery({
    queryKey: ["home-request-count", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { count, error } = await supabase.from("blood_requests").select("id", { count: "exact", head: true }).eq("user_id", user?.id ?? "");
      if (error) throw error;
      return count ?? 0;
    },
  });
  const accountProfile = useQuery({
    queryKey: ["my-account-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,email,phone,account_status").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const donorProfile = useQuery({
    queryKey: ["home-donor-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("donors").select("id,verification_status,availability_status").eq("user_id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const bankProfile = useQuery({
    queryKey: ["home-bank-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("blood_banks").select("id,verification_status,status").eq("user_id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (accountProfile.data && !isLifeLinkAccountActive(accountProfile.data.account_status)) {
      void navigate({ to: "/account-status", replace: true });
    }
  }, [accountProfile.data, navigate]);

  if (loading) {
    return <div className="boot-screen"><span className="brand-mark"><Droplet size={20} fill="currentColor" /></span><span>Opening your LifeLink…</span></div>;
  }

  if (user) {
    if (accountProfile.isPending || !accountProfile.data || !isLifeLinkAccountActive(accountProfile.data.account_status)) {
      return <div className="boot-screen"><span className="brand-mark"><Droplet size={20} fill="currentColor" /></span><span>Checking your LifeLink account…</span></div>;
    }
    return (
      <PageFrame title={`Good ${getGreeting()}, ${(accountProfile.data?.full_name || name).split(" ")[0] || "there"}`} eyebrow="Your LifeLink overview">
        <section className="welcome-banner">
          <div className="welcome-copy">
            <p className="eyebrow eyebrow-light"><Sparkles size={14} /> A little help can mean everything</p>
            <h2>Make the next step<br className="desktop-break" /> a simple one.</h2>
            <p>Request the blood you need, offer to donate, or keep your blood bank’s availability current.</p>
            <div className="welcome-actions">
              <Link to="/requests" className="button button-white">Create a request <ArrowRight size={16} /></Link>
              <Link to="/donor" className="button button-translucent">Become a donor</Link>
            </div>
          </div>
          <div className="welcome-symbol" aria-hidden="true"><HeartPulse size={142} strokeWidth={0.9} /></div>
          <div className="welcome-orbit welcome-orbit-one" />
          <div className="welcome-orbit welcome-orbit-two" />
        </section>

        <section className="stat-grid" aria-label="Your LifeLink activity">
          <article className="stat-card"><span className="stat-icon stat-icon-red"><Droplet size={19} /></span><span className="stat-label">Your requests</span><strong>{requestCount.isPending ? "—" : requestCount.data ?? 0}</strong><span className="stat-note">Blood needs you’re coordinating</span></article>
          <article className="stat-card"><span className="stat-icon stat-icon-green"><ShieldCheck size={19} /></span><span className="stat-label">Donor profile</span><strong>{donorProfile.data?.verification_status === "VERIFIED" ? "Verified" : donorProfile.data ? "In review" : "Not set up"}</strong><span className="stat-note">{donorProfile.data?.availability_status === "AVAILABLE" ? "Available to be contacted" : "Your profile, your choice"}</span></article>
          <article className="stat-card"><span className="stat-icon stat-icon-blue"><MapPin size={19} /></span><span className="stat-label">Blood bank</span><strong>{bankProfile.data?.verification_status === "VERIFIED" ? "Verified" : bankProfile.data ? "In review" : "Not connected"}</strong><span className="stat-note">Add a bank profile and inventory</span></article>
        </section>

        <div className="section-heading"><div><p className="eyebrow">Pick up where you are</p><h2>Your next step</h2></div><Link to="/activity" className="text-link">View activity <ArrowRight size={15} /></Link></div>
        <section className="action-grid">
          <Link to="/requests" className="action-card action-card-request"><span className="action-card-icon"><Droplet size={21} /></span><span className="action-card-title">I need blood</span><span className="action-card-copy">Create and follow a request. LifeLink can look for verified, exact blood-group matches.</span><span className="action-card-link">Manage requests <ArrowRight size={15} /></span></Link>
          <Link to="/donor" className="action-card"><span className="action-card-icon action-icon-green"><HeartPulse size={21} /></span><span className="action-card-title">I can donate</span><span className="action-card-copy">Share your blood group and broad location, then choose when you’re available.</span><span className="action-card-link">Set up donor profile <ArrowRight size={15} /></span></Link>
          <Link to="/blood-bank" className="action-card"><span className="action-card-icon action-icon-blue"><ShieldCheck size={21} /></span><span className="action-card-title">I manage a blood bank</span><span className="action-card-copy">Keep verified bank details and available units up to date for your team.</span><span className="action-card-link">Manage a blood bank <ArrowRight size={15} /></span></Link>
        </section>

        <AccountProfileCard />

        <div className="safety-note"><ShieldCheck size={19} /><p><strong>Careful coordination, not clinical advice.</strong> Matches use exact blood groups and logistics only. A qualified healthcare professional must confirm clinical suitability.</p></div>
      </PageFrame>
    );
  }

  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="brand"><span className="brand-mark"><Droplet size={19} fill="currentColor" /></span><span>LifeLink</span></Link>
        <div className="landing-nav-right"><span className="nav-caption"><ShieldCheck size={15} /> Private by design</span><a href="#get-started" className="button button-dark">Get started <ArrowDownRight size={16} /></a></div>
      </header>
      <div className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> A human connection, when it matters</p>
          <h1>Blood care<br /><em>works better</em><br />together.</h1>
          <p className="landing-lede">LifeLink brings people coordinating a blood need together with verified donors and blood banks — thoughtfully, privately, and one practical step at a time.</p>
          <div className="landing-hero-foot"><div className="landing-heart"><HeartPulse size={20} /></div><p><strong>Made for clearer coordination.</strong><br />Your health team stays in charge of care.</p></div>
          <div className="landing-squiggle" aria-hidden="true"><svg viewBox="0 0 310 50" fill="none"><path d="M4 28h48l12-15 17 31 16-27 12 11h30l12-14 16 26 18-31 13 19h58l13-10 15 14h31" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        </div>
        <section id="get-started" className="auth-card-wrap"><div className="auth-card-heading"><p className="eyebrow">Welcome to LifeLink</p><h2>Start with a connection.</h2><p>Sign in or create your account to coordinate your next step.</p></div><AuthPanel /><div className="auth-card-foot"><ShieldCheck size={14} /> Your contact details stay private.</div></section>
      </div>
      <section className="landing-bottom"><div className="landing-bottom-intro"><span className="landing-bottom-icon"><Bell size={18} /></span><p><strong>Stay in the loop.</strong> Follow requests and coordination updates in one place.</p></div><Link to="/discover" className="text-link">Explore how LifeLink works <ArrowRight size={15} /></Link></section>
      <footer className="landing-footer"><span>© LifeLink</span><span>Connecting lives, one drop at a time.</span></footer>
    </main>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}