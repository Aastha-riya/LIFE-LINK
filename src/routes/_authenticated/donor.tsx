import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CircleAlert, Droplet, HeartPulse, LoaderCircle, MapPin, Save, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AvailabilityPicker, BloodGroupPicker } from "@/components/blood-group-picker";
import { PageFrame } from "@/components/lifelink-app";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { BLOOD_GROUPS, availabilitySchema, bloodGroupSchema } from "@/lib/lifelink-validation";

export const Route = createFileRoute("/_authenticated/donor")({
  head: () => ({ meta: [
    { title: "Donor profile | LifeLink" },
    { name: "description", content: "Manage your blood group, broad location, and donor availability in your private LifeLink profile." },
    { property: "og:title", content: "Donor profile | LifeLink" },
    { property: "og:description", content: "Choose when you’re available and keep your donor profile up to date." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: DonorPage,
});

function DonorPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [formError, setFormError] = useState("");
  const donor = useQuery({
    queryKey: ["my-donor-profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("donors").select("*").eq("user_id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (!user) throw new Error("Sign in to save your profile.");
      const bloodGroup = bloodGroupSchema.safeParse(form.get("bloodGroup"));
      const availability = availabilitySchema.safeParse(form.get("availabilityStatus"));
      const dateOfBirth = String(form.get("dateOfBirth") ?? "");
      const city = String(form.get("city") ?? "").trim();
      const state = String(form.get("state") ?? "").trim();
      const area = String(form.get("area") ?? "").trim();
      const lastDonation = String(form.get("lastDonationDate") ?? "").trim();
      if (!bloodGroup.success || !availability.success) throw new Error("Choose your blood group and availability.");
      if (!dateOfBirth || new Date(dateOfBirth).getTime() >= Date.now()) throw new Error("Enter a valid date of birth in the past.");
      if (!city || !state) throw new Error("City and state are required.");
      if (lastDonation && new Date(lastDonation).getTime() > Date.now()) throw new Error("Last donation date can’t be in the future.");
      const values = { blood_group: bloodGroup.data, date_of_birth: dateOfBirth, city, state, area: area || null, availability_status: availability.data, last_donation_date: lastDonation || null };
      if (donor.data) {
        const { error } = await supabase.from("donors").update(values).eq("id", donor.data.id).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("donors").insert({ ...values, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["my-donor-profile", user?.id] });
      await client.invalidateQueries({ queryKey: ["home-donor-profile", user?.id] });
      setFormError("");
      toast.success("Your donor profile is saved.");
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : "We couldn't save your donor profile."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(new FormData(event.currentTarget));
  }

  return <PageFrame title="Donor profile" eyebrow="Offer a helping hand">
    <div className="page-intro"><p>Your donor profile shares only your blood group, availability, and broad city and state when it’s used for verified matching. Your name, email, phone, birth date, and area stay private.</p><span className={`badge ${donor.data?.verification_status === "VERIFIED" ? "badge-verified" : "badge-unverified"}`}>{donor.data?.verification_status === "VERIFIED" ? <BadgeCheck size={13} /> : <ShieldCheck size={13} />}{donor.data?.verification_status === "VERIFIED" ? "Verified donor" : "Verification required for matching"}</span></div>
    {donor.isPending ? <div className="panel loading-inline"><LoaderCircle className="spin" size={17} />Loading your profile…</div> : null}
    {donor.error ? <p className="inline-error">We couldn’t load your donor profile. Please refresh and try again.</p> : null}
    {!donor.isPending && !donor.error ? <section className="panel">
      <div className="panel-heading"><div><h2>{donor.data ? "Your donor details" : "Set up a donor profile"}</h2><p>You can change your availability any time.</p></div><span className="form-heading-icon form-icon-green"><HeartPulse size={18} /></span></div>
      {formError ? <p className="inline-error" role="alert"><CircleAlert size={14} />{formError}</p> : null}
      <form key={donor.data?.id ?? "new-donor"} onSubmit={submit}>
        <div className="form-grid">
          <fieldset className="form-field field-full fieldset-reset"><legend>Your blood group</legend><BloodGroupPicker name="bloodGroup" defaultValue={donor.data?.blood_group} /></fieldset>
          <label className="form-field">Date of birth <small>Private — used only for your own profile</small><input type="date" name="dateOfBirth" defaultValue={donor.data?.date_of_birth ?? ""} required /></label>
          <div className="form-field"><span>Your availability</span><AvailabilityPicker defaultValue={donor.data?.availability_status ?? "AVAILABLE"} /></div>
          <label className="form-field">City<input name="city" defaultValue={donor.data?.city ?? ""} placeholder="e.g. Kolkata" required maxLength={100} /></label>
          <label className="form-field">State or region<input name="state" defaultValue={donor.data?.state ?? ""} placeholder="e.g. West Bengal" required maxLength={100} /></label>
          <label className="form-field">Area <small>Private — not shown in discovery</small><input name="area" defaultValue={donor.data?.area ?? ""} placeholder="Optional broad area" maxLength={150} /></label>
          <label className="form-field">Last donation date <small>Optional</small><input type="date" name="lastDonationDate" defaultValue={donor.data?.last_donation_date ?? ""} /></label>
        </div>
        {donor.data?.verification_status === "VERIFIED" ? <p className="notice notice-warning verification-note"><CircleAlert size={16} />Changing your blood group resets verification to unverified. Only verified donors are included in matching and discovery.</p> : null}
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={save.isPending}>{save.isPending ? <LoaderCircle className="spin" size={16} /> : <Save size={15} />}{donor.data ? "Save profile" : "Create donor profile"}</button><span className="subtle-copy"><MapPin size={13} /> Only city and state can be shown to other members.</span></div>
      </form>
    </section> : null}
    <section className="donor-safety-card"><span className="donor-safety-icon"><Droplet size={18} /></span><div><strong>One important boundary</strong><p>LifeLink suggests logistical candidates using exact blood-group matches. A qualified healthcare professional must confirm eligibility and clinical suitability.</p></div></section>
  </PageFrame>;
}