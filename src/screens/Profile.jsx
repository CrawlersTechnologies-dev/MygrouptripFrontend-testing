import { useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import BecomeTourOperatorButton from "@/components/common/BecomeTourOperatorButton";
import AccountShell, { useAccountShell, userPicture } from "@/components/account/AccountShell";
import { fetchAgencyProfileThunk } from "@/store/slices/agencySlice";
import { AlertTriangle, Building2, Circle, CircleCheck, FileText, Mail, MapPin, Pencil, Phone, UserRound } from "lucide-react";

const PARTNER_STATUS = {
  APPROVED: { label: "Approved", className: "bg-success/10 text-success border-success/30" },
  SUBMITTED: { label: "Under review", className: "bg-warning/10 text-warning-text border-warning/30" },
  UNDER_REVIEW: { label: "Under review", className: "bg-warning/10 text-warning-text border-warning/30" },
  NEEDS_CHANGES: { label: "Changes requested", className: "bg-warning/10 text-warning-text border-warning/30" },
  DRAFT: { label: "Draft saved", className: "bg-muted text-muted-foreground border-border" },
  REJECTED: { label: "Not approved", className: "bg-destructive/10 text-destructive border-destructive/30" },
  SUSPENDED: { label: "Suspended", className: "bg-destructive/10 text-destructive border-destructive/30" },
  BLOCKED: { label: "Suspended", className: "bg-destructive/10 text-destructive border-destructive/30" },
};

function ProfileBody() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { openEdit } = useAccountShell();
  const agencyData = useSelector((s) => s.agency.data);

  useEffect(() => {
    dispatch(fetchAgencyProfileThunk());
  }, [dispatch]);

  if (!user) return null;

  const missing = [
    { key: "photo", label: "Add a profile photo", done: Boolean(userPicture(user)) },
    { key: "bio", label: "Write a short bio", done: Boolean(user.bio) },
    { key: "location", label: "Add your home city", done: Boolean(user.location) },
  ];
  const doneCount = missing.filter((m) => m.done).length;

  const agencyStatus = (agencyData?.status || "").toUpperCase();
  const partnerStatus = PARTNER_STATUS[agencyStatus];
  const operatorPage = agencyStatus === "APPROVED" && agencyData?.slug ? `/tour-operators/${agencyData.slug}` : null;
  const isSuspended = agencyStatus === "SUSPENDED" || agencyStatus === "BLOCKED";

  return (
    <div className="space-y-6" data-testid="profile-page">
      {doneCount < missing.length && (
        <Card className="p-5 rounded-2xl border-primary/20 bg-primary/5 shadow-none" data-testid="profile-completion">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-foreground">Complete your profile</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Trip members and tour operators see your name, photo and bio. {doneCount} of {missing.length} done.
              </p>
            </div>
            <Button size="sm" onClick={() => openEdit()} className="shrink-0 rounded-xl font-bold text-xs h-9 bg-primary text-primary-foreground">
              Add details
            </Button>
          </div>
          <ul className="mt-3 space-y-1.5">
            {missing.map((m) => (
              <li key={m.key} className={`flex items-center gap-2 text-sm ${m.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                {m.done ? <CircleCheck className="w-4 h-4 text-success" /> : <Circle className="w-4 h-4 text-muted-foreground" />}
                {m.label}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Personal Information */}
      <section aria-label="Personal Information" data-testid="profile-section-personal">
        <div className="flex items-center justify-between px-1 mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Personal Details
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEdit()}
            className="h-7 text-xs font-semibold text-primary hover:text-primary gap-1 px-2 cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            <span>Edit</span>
          </Button>
        </div>

        <Card className="rounded-2xl border-border shadow-none divide-y divide-border overflow-hidden">
          {/* Full Name */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <UserRound className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">Name</div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {user.name || "Not provided"}
                </div>
              </div>
            </div>
          </div>

          {/* Email Address */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Mail className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">Email Address</div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {user.email || "Not provided"}
                </div>
              </div>
            </div>
            {user.email && (
              <Badge
                variant="outline"
                className={`text-[10px] font-bold rounded-full shrink-0 ${user.email_verified
                  ? "bg-success/10 text-success border-success/30"
                  : "bg-warning/10 text-warning-text border-warning/30"
                  }`}
              >
                {user.email_verified ? "Verified" : "Unverified"}
              </Badge>
            )}
          </div>

          {/* Phone Number */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Phone className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">Phone Number</div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {user.phone || "Not provided"}
                </div>
              </div>
            </div>
            {user.phone && (
              <Badge
                variant="outline"
                className={`text-[10px] font-bold rounded-full shrink-0 ${user.phone_verified
                  ? "bg-success/10 text-success border-success/30"
                  : "bg-warning/10 text-warning-text border-warning/30"
                  }`}
              >
                {user.phone_verified ? "Verified" : "Unverified"}
              </Badge>
            )}
          </div>

          {/* Location / Home City */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <MapPin className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">Home City / Location</div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {user.location || "Not provided"}
                </div>
              </div>
            </div>
          </div>

          {/* Bio */}
          <div className="p-4 flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground">About / Bio</div>
              <div className="text-sm text-foreground mt-0.5 whitespace-pre-line">
                {user.bio || "No bio added yet. Tell trip organizers and fellow travelers about yourself."}
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section aria-label="Partner" data-testid="profile-section-partner">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-2">Partner</h2>
        <Card className="p-4 rounded-2xl border-border shadow-none space-y-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-foreground">
                  {agencyData?.display_name || "Run group tours on MyGroupTrip"}
                </span>
                {partnerStatus && (
                  <Badge variant="outline" className={`text-[10px] font-bold rounded-full ${partnerStatus.className}`} data-testid="profile-partner-status">
                    {partnerStatus.label}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">List departures, manage bookings and reach travellers.</p>
            </div>
          </div>

          {isSuspended && (
            <div className="p-3 rounded-xl bg-destructive/5 border border-destructive/20 text-xs">
              <span className="font-bold text-destructive inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Your operator workspace is suspended.
              </span>
              {agencyData?.rejection_reason && <p className="text-muted-foreground mt-0.5">{agencyData.rejection_reason}</p>}
              <a
                href={`mailto:support@mygrouptrip.in?subject=${encodeURIComponent(`Appeal operator suspension - ${agencyData?.display_name || "Operator"}`)}`}
                className="inline-block mt-1.5 font-semibold text-destructive underline"
              >
                Contact support
              </a>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <BecomeTourOperatorButton size="md" variant="partner" />
            {operatorPage && (
              <Link href={operatorPage} className="btn btn-md btn-tour-operator-subtle inline-flex items-center gap-2 font-semibold" data-testid="profile-operator-page-link">
                View your operator page
              </Link>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}

export default function Profile() {
  return (
    <AccountShell title="Profile" description="How trip members and tour operators see you.">
      <ProfileBody />
    </AccountShell>
  );
}
