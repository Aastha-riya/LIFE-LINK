import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, Save, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export function AccountProfileCard() {
  const { user, updateDisplayName } = useAuth();
  const cache = useQueryClient();
  const [errorText, setErrorText] = useState("");
  const profile = useQuery({
    queryKey: ["my-account-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,email,phone,account_status").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (!user) throw new Error("Sign in to update your profile.");
      const fullName = String(form.get("fullName") ?? "").trim();
      const phoneValue = String(form.get("phone") ?? "").trim();
      if (fullName.length < 2) throw new Error("Enter a name with at least two characters.");
      const { error } = await supabase.from("profiles").update({ full_name: fullName, phone: phoneValue || null }).eq("id", user.id);
      if (error) throw error;
      return fullName;
    },
    onSuccess: async (fullName) => {
      updateDisplayName(fullName);
      await cache.invalidateQueries({ queryKey: ["my-account-profile", user?.id] });
      setErrorText("");
      toast.success("Your account profile was updated.");
    },
    onError: (error) => setErrorText(error instanceof Error ? error.message : "We couldn't update your profile."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(new FormData(event.currentTarget));
  }

  return <section className="panel account-panel">
    <div className="panel-heading"><div><h2>Account profile</h2><p>Your name and phone are private to your account.</p></div><span className="form-heading-icon"><UserRound size={18} /></span></div>
    {profile.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Loading your account…</div> : profile.error ? <p className="inline-error">We couldn’t load your account details.</p> : profile.data ? <>
      {errorText ? <p className="inline-error" role="alert"><CircleAlert size={14} />{errorText}</p> : null}
      <form className="profile-inline" onSubmit={submit}>
        <label className="form-field">Name<input name="fullName" defaultValue={profile.data.full_name} required minLength={2} maxLength={120} /></label>
        <label className="form-field">Phone number <small>Optional</small><input type="tel" name="phone" defaultValue={profile.data.phone ?? ""} autoComplete="tel" /></label>
        <button className="button button-outline" type="submit" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={15} /> : <Save size={15} />}Save profile</button>
      </form>
      <p className="account-email-note">Signed in as <strong>{profile.data.email}</strong>. To keep account access safe, the email address can’t be changed here.</p>
    </> : <p className="subtle-copy">Your account profile is still being set up. Refresh to try again.</p>}
  </section>;
}