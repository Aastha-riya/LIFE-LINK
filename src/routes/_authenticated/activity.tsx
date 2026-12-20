import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Bell, BellDot, Check, CircleAlert, Droplet, LoaderCircle, MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageFrame } from "@/components/lifelink-app";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { BLOOD_GROUP_LABELS, BLOOD_GROUPS } from "@/lib/lifelink-validation";
import { inboxMatchesSchema } from "@/lib/lifelink-types";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/activity")({
  head: () => ({ meta: [
    { title: "Activity and matches | LifeLink" },
    { name: "description", content: "Follow LifeLink coordination requests and private account notifications." },
    { property: "og:title", content: "Activity and matches | LifeLink" },
    { property: "og:description", content: "Review match requests, manage coordination, and catch up on updates." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ActivityPage,
});

type NotificationRow = Tables<"notifications">;

function ActivityPage() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const matches = useQuery({
    queryKey: ["my-blood-matches", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_blood_matches");
      if (error) throw error;
      return inboxMatchesSchema.parse(data);
    },
  });
  const notifications = useQuery({
    queryKey: ["my-notifications", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").eq("user_id", user?.id ?? "").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const transition = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: "ACCEPT" | "DECLINE" | "CANCEL" | "COMPLETE" }) => {
      const { error } = await supabase.rpc("transition_blood_match", { p_match_id: id, p_action: action });
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["my-blood-matches", user?.id] }),
        cache.invalidateQueries({ queryKey: ["my-notifications", user?.id] }),
        cache.invalidateQueries({ queryKey: ["my-blood-requests", user?.id] }),
      ]);
      toast.success("Coordination status updated.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "That coordination status has changed."),
  });
  const markRead = useMutation({
    mutationFn: async (notification: NotificationRow) => {
      if (!user) throw new Error("Sign in to update notifications.");
      const { error } = await supabase.from("notifications").update({ read_at: notification.read_at ?? new Date().toISOString() }).eq("id", notification.id).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["my-notifications", user?.id] }); },
    onError: () => toast.error("We couldn’t update that notification."),
  });
  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
      if (error) throw error;
    },
    onSuccess: async () => { await cache.invalidateQueries({ queryKey: ["my-notifications", user?.id] }); toast.success("Notifications marked as read."); },
    onError: () => toast.error("We couldn’t update your notifications."),
  });

  const unreadCount = notifications.data?.filter((item) => item.read_at === null).length ?? 0;
  const headerAction = unreadCount ? <button className="button button-outline button-small" type="button" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate()}><Check size={14} />Mark all read</button> : null;

  return <PageFrame title="Activity" eyebrow="Keep track of coordination" headerAction={headerAction}>
    <div className="page-intro"><p>Match and notification details are shown only to the requester and the donor or bank involved. Donor contact details are not shared.</p><span className="badge badge-progress"><BellDot size={13} />{unreadCount} unread</span></div>
    <section className="panel">
      <div className="panel-heading"><div><h2>Coordination requests</h2><p>Accept or decline requests sent to your donor or bank profile.</p></div><span className="form-heading-icon"><Activity size={18} /></span></div>
      {matches.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Loading coordination…</div> : matches.error ? <p className="inline-error">We couldn’t load coordination activity. Refresh and try again.</p> : matches.data?.length ? <div className="match-inbox">{matches.data.map((match) => <article className="inbox-card" key={match.matchId}>
        <span className={`resource-icon ${match.sourceType === "DONOR" ? "resource-icon-donor" : "resource-icon-bank"}`}>{match.sourceType === "DONOR" ? <Droplet size={18} /> : <PackageCheck size={18} />}</span>
        <div className="inbox-card-main"><div className="match-card-title"><span>{match.requesterSide ? (match.sourceType === "DONOR" ? "Donor match" : match.sourceName ?? "Blood-bank match") : "Incoming coordination request"}</span><span className="badge badge-verified">{BLOOD_GROUP_LABELS[match.bloodGroup as (typeof BLOOD_GROUPS)[number]] ?? match.bloodGroup}</span><StatusBadge status={match.status} /></div><p>{match.unitsRequired} {match.unitsRequired === 1 ? "unit" : "units"} · {match.urgency.toLowerCase()} · <MapPin size={12} />{match.city ?? "Location not available"}{match.state ? `, ${match.state}` : ""}</p><small>Updated {new Date(match.updatedAt).toLocaleString()}</small></div>
        <div className="inbox-actions">{match.requesterSide ? <Link to="/matches/$requestId" params={{ requestId: String(match.requestId) }} className="button button-outline button-small">View request</Link> : null}{!match.requesterSide && match.status === "REQUESTED" ? <><button className="button button-primary button-small" type="button" disabled={transition.isPending} onClick={() => transition.mutate({ id: match.matchId, action: "ACCEPT" })}><Check size={13} />Accept</button><button className="button button-outline button-small" type="button" disabled={transition.isPending} onClick={() => transition.mutate({ id: match.matchId, action: "DECLINE" })}>Decline</button></> : null}{match.requesterSide && match.status === "REQUESTED" ? <button className="button button-outline button-small" type="button" disabled={transition.isPending} onClick={() => transition.mutate({ id: match.matchId, action: "CANCEL" })}>Cancel request</button> : null}{match.requesterSide && match.status === "ACCEPTED" ? <button className="button button-primary button-small" type="button" disabled={transition.isPending} onClick={() => transition.mutate({ id: match.matchId, action: "COMPLETE" })}><Check size={13} />Mark complete</button> : null}</div>
      </article>)}</div> : <div className="empty-state"><span className="empty-icon"><Activity size={20} /></span><h3>No coordination requests</h3><p>When you request a verified donor or bank to coordinate, the status will appear here. Your profile must be verified before it can receive matches.</p></div>}
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h2>Notifications</h2><p>Private updates for your account.</p></div><span className="form-heading-icon form-icon-blue"><Bell size={18} /></span></div>
      {notifications.isPending ? <div className="loading-inline"><LoaderCircle className="spin" size={17} />Loading notifications…</div> : notifications.error ? <p className="inline-error">We couldn’t load notifications.</p> : notifications.data?.length ? <div className="notifications-list">{notifications.data.map((notification) => <article className="notification-row" key={notification.id}><span className={notification.read_at ? "notification-dot read" : "notification-dot"} /><div><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.created_at).toLocaleString()}</small></div>{notification.read_at ? <span className="notification-read">Read</span> : <button className="text-link notification-mark" type="button" disabled={markRead.isPending} onClick={() => markRead.mutate(notification)}><Check size={13} />Mark read</button>}</article>)}</div> : <div className="empty-state"><span className="empty-icon"><Bell size={20} /></span><h3>You’re all caught up</h3><p>Request updates and coordination notifications will appear here.</p></div>}
    </section>
    <p className="notice"><ShieldCheck size={15} />This workspace includes only LifeLink coordination updates. It does not replace contact with your healthcare team.</p>
  </PageFrame>;
}

function StatusBadge({ status }: { status: string }) {
  const className = status === "ACCEPTED" ? "badge-accepted" : status === "REQUESTED" ? "badge-requested" : ["DECLINED", "CANCELLED"].includes(status) ? "badge-cancelled" : "badge-inactive";
  return <span className={`badge ${className}`}>{status.toLowerCase()}</span>;
}