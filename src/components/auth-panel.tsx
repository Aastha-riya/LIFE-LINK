import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export function AuthPanel() {
  const { signIn, signUp, signInSocial } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setConfirmation(false);
    try {
      if (mode === "signup") {
        const result = await signUp(name, email, phone, password);
        if (result.emailConfirmationRequired) {
          setConfirmation(true);
        } else {
          toast.success("Your LifeLink account is ready.");
        }
      } else {
        await signIn(email, password);
        toast.success("Welcome back.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn't complete that sign-in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google") {
    setBusy(true);
    try {
      await signInSocial(provider);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That sign-in option is unavailable right now.");
      setBusy(false);
    }
  }

  if (confirmation) {
    return <div className="confirmation-panel" role="status"><span className="confirmation-icon"><Mail size={21} /></span><h3>Check your inbox</h3><p>We sent a confirmation link to your email. Verify it to finish creating your LifeLink account.</p><button className="text-link button-as-link" type="button" onClick={() => { setConfirmation(false); setMode("signin"); }}>Back to sign in <ArrowRight size={15} /></button></div>;
  }

  return (
    <div className="auth-panel">
      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button className={mode === "signup" ? "auth-tab is-active" : "auth-tab"} type="button" role="tab" aria-selected={mode === "signup"} onClick={() => setMode("signup")}>Create account</button>
        <button className={mode === "signin" ? "auth-tab is-active" : "auth-tab"} type="button" role="tab" aria-selected={mode === "signin"} onClick={() => setMode("signin")}>Sign in</button>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {mode === "signup" && <label className="field-label"><span>Your name</span><span className="input-shell"><UserRound size={16} /><input name="name" autoComplete="name" placeholder="Name you go by" required minLength={2} maxLength={120} /></span></label>}
        <label className="field-label"><span>Email address</span><span className="input-shell"><Mail size={16} /><input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></span></label>
        {mode === "signup" && <label className="field-label"><span>Phone number <small>Optional</small></span><span className="input-shell"><Phone size={16} /><input name="phone" type="tel" autoComplete="tel" placeholder="For your account profile" /></span></label>}
        <label className="field-label"><span>Password</span><span className="input-shell"><LockKeyhole size={16} /><input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} required minLength={mode === "signup" ? 8 : undefined} /></span></label>
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : null}{mode === "signup" ? "Create my account" : "Sign in"}<ArrowRight size={16} /></button>
      </form>
      <div className="auth-divider"><span />or continue with<span /></div>
      <div className="social-buttons">
        <button type="button" className="social-button social-google" onClick={() => void social("google")} disabled={busy}><GoogleMark />Continue with Google</button>
      </div>
      <p className="auth-terms">By continuing, you agree to use LifeLink for coordination — not as a substitute for clinical advice.</p>
    </div>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" className="google-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}