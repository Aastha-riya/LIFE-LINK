import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Droplet, ShieldCheck } from "lucide-react";
import { AuthPanel } from "@/components/auth-panel";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in or create an account | LifeLink" },
    { name: "description", content: "Sign in to your private LifeLink workspace or create an account." },
    { property: "og:title", content: "Sign in | LifeLink" },
    { property: "og:description", content: "Access your private LifeLink blood-coordination workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  return <main className="auth-route-page">
    <header className="auth-route-header"><Link to="/" className="brand"><span className="brand-mark"><Droplet size={19} fill="currentColor" /></span><span>LifeLink</span></Link><Link to="/" className="text-link"><ArrowLeft size={14} />Back to LifeLink</Link></header>
    <div className="auth-route-layout"><section className="auth-route-copy"><p className="eyebrow"><span className="eyebrow-dot" /> A human connection, when it matters</p><h1>Your next step<br /><em>starts here.</em></h1><p>Sign in or create an account to coordinate blood requests, verified donors, and blood-bank availability.</p><div className="auth-route-assurance"><ShieldCheck size={18} /><span>Your requests and contact details stay private.</span></div></section><section className="auth-route-card"><div className="auth-route-card-heading"><p className="eyebrow">Welcome to LifeLink</p><h2>Start with a connection.</h2><p>Use your email or continue with a trusted sign-in option.</p></div><AuthPanel /></section></div>
    <footer className="auth-route-footer"><span>LifeLink · blood care, connected</span><span>Coordination only — not clinical advice</span></footer>
  </main>;
}