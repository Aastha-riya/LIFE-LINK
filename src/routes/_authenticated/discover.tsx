import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Droplet, LoaderCircle, MapPin, Search, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { PageFrame } from "@/components/lifelink-app";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from "@/lib/lifelink-validation";
import { discoverySchema } from "@/lib/lifelink-types";

const discoverySearchSchema = z.object({
  city: z.string().optional(),
  state: z.string().optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  sourceType: z.enum(["ALL", "DONOR", "BLOOD_BANK"]).optional(),
  page: z.coerce.number().int().default(0).catch(0),
});

export const Route = createFileRoute("/_authenticated/discover")({
  validateSearch: discoverySearchSchema,
  head: () => ({ meta: [
    { title: "Discover verified resources | LifeLink" },
    { name: "description", content: "Look for verified, available blood donors and active blood banks using broad location filters." },
    { property: "og:title", content: "Discover verified resources | LifeLink" },
    { property: "og:description", content: "Explore verified resources with privacy-safe blood-group and location details." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const { user } = useAuth();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [formKey, setFormKey] = useState(0);
  const resources = useQuery({
    queryKey: ["discovery", user?.id, search.city, search.state, search.bloodGroup, search.sourceType, search.page],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("discover_resources", {
        p_source_type: search.sourceType ?? "ALL",
        p_page: search.page,
        p_size: 20,
        ...(search.bloodGroup ? { p_blood_group: search.bloodGroup } : {}),
        ...(search.city ? { p_city: search.city } : {}),
        ...(search.state ? { p_state: search.state } : {}),
      });
      if (error) throw error;
      return discoverySchema.parse(data);
    },
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const group = String(form.get("bloodGroup") ?? "");
    const source = String(form.get("sourceType") ?? "ALL");
    await navigate({ to: ".", search: (previous) => ({
      ...previous,
      city: String(form.get("city") ?? "").trim() || undefined,
      state: String(form.get("state") ?? "").trim() || undefined,
      bloodGroup: BLOOD_GROUPS.includes(group as (typeof BLOOD_GROUPS)[number]) ? group as (typeof BLOOD_GROUPS)[number] : undefined,
      sourceType: source === "DONOR" || source === "BLOOD_BANK" ? source : undefined,
      page: 0,
    }) });
    setFormKey((value) => value + 1);
  }

  return <PageFrame title="Discover resources" eyebrow="A broad view of verified availability">
    <div className="page-intro"><p>Explore verified donor and blood-bank availability by blood group and broad location. Donor names, contact details, birth dates, and exact addresses are never shown.</p><span className="badge badge-verified"><ShieldCheck size={13} />Verified resources only</span></div>
    <section className="panel">
      <div className="panel-heading"><div><h2>Find availability</h2><p>Results are limited to verified donors or active, verified blood banks.</p></div><span className="form-heading-icon"><Search size={18} /></span></div>
      <form className="discovery-form" key={formKey} onSubmit={(event) => void submit(event)}>
        <div className="filter-row">
          <label className="form-field">City<input name="city" defaultValue={search.city ?? ""} placeholder="Any city" maxLength={100} /></label>
          <label className="form-field">State or region<input name="state" defaultValue={search.state ?? ""} placeholder="Any state" maxLength={100} /></label>
          <fieldset className="form-field fieldset-reset filter-group-select"><legend>Blood group</legend><div className="choice-pills blood-filter-pills"><label className="choice-pill"><input type="radio" name="bloodGroup" value="" defaultChecked={!search.bloodGroup} /><span>All groups</span></label>{BLOOD_GROUPS.map((group) => <label className="choice-pill" key={group}><input type="radio" name="bloodGroup" value={group} defaultChecked={search.bloodGroup === group} /><span>{BLOOD_GROUP_LABELS[group]}</span></label>)}</div></fieldset>
        </div>
        <fieldset className="form-field fieldset-reset"><legend>Show</legend><div className="choice-pills source-pills">{(["ALL", "DONOR", "BLOOD_BANK"] as const).map((source) => <label className="choice-pill" key={source}><input type="radio" name="sourceType" value={source} defaultChecked={(search.sourceType ?? "ALL") === source} /><span>{source === "ALL" ? "Donors + banks" : source === "DONOR" ? "Donors" : "Blood banks"}</span></label>)}</div></fieldset>
        <div className="form-actions"><button className="button button-primary" type="submit"><Search size={15} />Search availability</button><button className="button button-outline" type="button" onClick={() => void navigate({ to: ".", search: { page: 0 } })}>Clear filters</button></div>
      </form>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><h2>Verified availability</h2><p>{resources.data ? `${resources.data.donorTotal} donors · ${resources.data.bloodBankTotal} blood banks match these filters.` : "Privacy-safe results appear here."}</p></div><span className="count-pill">Page {search.page + 1}</span></div>
      {resources.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Searching verified resources…</div> : resources.error ? <p className="inline-error">We couldn’t load discovery results. Please refresh and try again.</p> : resources.data ? <>
        {resources.data.donors.length || resources.data.bloodBanks.length ? <div className="resource-results">
          {resources.data.donors.map((donor) => <article className="resource-card" key={`donor-${donor.donorId}`}><span className="resource-icon resource-icon-donor"><Droplet size={18} /></span><div className="resource-card-main"><div className="match-card-title"><span>Verified donor</span><span className="badge badge-verified">{BLOOD_GROUP_LABELS[donor.bloodGroup]}</span><span className="badge badge-available">Available</span></div><p><MapPin size={13} />{donor.city}, {donor.state}</p></div><span className="resource-location">{formatLocation(donor.locationRelevance)}</span></article>)}
          {resources.data.bloodBanks.map((bank) => <article className="resource-card" key={`bank-${bank.bloodBankId}`}><span className="resource-icon resource-icon-bank"><ShieldCheck size={18} /></span><div className="resource-card-main"><div className="match-card-title"><span>{bank.organizationName}</span><span className="badge badge-verified">Verified bank</span></div><p><MapPin size={13} />{bank.city}, {bank.state} · {bank.postalCode}{bank.bloodGroup ? ` · ${BLOOD_GROUP_LABELS[bank.bloodGroup as (typeof BLOOD_GROUPS)[number]] ?? bank.bloodGroup}` : ""}{bank.availableUnits !== null ? ` · ${bank.availableUnits} units` : ""}</p></div><span className="resource-location">{formatLocation(bank.locationRelevance)}</span></article>)}
        </div> : <div className="empty-state"><span className="empty-icon"><Search size={20} /></span><h3>No verified resources found</h3><p>Try a different city, state, or blood group. Unverified profiles aren’t included.</p></div>}
        <div className="pagination-row"><button className="button button-outline button-small" type="button" disabled={search.page === 0 || resources.isFetching} onClick={() => void navigate({ to: ".", search: (previous) => ({ ...previous, page: Math.max(0, search.page - 1) }) })}><ArrowLeft size={14} />Previous</button><span>Page {search.page + 1} of {Math.max(1, Math.ceil(Math.max(resources.data.donorTotal, resources.data.bloodBankTotal) / resources.data.size))}</span><button className="button button-outline button-small" type="button" disabled={resources.isFetching || search.page + 1 >= Math.ceil(Math.max(resources.data.donorTotal, resources.data.bloodBankTotal) / resources.data.size)} onClick={() => void navigate({ to: ".", search: (previous) => ({ ...previous, page: search.page + 1 }) })}>Next<ArrowRight size={14} /></button></div>
      </> : null}
    </section>
  </PageFrame>;
}

function formatLocation(value: string) { return value.replaceAll("_", " ").toLowerCase().replace(/^./, (letter) => letter.toUpperCase()); }