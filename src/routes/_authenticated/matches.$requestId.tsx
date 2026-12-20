import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, CircleAlert, Droplet, LoaderCircle, MapPin, PackageCheck, Search, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { PageFrame } from "@/components/lifelink-app";
import { supabase } from "@/integrations/supabase/client";
import { BLOOD_GROUP_LABELS, BLOOD_GROUPS } from "@/lib/lifelink-validation";
import { requestMatchesSchema, type MatchCandidate } from "@/lib/lifelink-types";

export const Route = createFileRoute("/_authenticated/matches/$requestId")({
  head: () => ({ meta: [
    { title: "Request matches | LifeLink" },
    { name: "description", content: "Review privacy-safe, exact blood-group matches for your LifeLink request." },
    { property: "og:title", content: "Request matches | LifeLink" },
    { property: "og:description", content: "See verified donor and blood-bank candidates for your blood request." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RequestMatchesPage,
});

function RequestMatchesPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const { requestId } = Route.useParams();
  const id = Number(requestId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const matches = useQuery({
    queryKey: ["blood-matches", user?.id, id],
    enabled: Boolean(user) && validId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_blood_matches", { p_request_id: id });
      if (error) throw error;
      return requestMatchesSchema.parse(data);
    },
  });
  const request = useQuery({
    queryKey: ["blood-request", user?.id, id],
    enabled: Boolean(user) && validId,
    queryFn: async () => {
      const { data, error } = await supabase.from("blood_requests").select("*").eq("id", id).eq("user_id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const createMatch = useMutation({
    mutationFn: async (candidate: MatchCandidate) => {
      const { error } = await supabase.rpc("create_blood_match", { p_request_id: id, p_source_type: candidate.sourceType, p_source_id: candidate.sourceId });
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["blood-matches", user?.id, id] }),
        client.invalidateQueries({ queryKey: ["my-blood-requests", user?.id] }),
        client.invalidateQueries({ queryKey: ["blood-request", user?.id, id] }),
        client.invalidateQueries({ queryKey: ["my-blood-matches", user?.id] }),
      ]);
    },
    onError: (error) => { /* handled inline below */ setCreateError(error instanceof Error ? error.message : "That candidate is no longer available."); },
  });
  const [createError, setCreateError] = useState("");

  if (!validId) return <PageFrame title="Request matches" eyebrow="Your blood request"><div className="panel"><p className="inline-error">This request link isn’t valid.</p><Link to="/requests" className="button button-outline button-small"><ArrowLeft size={14} />Back to requests</Link></div></PageFrame>;

  return <PageFrame title="Request matches" eyebrow="Verified, exact-group candidates">
    <div className="page-intro"><p>Potential matches use exact blood-group and current verification/availability rules. Request details are only shared with matched participants when you send a coordination request.</p><Link to="/requests" className="text-link"><ArrowLeft size={14} />Back to requests</Link></div>
    {request.isPending || matches.isPending ? <div className="panel loading-inline"><LoaderCircle className="spin" size={17} />Finding verified candidates…</div> : request.error || matches.error ? <div className="panel"><p className="inline-error">This request could not be found, isn’t available for matching, or you no longer have access to it.</p><Link to="/requests" className="button button-outline button-small"><ArrowLeft size={14} />Back to requests</Link></div> : request.data && matches.data ? <>
      <section className="request-summary"><span className="summary-blood"><Droplet size={21} />{BLOOD_GROUP_LABELS[request.data.blood_group as (typeof BLOOD_GROUPS)[number]] ?? request.data.blood_group}</span><div className="summary-details"><strong>{request.data.units_required} {request.data.units_required === 1 ? "unit" : "units"} · {request.data.urgency.toLowerCase()} need</strong><span><MapPin size={13} />{request.data.city}, {request.data.state}</span></div><span className={`badge ${request.data.status === "OPEN" ? "badge-open" : "badge-progress"}`}>{request.data.status.replaceAll("_", " ")}</span></section>
      {createError ? <p className="inline-error" role="alert"><CircleAlert size={14} />{createError}</p> : null}
      <div className="section-heading match-heading"><div><p className="eyebrow">Only exact blood-group matches</p><h2>Blood banks <span className="count-pill">{matches.data.totalBloodBankMatches}</span></h2></div></div>
      {matches.data.bloodBankMatches.length ? matches.data.bloodBankMatches.map((candidate) => <CandidateCard candidate={candidate} key={`bank-${candidate.sourceId}`} pending={createMatch.isPending} onChoose={() => { setCreateError(""); createMatch.mutate(candidate); }} />) : <div className="empty-state compact-empty"><span className="empty-icon"><PackageCheck size={19} /></span><h3>No verified blood-bank matches yet</h3><p>Only active, verified banks with available units appear here.</p></div>}
      <div className="section-heading match-heading"><div><p className="eyebrow">Approximate location only</p><h2>Donors <span className="count-pill">{matches.data.totalDonorMatches}</span></h2></div></div>
      {matches.data.donorMatches.length ? matches.data.donorMatches.map((candidate) => <CandidateCard candidate={candidate} key={`donor-${candidate.sourceId}`} pending={createMatch.isPending} onChoose={() => { setCreateError(""); createMatch.mutate(candidate); }} />) : <div className="empty-state compact-empty"><span className="empty-icon"><HeartIcon /></span><h3>No verified donor matches yet</h3><p>Only verified, available donors with the exact blood group appear here.</p></div>}
      <p className="notice notice-warning verification-note"><ShieldCheck size={16} />This is logistical candidate matching, not medical eligibility advice. A healthcare professional must confirm clinical suitability.</p>
    </> : null}
  </PageFrame>;
}

function CandidateCard({ candidate, pending, onChoose }: { candidate: MatchCandidate; pending: boolean; onChoose: () => void }) {
  return <article className="candidate-card"><span className={`resource-icon ${candidate.sourceType === "DONOR" ? "resource-icon-donor" : "resource-icon-bank"}`}>{candidate.sourceType === "DONOR" ? <Droplet size={18} /> : <PackageCheck size={18} />}</span><div className="candidate-info"><div className="match-card-title"><span>{candidate.sourceType === "DONOR" ? "Verified donor" : candidate.organizationName}</span><span className="badge badge-verified"><BadgeCheck size={12} />{BLOOD_GROUP_LABELS[candidate.bloodGroup]}</span>{candidate.fulfillmentPotential !== "NOT_APPLICABLE" ? <span className="badge badge-available">{candidate.fulfillmentPotential.toLowerCase()} · {candidate.availableUnits} units</span> : <span className="badge badge-available">Available</span>}</div><p><MapPin size={13} />{candidate.city}, {candidate.state} · {candidate.locationRelevance.replaceAll("_", " ").toLowerCase()}</p><div className="match-reasons">{candidate.matchReasons.map((reason) => <span className="match-reason" key={reason}>{reason}</span>)}</div></div><button className="button button-primary button-small" type="button" disabled={pending} onClick={onChoose}>{pending ? <LoaderCircle className="spin" size={14} /> : null}Request to coordinate</button></article>;
}

function HeartIcon() { return <Droplet size={19} />; }