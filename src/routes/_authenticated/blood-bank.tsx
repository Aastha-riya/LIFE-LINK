import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CircleAlert, LoaderCircle, MapPin, PackageCheck, Plus, Save, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BloodGroupPicker } from "@/components/blood-group-picker";
import { PageFrame } from "@/components/lifelink-app";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/blood-bank")({
  head: () => ({ meta: [
    { title: "Blood bank | LifeLink" },
    { name: "description", content: "Manage a blood bank’s private profile and blood-group inventory in LifeLink." },
    { property: "og:title", content: "Blood bank | LifeLink" },
    { property: "og:description", content: "Keep an organization’s profile and blood-unit availability up to date." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: BloodBankPage,
});

function BloodBankPage() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [profileError, setProfileError] = useState("");
  const [inventoryError, setInventoryError] = useState("");
  const bank = useQuery({
    queryKey: ["my-blood-bank", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("blood_banks").select("*").eq("user_id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const inventory = useQuery({
    queryKey: ["my-blood-inventory", bank.data?.id],
    enabled: Boolean(bank.data?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("blood_inventory").select("*").eq("blood_bank_id", bank.data?.id ?? 0).order("blood_group");
      if (error) throw error;
      return data;
    },
  });
  const saveBank = useMutation({
    mutationFn: async (form: FormData) => {
      if (!user) throw new Error("Sign in to save a blood-bank profile.");
      const name = String(form.get("organizationName") ?? "").trim();
      const registration = String(form.get("registrationNumber") ?? "").trim();
      const city = String(form.get("city") ?? "").trim();
      const state = String(form.get("state") ?? "").trim();
      const postalCode = String(form.get("postalCode") ?? "").trim();
      const area = String(form.get("area") ?? "").trim();
      if (!name || !registration || !city || !state || !postalCode) throw new Error("Fill in the organization, registration number, city, state, and postal code.");
      const values = { organization_name: name, registration_number: registration, area: area || null, city, state, postal_code: postalCode };
      if (bank.data) {
        const { error } = await supabase.from("blood_banks").update({ organization_name: values.organization_name, area: values.area, city: values.city, state: values.state, postal_code: values.postal_code }).eq("id", bank.data.id).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blood_banks").insert({ ...values, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["my-blood-bank", user?.id] });
      await cache.invalidateQueries({ queryKey: ["home-bank-profile", user?.id] });
      setProfileError(""); toast.success("Blood-bank profile saved.");
    },
    onError: (error) => setProfileError(error instanceof Error ? error.message : "We couldn't save that profile."),
  });
  const saveInventory = useMutation({
    mutationFn: async (form: FormData) => {
      if (!bank.data) throw new Error("Create your blood-bank profile first.");
      const group = String(form.get("bloodGroup") ?? "");
      const units = Number(form.get("availableUnits"));
      if (!group || !Number.isInteger(units) || units < 0) throw new Error("Choose a blood group and enter zero or more units.");
      const existing = inventory.data?.find((item) => item.blood_group === group);
      if (existing) {
        const { error } = await supabase.from("blood_inventory").update({ available_units: units }).eq("id", existing.id).eq("blood_bank_id", bank.data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blood_inventory").insert({ blood_bank_id: bank.data.id, blood_group: group, available_units: units });
        if (error) throw error;
      }
    },
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["my-blood-inventory", bank.data?.id] }); setInventoryError(""); toast.success("Inventory updated."); },
    onError: (error) => setInventoryError(error instanceof Error ? error.message : "We couldn't update inventory."),
  });
  const removeInventory = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("blood_inventory").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["my-blood-inventory", bank.data?.id] }); toast.success("Inventory entry removed."); },
    onError: () => toast.error("We couldn't remove that inventory entry."),
  });

  function submitProfile(event: FormEvent<HTMLFormElement>) { event.preventDefault(); saveBank.mutate(new FormData(event.currentTarget)); }
  function submitInventory(event: FormEvent<HTMLFormElement>) { event.preventDefault(); saveInventory.mutate(new FormData(event.currentTarget)); }

  return <PageFrame title="Blood bank" eyebrow="Maintain trusted availability">
    <div className="page-intro"><p>Register your organization and keep available units current. Bank details stay private until verification is complete; only active, verified banks can appear in discovery.</p>{bank.data ? <span className={`badge ${bank.data.verification_status === "VERIFIED" ? "badge-verified" : "badge-unverified"}`}>{bank.data.verification_status === "VERIFIED" ? <BadgeCheck size={13} /> : null}{bank.data.verification_status === "VERIFIED" ? "Verified bank" : "Verification required"}</span> : null}</div>
    {bank.isPending ? <div className="panel loading-inline"><LoaderCircle className="spin" size={17} />Loading your bank profile…</div> : null}
    {bank.error ? <p className="inline-error">We couldn’t load your blood-bank profile. Please refresh and try again.</p> : null}
    {!bank.isPending && !bank.error ? <section className="panel">
      <div className="panel-heading"><div><h2>{bank.data ? "Organization details" : "Register a blood bank"}</h2><p>Verification and account status are managed separately.</p></div><span className="form-heading-icon form-icon-blue"><PackageCheck size={18} /></span></div>
      {profileError ? <p className="inline-error" role="alert"><CircleAlert size={14} />{profileError}</p> : null}
      <form key={bank.data?.id ?? "new-bank"} onSubmit={submitProfile}>
        <div className="form-grid">
          <label className="form-field">Organization name<input name="organizationName" defaultValue={bank.data?.organization_name ?? ""} required maxLength={200} /></label>
          <label className="form-field">Registration number<input name="registrationNumber" defaultValue={bank.data?.registration_number ?? ""} required maxLength={100} readOnly={Boolean(bank.data)} /></label>
          <label className="form-field">City<input name="city" defaultValue={bank.data?.city ?? ""} required maxLength={100} /></label>
          <label className="form-field">State or region<input name="state" defaultValue={bank.data?.state ?? ""} required maxLength={100} /></label>
          <label className="form-field">Postal code<input name="postalCode" defaultValue={bank.data?.postal_code ?? ""} required maxLength={10} /></label>
          <label className="form-field">Area <small>Optional broad area</small><input name="area" defaultValue={bank.data?.area ?? ""} maxLength={200} /></label>
        </div>
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={saveBank.isPending}>{saveBank.isPending ? <LoaderCircle className="spin" size={16} /> : <Save size={15} />}{bank.data ? "Save organization" : "Register organization"}</button><span className="subtle-copy"><MapPin size={13} />Exact addresses and coordinates aren’t collected.</span></div>
      </form>
    </section> : null}

    {bank.data ? <section className="panel">
      <div className="panel-heading"><div><h2>Blood inventory</h2><p>Enter the units available for each group. Zero units won’t show as a match.</p></div><span className="form-heading-icon"><Plus size={18} /></span></div>
      {inventoryError ? <p className="inline-error" role="alert"><CircleAlert size={14} />{inventoryError}</p> : null}
      <form onSubmit={submitInventory} className="inventory-form">
        <fieldset className="form-field fieldset-reset"><legend>Blood group</legend><BloodGroupPicker name="bloodGroup" /></fieldset>
        <label className="form-field inventory-units">Available units<input type="number" name="availableUnits" min="0" step="1" defaultValue="0" required /></label>
        <button className="button button-primary" type="submit" disabled={saveInventory.isPending}>{saveInventory.isPending ? <LoaderCircle className="spin" size={16} /> : <Plus size={15} />}Save units</button>
      </form>
      {inventory.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Loading inventory…</div> : inventory.error ? <p className="inline-error">We couldn’t load this inventory.</p> : inventory.data?.length ? <div className="inventory-list">{inventory.data.map((item) => <div className="inventory-row" key={item.id}><span className="blood-type-large">{formatGroup(item.blood_group)}</span><strong>{item.available_units} {item.available_units === 1 ? "unit" : "units"}</strong><span className="subtle-copy">{item.available_units > 0 ? "Available in your inventory" : "No units currently available"}</span><button className="icon-button danger-icon" type="button" aria-label={`Remove ${formatGroup(item.blood_group)} inventory`} disabled={removeInventory.isPending} onClick={() => removeInventory.mutate(item.id)}><Trash2 size={15} /></button></div>)}</div> : <div className="empty-state inventory-empty"><span className="empty-icon"><PackageCheck size={20} /></span><h3>No inventory entries</h3><p>Choose a blood group and add the units currently available.</p></div>}
      {bank.data.verification_status !== "VERIFIED" ? <p className="notice notice-warning verification-note"><CircleAlert size={16} />Inventory and organization details are private until an authorized verification is complete. This app does not let a bank approve itself.</p> : null}
    </section> : null}
  </PageFrame>;
}

function formatGroup(value: string) { return value.replace("_POSITIVE", "+").replace("_NEGATIVE", "−"); }