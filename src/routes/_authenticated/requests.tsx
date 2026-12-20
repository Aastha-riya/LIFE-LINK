import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, ChevronRight, CircleAlert, Droplet, LoaderCircle, MapPin, Pencil, Plus, Search, ShieldCheck, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BloodGroupPicker, UrgencyPicker } from "@/components/blood-group-picker";
import { PageFrame } from "@/components/lifelink-app";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { bloodRequestFormSchema, canEditOrCancelRequest, canSearchRequestMatches, isFutureDate } from "@/lib/lifelink-validation";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/requests")({
  head: () => ({ meta: [
    { title: "Blood requests | LifeLink" },
    { name: "description", content: "Create, review, and coordinate your blood requests privately in LifeLink." },
    { property: "og:title", content: "Blood requests | LifeLink" },
    { property: "og:description", content: "Coordinate your blood request and review exact-group, verified resource matches." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RequestsPage,
});

type BloodRequest = Tables<"blood_requests">;

function RequestsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<BloodRequest | null>(null);
  const [errorText, setErrorText] = useState("");
  const requests = useQuery({
    queryKey: ["my-blood-requests", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("blood_requests").select("*").eq("user_id", user?.id ?? "").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveRequest = useMutation({
    mutationFn: async (formData: FormData) => {
      if (!user) throw new Error("Sign in to save a request.");
      const parsed = bloodRequestFormSchema.safeParse({
        bloodGroup: formData.get("bloodGroup"), unitsRequired: formData.get("unitsRequired"), urgency: formData.get("urgency"),
        requiredBy: formData.get("requiredBy"), city: formData.get("city"), state: formData.get("state"),
        area: String(formData.get("area") ?? "").trim() || undefined,
        description: String(formData.get("description") ?? "").trim() || undefined,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the request details.");
      if (!isFutureDate(parsed.data.requiredBy)) throw new Error("Choose a required-by time in the future.");
      const values = {
        blood_group: parsed.data.bloodGroup,
        units_required: parsed.data.unitsRequired,
        urgency: parsed.data.urgency,
        required_by: new Date(parsed.data.requiredBy).toISOString(),
        area: parsed.data.area ?? null,
        city: parsed.data.city,
        state: parsed.data.state,
        description: parsed.data.description ?? null,
        user_id: user.id,
      };
      if (editing) {
        const { error } = await supabase.from("blood_requests").update({ blood_group: values.blood_group, units_required: values.units_required, urgency: values.urgency, required_by: values.required_by, area: values.area, city: values.city, state: values.state, description: values.description }).eq("id", editing.id).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blood_requests").insert(values);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-blood-requests", user?.id] });
      setEditing(null); setErrorText("");
      toast.success(editing ? "Your request was updated." : "Your blood request was created.");
    },
    onError: (error) => setErrorText(error instanceof Error ? error.message : "We couldn't save that request."),
  });

  const cancelRequest = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.rpc("cancel_blood_request", { p_request_id: id });
      if (error) throw error;
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["my-blood-requests", user?.id] }); toast.success("Request cancelled."); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "This request can no longer be cancelled."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveRequest.mutate(new FormData(event.currentTarget));
  }

  return <PageFrame title="Blood requests" eyebrow="Coordinate a blood need">
    <div className="page-intro"><p>Create and follow requests for yourself or someone you’re supporting. Matches use exact blood groups and verified availability only.</p><span className="badge badge-open"><ShieldCheckIcon /> Private to your account</span></div>
    <section className="panel">
      <div className="panel-heading"><div><h2>{editing ? "Update your request" : "Create a blood request"}</h2><p>Share what’s needed and the broad location. Don’t include a patient’s name or other private medical details.</p></div>{editing ? <button className="icon-button" type="button" aria-label="Close edit form" onClick={() => { setEditing(null); setErrorText(""); }}><X size={17} /></button> : <span className="form-heading-icon"><Plus size={18} /></span>}</div>
      {errorText ? <p className="inline-error" role="alert"><CircleAlert size={14} />{errorText}</p> : null}
      <form key={editing?.id ?? "new-request"} onSubmit={submit}>
        <div className="form-grid">
          <fieldset className="form-field field-full fieldset-reset"><legend>Blood group needed</legend><BloodGroupPicker name="bloodGroup" defaultValue={editing?.blood_group} /></fieldset>
          <label className="form-field">Units needed<input name="unitsRequired" type="number" min="1" step="1" defaultValue={editing?.units_required ?? 1} required /></label>
          <div className="form-field"><span>How urgent is it?</span><UrgencyPicker defaultValue={editing?.urgency ?? "NORMAL"} /></div>
          <label className="form-field">Needed by<input name="requiredBy" type="datetime-local" defaultValue={editing ? toLocalDateTime(editing.required_by) : defaultRequiredBy()} required /></label>
          <label className="form-field">City<input name="city" defaultValue={editing?.city ?? ""} placeholder="e.g. Kolkata" required maxLength={100} /></label>
          <label className="form-field">State or region<input name="state" defaultValue={editing?.state ?? ""} placeholder="e.g. West Bengal" required maxLength={100} /></label>
          <label className="form-field">Area <small>Optional, broad area only</small><input name="area" defaultValue={editing?.area ?? ""} placeholder="e.g. Salt Lake" maxLength={150} /></label>
          <label className="form-field field-full">Note for coordination <small>Do not add names, phone numbers, diagnoses, or hospital room details.</small><textarea name="description" defaultValue={editing?.description ?? ""} placeholder="Anything a potential donor or bank needs to know…" maxLength={500} /></label>
        </div>
      <div className="form-actions"><button className="button button-primary" type="submit" disabled={saveRequest.isPending}>{saveRequest.isPending ? <LoaderCircle className="spin" size={16} /> : <Droplet size={15} />}{editing ? "Save changes" : "Create request"}</button>{editing ? <button className="button button-outline" type="button" onClick={() => { setEditing(null); setErrorText(""); }}>Cancel edit</button> : null}</div>
      </form>
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h2>Your requests</h2><p>Only you can see your private request details.</p></div><span className="count-pill">{requests.data?.length ?? 0}</span></div>
      {requests.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Loading your requests…</div> : requests.error ? <p className="inline-error">We couldn’t load your requests. Refresh the page to try again.</p> : requests.data?.length ? <div className="record-list">{requests.data.map((request) => <article className="record-row" key={request.id}>
        <div className="record-main"><div className="record-title-line"><span className="blood-type-large">{formatGroup(request.blood_group)}</span><span className="record-title">{request.units_required} {request.units_required === 1 ? "unit" : "units"} needed</span><StatusBadge status={request.status} /></div><div className="record-meta"><span><MapPin size={13} />{request.city}, {request.state}</span><span><CalendarClock size={13} />By {new Date(request.required_by).toLocaleString()}</span><span className={`urgency-text urgency-text-${request.urgency.toLowerCase()}`}>{request.urgency}</span></div></div>
        <div className="record-actions">{canSearchRequestMatches(request.status) ? <Link className="button button-primary button-small" to="/matches/$requestId" params={{ requestId: String(request.id) }}><Search size={14} />Find matches</Link> : null}{canEditOrCancelRequest(request.status) ? <button className="button button-outline button-small" type="button" onClick={() => setEditing(request)}><Pencil size={14} />Edit</button> : null}{canEditOrCancelRequest(request.status) ? <button className="button button-quiet button-small" type="button" disabled={cancelRequest.isPending} onClick={() => cancelRequest.mutate(request.id)}><X size={14} />Cancel</button> : null}<ChevronRight className="row-chevron" size={15} /></div>
      </article>)}</div> : <div className="empty-state"><span className="empty-icon"><Droplet size={20} /></span><h3>No requests yet</h3><p>Your requests will appear here after you create one. Existing records haven’t been added to this preview.</p></div>}
    </section>
  </PageFrame>;
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status === "OPEN" ? "badge-open" : status === "IN_PROGRESS" ? "badge-progress" : status === "CANCELLED" ? "badge-cancelled" : "badge-inactive"}`}>{status.replaceAll("_", " ")}</span>;
}

function ShieldCheckIcon() { return <ShieldCheck size={14} />; }
function formatGroup(value: string) { return value.replace("_POSITIVE", "+").replace("_NEGATIVE", "−"); }
function defaultRequiredBy() { const date = new Date(Date.now() + 24 * 60 * 60 * 1000); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16); }
function toLocalDateTime(value: string) { const date = new Date(value); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16); }