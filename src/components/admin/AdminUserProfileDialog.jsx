import React, { useEffect, useState } from "react";
import { getAdminUserProfile, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Users,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  Laptop,
  Smartphone,
  Tablet,
  BadgeCheck,
  CircleAlert,
  Compass,
  Building2,
  Loader2,
  Image as ImageIcon,
  MessageSquare,
  Ticket,
  Flag,
  FileText,
  LogIn,
} from "lucide-react";
import { LOGIN_METHOD_LABELS, describeLoginClient } from "@/components/admin/loginLabels";

const SIGNUP_LABELS = { phone: "Mobile number", email: "Email", google: "Google", guest: "Guest booking" };

const fmtDate = (v) => (v ? new Date(v).toLocaleDateString() : "—");
const fmtDateTime = (v) => (v ? new Date(v).toLocaleString() : "—");

function DeviceIcon({ type }) {
  const d = (type || "desktop").toLowerCase();
  if (d === "mobile") return <Smartphone className="w-3.5 h-3.5 text-blue-500" />;
  if (d === "tablet") return <Tablet className="w-3.5 h-3.5 text-purple-500" />;
  return <Laptop className="w-3.5 h-3.5 text-slate-500" />;
}

function Verified({ ok, label }) {
  return ok ? (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
      <BadgeCheck className="w-3.5 h-3.5" /> {label || "Verified"}
    </span>
  ) : (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
      <CircleAlert className="w-3.5 h-3.5" /> Not verified
    </span>
  );
}

function Section({ icon: Icon, title, children, tone = "text-primary" }) {
  return (
    <section className="space-y-2">
      <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tone}`}>
        <Icon className="w-4 h-4" /> {title}
      </h3>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-xs text-foreground font-semibold break-words">{children}</div>
    </div>
  );
}

function statusLabel(accStatus, isBlocked) {
  if (accStatus === "DELETED") return <span className="font-bold text-slate-400">⚫ DELETED</span>;
  if (accStatus === "PENDING_DELETION") return <span className="font-bold text-amber-500">🟠 PENDING DELETION</span>;
  if (isBlocked) return <span className="font-bold text-destructive">🔴 BLOCKED</span>;
  return <span className="font-bold text-emerald-600">🟢 ACTIVE</span>;
}

export default function AdminUserProfileDialog({ user: rowUser, isBlocked, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!rowUser?.user_id) return undefined;
    let cancelled = false;
    setDetail(null);
    setError("");
    setLoading(true);
    getAdminUserProfile(rowUser.user_id)
      .then((res) => !cancelled && setDetail(res))
      .catch((err) => !cancelled && setError(formatApiError(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [rowUser?.user_id]);

  if (!rowUser) return null;

  const u = { ...rowUser, ...(detail?.user || {}) };
  const accStatus = (u.account_status || "ACTIVE").toUpperCase();
  const phone = u.phone || rowUser.phoneDisplay || null;
  const attr = u.user_attribution;
  const sessions = u.analytics_sessions || [];
  const stats = detail?.stats;
  const trips = detail?.recent_trips || [];
  const loginEvents = detail?.login_events || [];
  const loginSummary = detail?.login_summary || [];
  const devices = detail?.devices || [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-2xl p-0 max-w-2xl w-[calc(100vw-1.5rem)] font-sans max-h-[90vh] overflow-y-auto gap-0">
        <DialogHeader className="p-5 pb-3 border-b border-border/60 text-left">
          <DialogTitle className="text-base font-bold font-display flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" /> User Profile & Acquisition Details
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-5 text-xs">
          {/* Identity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Avatar className="w-16 h-16 rounded-full border border-border shrink-0">
              <AvatarImage src={u.picture} />
              <AvatarFallback className="text-base font-bold bg-primary/10 text-primary">{u.name?.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="font-bold text-base text-foreground">{u.name}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge className="text-[9px] font-extrabold uppercase bg-primary/15 text-primary">Role: {u.role || "user"}</Badge>
                <Badge variant="outline" className="text-[9px] font-extrabold uppercase font-mono">ID: {u.user_id}</Badge>
                <span className="text-[11px]">{statusLabel(accStatus, isBlocked)}</span>
              </div>
              <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-3">
                <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> Joined {fmtDate(u.created_at)}</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Last login {u.last_login_at ? fmtDateTime(u.last_login_at) : "—"}</span>
              </div>
            </div>
          </div>

          {(accStatus === "PENDING_DELETION" || accStatus === "DELETED") && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
              <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Account Lifecycle Status: {accStatus}
              </div>
              {u.deletion_reason && (
                <div className="text-muted-foreground">
                  <span className="font-semibold text-foreground">Reason:</span> "{u.deletion_reason}"
                </div>
              )}
              {u.deletion_requested_at && <div className="text-muted-foreground font-mono text-[10px]">Requested: {fmtDateTime(u.deletion_requested_at)}</div>}
              {u.deletion_scheduled_at && <div className="text-muted-foreground font-mono text-[10px]">Scheduled: {fmtDate(u.deletion_scheduled_at)}</div>}
            </div>
          )}

          {/* Contact */}
          <Section icon={Phone} title="Contact & sign-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-muted/30 border border-border/40">
              <Field label="Email">
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <Mail className="w-3 h-3 text-primary" />
                  <span className="font-mono">{u.email || "—"}</span>
                  {u.email && <Verified ok={u.email_verified} />}
                </span>
              </Field>
              <Field label="Mobile">
                {phone ? (
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <a href={`tel:${phone}`} className="font-mono hover:text-primary">{phone}</a>
                    <Verified ok={Boolean(u.phone_verified_at)} />
                  </span>
                ) : (
                  <span className="text-muted-foreground italic font-normal">No mobile</span>
                )}
              </Field>
              <Field label="Signed up with">{SIGNUP_LABELS[u.auth_provider] || u.auth_provider || "Email"}</Field>
              <Field label="Google account">{detail ? (u.google_linked ? "Linked" : "Not linked") : "—"}</Field>
            </div>
          </Section>

          {/* Devices */}
          {detail && (
            <Section icon={Smartphone} title={`Devices (${devices.length})`}>
              {devices.length === 0 ? (
                <div className="p-3 rounded-xl border border-dashed border-border text-muted-foreground">No device details recorded yet.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {devices.map((dv, idx) => (
                    <div key={`${dv.kind}-${dv.model}-${dv.os}-${idx}`} data-testid="user-device" className="p-2.5 rounded-xl bg-muted/30 border border-border/50 space-y-1 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <DeviceIcon type={dv.device_type || (dv.kind === "app" ? "mobile" : "desktop")} />
                        <span className="font-bold text-foreground truncate">
                          {[dv.brand, dv.model].filter(Boolean).join(" ") || (dv.kind === "app" ? "Unknown phone model" : dv.browser || "Browser")}
                        </span>
                        <Badge variant="outline" className="h-4 px-1.5 text-[9px] font-bold rounded-md whitespace-nowrap ml-auto">
                          {dv.kind === "app" ? "App" : "Web"}
                        </Badge>
                      </div>
                      {dv.brand && (
                        <div className="text-[10px] text-muted-foreground">
                          Company: <span className="font-semibold text-foreground" data-testid="device-brand">{dv.brand}</span>
                        </div>
                      )}
                      <div className="text-muted-foreground font-mono text-[10px] truncate">
                        {[dv.os || "Unknown OS", dv.kind === "app" ? (dv.app_version ? `v${dv.app_version}` : null) : dv.model ? dv.browser : null]
                          .filter(Boolean)
                          .join(" • ")}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Last seen {fmtDateTime(dv.last_seen)}</div>
                    </div>
                  ))}
                </div>
              )}
            </Section>
          )}

          {/* Sign-in history */}
          {detail && (
            <Section icon={LogIn} title={`Sign-in history (${loginEvents.length})`}>
              {loginEvents.length === 0 ? (
                <div className="p-3 rounded-xl border border-dashed border-border text-muted-foreground">
                  No sign-ins recorded yet. Tracking covers logins from now on; older logins were not stored.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5" data-testid="login-summary">
                    {loginSummary.map((g) => (
                      <Badge key={`${g.method}-${g.client}`} variant="outline" className="text-[10px] font-bold rounded-lg gap-1">
                        {LOGIN_METHOD_LABELS[g.method] || g.method} · {g.client === "app" ? "App" : "Web"}
                        <span className="text-muted-foreground font-mono">×{g.count}</span>
                      </Badge>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    {loginEvents.map((ev, idx) => (
                      <div
                        key={`${ev.created_at}-${idx}`}
                        data-testid="login-event"
                        className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <DeviceIcon type={ev.client === "app" ? "mobile" : "desktop"} />
                          <span className="font-bold text-foreground">{LOGIN_METHOD_LABELS[ev.method] || ev.method}</span>
                          <Badge variant="outline" className="h-4 px-1.5 text-[9px] font-bold rounded-md whitespace-nowrap">{describeLoginClient(ev)}</Badge>
                          {ev.is_signup && <Badge className="h-4 px-1.5 text-[9px] font-bold rounded-md bg-emerald-500/15 text-emerald-600">Sign-up</Badge>}
                          {ev.google_client && (
                            <span className="text-[10px] text-muted-foreground">
                              Google {ev.google_client === "native_app" ? "app client" : "web client"}
                            </span>
                          )}
                          <span className="text-muted-foreground font-mono text-[10px]">
                            {[ev.device_model, ev.os, ev.browser, ev.app_version && !String(ev.browser || "").includes(ev.app_version) ? `v${ev.app_version}` : null]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">{fmtDateTime(ev.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* Profile */}
          <Section icon={FileText} title="Profile">
            {loading && !detail ? (
              <div className="p-4 rounded-xl border border-border/40 text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading full profile…
              </div>
            ) : error ? (
              <div className="p-3 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive">{error}</div>
            ) : (
              <div className="space-y-3 p-3 rounded-xl bg-muted/30 border border-border/40">
                <Field label="Bio">
                  {u.bio ? <span className="font-normal whitespace-pre-line">{u.bio}</span> : <span className="text-muted-foreground italic font-normal">No bio</span>}
                </Field>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <Field label="Location">
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-primary" /> {u.location || u.city || "—"}</span>
                  </Field>
                  <Field label="Gender"><span className="capitalize">{u.gender || "—"}</span></Field>
                  <Field label="Profile completed">{fmtDate(u.profile_completed_at)}</Field>
                </div>
                <Field label="Travel style">
                  {u.travel_style?.length ? (
                    <span className="flex flex-wrap gap-1 mt-0.5">
                      {u.travel_style.map((s) => (
                        <Badge key={s} variant="outline" className="text-[10px] font-semibold">{s}</Badge>
                      ))}
                    </span>
                  ) : (
                    <span className="text-muted-foreground italic font-normal">Not set</span>
                  )}
                </Field>
              </div>
            )}
          </Section>

          {/* Activity */}
          {stats && (
            <Section icon={Flag} title="Activity">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { label: "Trips led", value: stats.trips_led, icon: Compass },
                  { label: "Trips joined", value: stats.trips_joined, icon: Users },
                  { label: "Bookings", value: stats.bookings, icon: Ticket },
                  { label: "Posts", value: stats.posts, icon: FileText },
                  { label: "Photos", value: stats.photos, icon: ImageIcon },
                  { label: "Messages", value: stats.messages, icon: MessageSquare },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="p-2.5 rounded-xl border border-border bg-card text-center">
                    <Icon className="w-3.5 h-3.5 mx-auto text-muted-foreground" />
                    <div className="text-base font-black text-foreground tabular-nums">{value}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">{label}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Host / agency */}
          {u.host_profile && (
            <Section icon={Building2} title="Host / agency profile">
              <div className="p-3 rounded-xl bg-muted/30 border border-border/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-foreground truncate">{u.host_profile.display_name || "Unnamed agency"}</div>
                  <div className="text-[10px] text-muted-foreground font-mono">{u.host_profile.host_id}</div>
                </div>
                <Badge variant="outline" className="text-[10px] font-bold uppercase shrink-0">{u.host_profile.status}</Badge>
              </div>
            </Section>
          )}

          {/* Recent trips */}
          {detail && (
            <Section icon={Compass} title={`Recent trips (${trips.length})`}>
              {trips.length === 0 ? (
                <div className="text-muted-foreground italic">Not a member of any trip yet.</div>
              ) : (
                <div className="space-y-1.5">
                  {trips.map((t) => (
                    <div key={t.trip_id} className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                        {t.cover_url ? <img src={t.cover_url} alt="" className="w-full h-full object-cover" loading="lazy" /> : <Compass className="w-4 h-4 m-3 text-muted-foreground" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-foreground truncate">{t.name}</div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {t.destination} · {t.travel_date}
                          {t.end_date ? ` → ${t.end_date}` : ""}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <Badge variant="outline" className="text-[9px] font-bold capitalize">{t.member_role}</Badge>
                        <div className="text-[9px] text-muted-foreground capitalize">{t.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Section>
          )}

          {/* Attribution */}
          <Section icon={Sparkles} title="Attribution & Acquisition Sources">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              {[
                { label: "First-Touch Acquisition", source: attr?.first_source, medium: attr?.first_medium, campaign: attr?.first_campaign, extra: attr?.first_landing_page, extraLabel: "Landing Page" },
                { label: "Last-Touch Acquisition", source: attr?.last_source, medium: attr?.last_medium, campaign: attr?.last_campaign, extra: attr?.last_referrer, extraLabel: "Referrer" },
              ].map((a) => (
                <div key={a.label} className="p-2.5 rounded-lg bg-background border border-border space-y-0.5">
                  <span className="text-muted-foreground font-bold block mb-1">{a.label}</span>
                  <div><span className="text-muted-foreground">Source:</span> <span className="font-bold capitalize">{a.source || "direct"}</span></div>
                  <div><span className="text-muted-foreground">Medium:</span> <span className="font-semibold">{a.medium || "none"}</span></div>
                  {a.campaign && <div><span className="text-muted-foreground">Campaign:</span> <span className="font-semibold">{a.campaign}</span></div>}
                  {a.extra && <div className="truncate"><span className="text-muted-foreground">{a.extraLabel}:</span> <span className="font-mono text-[10px]">{a.extra}</span></div>}
                </div>
              ))}
            </div>
          </Section>

          {/* Sessions */}
          {sessions.length > 0 && (
            <Section icon={Clock} title={`Recent Sessions (${sessions.length})`} tone="text-foreground">
              <div className="space-y-1.5">
                {sessions.map((sess, idx) => (
                  <div key={sess.session_id || idx} className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                    <div className="flex items-center gap-2">
                      <DeviceIcon type={sess.device_type} />
                      <span className="font-bold capitalize text-foreground">{sess.device_type || "desktop"}</span>
                      <span className="text-muted-foreground font-mono">{[sess.os, sess.browser].filter(Boolean).join(" • ")}</span>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">Last Active: {fmtDateTime(sess.last_active_at || sess.created_at)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>

        <DialogFooter className="p-5 pt-0">
          <Button onClick={onClose} className="w-full rounded-xl font-bold bg-primary text-xs">
            Close Details
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
