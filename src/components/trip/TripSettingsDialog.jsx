import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  Shield,
  Users,
  Lock,
  Globe,
  CheckCircle2,
  XCircle,
  RefreshCw,
  UserCheck,
  UserX,
  Clock,
  Loader2,
  Sparkles,
  AlertTriangle,
  Key,
  Link2,
  SlidersHorizontal,
  MessageCircle,
  Wallet,
  ClipboardList,
  Vote,
  Car,
  Image,
  MapPin,
  Siren,
  LineChart,
} from "lucide-react";
import {
  getTripRequests,
  updateJoinRequestStatus,
  updateTripSettings,
  regenerateInviteCode,
  api,
  formatApiError,
} from "@/lib/api";

export const TRIP_FEATURE_DEFINITIONS = [
  {
    id: "chat",
    name: "Trip Chat & Voice Notes",
    desc: "Real-time group messaging and broadcast announcements for passengers.",
    icon: MessageCircle,
    color: "text-emerald-600 bg-emerald-500/10",
  },
  {
    id: "convoy",
    name: "Convoy Mode & GPS Tracking",
    desc: "Live GPS vehicle location tracking and multi-vehicle convoy coordination.",
    icon: Car,
    color: "text-indigo-600 bg-indigo-500/10",
  },
  {
    id: "meeting-points",
    name: "Meeting Points & Halts",
    desc: "Designated pickup and drop-off points with GPS directions for travelers.",
    icon: MapPin,
    color: "text-primary bg-primary/10",
  },
  {
    id: "expenses",
    name: "Expense Splitting",
    desc: "Track shared costs, fuel, toll bills, and settle group expenses.",
    icon: Wallet,
    color: "text-purple-600 bg-purple-500/10",
  },
  {
    id: "checklist",
    name: "Checklist & Packing Guide",
    desc: "Shared packing lists and preparation tasks for passengers.",
    icon: ClipboardList,
    color: "text-amber-600 bg-amber-500/10",
  },
  {
    id: "polls",
    name: "Polls & Group Decisions",
    desc: "Create and vote on group decisions, food halts, and itinerary stops.",
    icon: Vote,
    color: "text-blue-600 bg-blue-500/10",
  },
  {
    id: "memories",
    name: "Memories & Photo Gallery",
    desc: "Shared photo and video gallery uploaded by trip members.",
    icon: Image,
    color: "text-rose-600 bg-rose-500/10",
  },
  {
    id: "sos",
    name: "Emergency SOS Hub",
    desc: "One-tap distress broadcast and nearest emergency services locator.",
    icon: Siren,
    color: "text-red-600 bg-red-500/10",
  },
  {
    id: "members",
    name: "Passenger Directory",
    desc: "List of confirmed travelers, vehicle assignments, and emergency contacts.",
    icon: Users,
    color: "text-teal-600 bg-teal-500/10",
  },
];

const DEFAULT_FEATURE_CONTROLS = {
  chat: true,
  convoy: true,
  "meeting-points": true,
  expenses: true,
  checklist: true,
  polls: true,
  memories: true,
  sos: true,
  members: true,
};

export default function TripSettingsDialog({
  open,
  onOpenChange,
  trip,
  isLeader = true,
  initialTab = "access",
  mode = "all", // "all" | "features"
  onUpdated,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [saving, setSaving] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requests, setRequests] = useState([]);
  const [regenerating, setRegenerating] = useState(false);

  const parseFeatureControls = (t) => {
    if (!t) return DEFAULT_FEATURE_CONTROLS;
    const disabledList = Array.isArray(t.disabled_features) ? t.disabled_features : [];
    const controls = {};
    TRIP_FEATURE_DEFINITIONS.forEach((f) => {
      if (disabledList.includes(f.id)) {
        controls[f.id] = false;
      } else if (t.feature_controls && t.feature_controls[f.id] !== undefined) {
        controls[f.id] = Boolean(t.feature_controls[f.id]);
      } else {
        controls[f.id] = true;
      }
    });
    return controls;
  };

  // Settings form state
  const [settings, setSettings] = useState({
    visibility: trip?.visibility || "private",
    join_mode: trip?.join_mode || "auto",
    max_members: trip?.max_members != null ? String(trip.max_members) : "",
    joining_open: trip?.joining_open ?? true,
    waitlist_enabled: trip?.waitlist_enabled ?? false,
    invite_link_enabled: trip?.invite_link_enabled ?? true,
    trip_code_enabled: trip?.trip_code_enabled ?? true,
    feature_controls: parseFeatureControls(trip),
  });

  useEffect(() => {
    if (open && trip) {
      setActiveTab(initialTab);
      setSettings({
        visibility: trip.visibility || "private",
        join_mode: trip.join_mode || "auto",
        max_members: trip.max_members != null ? String(trip.max_members) : "",
        joining_open: trip.joining_open ?? true,
        waitlist_enabled: trip.waitlist_enabled ?? false,
        invite_link_enabled: trip.invite_link_enabled ?? true,
        trip_code_enabled: trip.trip_code_enabled ?? true,
        feature_controls: parseFeatureControls(trip),
      });
    }
  }, [open, trip?.trip_id, initialTab]);

  const loadRequests = async () => {
    if (!trip?.trip_id || !isLeader || mode === "features") return;
    setLoadingRequests(true);
    try {
      const [reqData, memData] = await Promise.allSettled([
        getTripRequests(trip.trip_id),
        api.get(`/trips/${trip.trip_id}/members`),
      ]);
      const reqList = reqData.status === "fulfilled" && Array.isArray(reqData.value) ? reqData.value : [];
      const memList = memData.status === "fulfilled" && Array.isArray(memData.value?.data) ? memData.value.data : [];

      const combined = [...reqList];
      for (const m of memList) {
        const mId = m.user_id || m.id;
        if (!combined.some((x) => (x.user_id || x.id) === mId)) {
          combined.push({
            ...m,
            user_id: mId,
            request_status: m.request_status || "approved",
          });
        }
      }
      setRequests(combined);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    if (open && isLeader && mode !== "features") {
      loadRequests();
    }
  }, [open, trip?.trip_id, isLeader, mode]);

  const toggleFeature = (featureId) => {
    setSettings((prev) => ({
      ...prev,
      feature_controls: {
        ...prev.feature_controls,
        [featureId]: prev.feature_controls?.[featureId] === false ? true : false,
      },
    }));
  };

  const handleEnableAllFeatures = () => {
    const allOn = {};
    TRIP_FEATURE_DEFINITIONS.forEach((f) => {
      allOn[f.id] = true;
    });
    setSettings((prev) => ({ ...prev, feature_controls: allOn }));
  };

  const handleSaveSettings = async (e) => {
    e?.preventDefault();
    if (!trip?.trip_id) return;
    setSaving(true);
    try {
      const disabledList = TRIP_FEATURE_DEFINITIONS
        .filter((feat) => settings.feature_controls?.[feat.id] === false)
        .map((feat) => feat.id);

      const payload = {
        visibility: settings.visibility,
        join_mode: settings.join_mode,
        max_members: settings.max_members ? parseInt(settings.max_members, 10) : null,
        joining_open: settings.joining_open,
        waitlist_enabled: settings.waitlist_enabled,
        invite_link_enabled: settings.invite_link_enabled,
        trip_code_enabled: settings.trip_code_enabled,
        disabled_features: disabledList,
        feature_controls: settings.feature_controls,
        features_enabled: settings.feature_controls,
      };
      const updatedTrip = await updateTripSettings(trip.trip_id, payload);
      if (updatedTrip) {
        setSettings({
          visibility: updatedTrip.visibility || "private",
          join_mode: updatedTrip.join_mode || "auto",
          max_members: updatedTrip.max_members != null ? String(updatedTrip.max_members) : "",
          joining_open: updatedTrip.joining_open ?? true,
          waitlist_enabled: updatedTrip.waitlist_enabled ?? false,
          invite_link_enabled: updatedTrip.invite_link_enabled ?? true,
          trip_code_enabled: updatedTrip.trip_code_enabled ?? true,
          feature_controls: parseFeatureControls({ ...updatedTrip, disabled_features: disabledList }),
        });
      }
      toast.success(mode === "features" ? "Feature controls updated!" : "Trip settings & feature controls updated!");
      onUpdated?.();
      onOpenChange?.(false);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestAction = async (userId, newStatus) => {
    if (!trip?.trip_id) return;
    try {
      const apiStatus = newStatus === "declined" ? "rejected" : newStatus;
      await updateJoinRequestStatus(trip.trip_id, userId, apiStatus);
      toast.success(apiStatus === "approved" ? "Traveler approved!" : "Request declined!");
      await loadRequests();
      onUpdated?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  const handleRemoveMember = async (userId, memberName) => {
    if (!trip?.trip_id) return;
    try {
      await api.delete(`/trips/${trip.trip_id}/members/${userId}`);
      toast.success(`${memberName || "Traveler"} removed from trip`);
      await loadRequests();
      onUpdated?.();
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message);
    }
  };

  const handleRegenerateCode = async () => {
    if (!trip?.trip_id) return;
    setRegenerating(true);
    try {
      const data = await regenerateInviteCode(trip.trip_id);
      toast.success(`Invite code regenerated: ${data.invite_code}`);
      onUpdated?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setRegenerating(false);
    }
  };

  const pendingRequests = requests.filter((r) => r.request_status === "pending" || r.request_status === "requested");
  const waitlistMembers = requests.filter((r) => r.request_status === "waitlisted");
  const approvedMembers = requests.filter(
    (r) =>
      (r.request_status === "approved" || r.role === "member") &&
      (r.user_id || r.id) !== (trip?.leader_id || trip?.creator_id)
  );

  // =========================================================================
  // MODE 1: FEATURES-ONLY VIEW (When explicitly invoked for Feature Controls)
  // =========================================================================
  if (mode === "features") {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl w-[95vw] sm:w-full min-h-[500px] max-h-[85vh] flex flex-col rounded-3xl border-border/80 p-5 sm:p-6 shadow-2xl overflow-hidden">
          <DialogHeader className="shrink-0 pb-3 border-b border-border/70">
            <div className="flex items-center justify-between gap-3">
              <DialogTitle className="font-display text-xl sm:text-2xl font-black flex items-center gap-2">
                <SlidersHorizontal className="w-6 h-6 text-primary" /> Trip Feature Controls
              </DialogTitle>

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleEnableAllFeatures}
                className="rounded-xl text-[11px] font-bold h-7 px-2.5 gap-1 border-border hover:bg-muted cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-primary" /> Enable All
              </Button>
            </div>
            <DialogDescription className="text-xs sm:text-sm mt-0.5">
              Enable or disable collaborative features, passenger communication channels, and live tracking for this trip.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-1 scroll-thin min-h-0">
            {TRIP_FEATURE_DEFINITIONS.map((feat) => {
              const isEnabled = settings.feature_controls?.[feat.id] !== false;
              const IconComponent = feat.icon;

              return (
                <div
                  key={feat.id}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${isEnabled
                    ? "border-border/90 bg-card hover:bg-muted/20"
                    : "border-border/40 bg-muted/20 opacity-75"
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${feat.color}`}>
                      <IconComponent className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold truncate ${isEnabled ? "text-foreground" : "text-muted-foreground line-through opacity-75"}`}>
                          {feat.name}
                        </span>
                        <Badge
                          className={
                            isEnabled
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 text-[10px] font-bold"
                              : "bg-muted text-muted-foreground border-0 text-[10px]"
                          }
                        >
                          {isEnabled ? "Visible" : "Hidden"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {feat.desc}
                      </p>
                    </div>
                  </div>

                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => toggleFeature(feat.id)}
                    aria-label={`Toggle ${feat.name}`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-border shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl font-bold text-xs h-9 px-4 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="rounded-xl font-bold text-xs h-9 px-6 bg-primary text-primary-foreground cursor-pointer shadow-xs"
            >
              {saving ? "Saving..." : "Save Feature Controls"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // =========================================================================
  // MODE 2: COMPREHENSIVE ORGANIZER SETTINGS (Full 3-Tab Architecture)
  // =========================================================================
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full min-h-[560px] max-h-[86vh] flex flex-col rounded-3xl border-border/80 p-5 sm:p-6 shadow-2xl overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="font-display text-xl sm:text-2xl font-black flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" /> Trip Organizer Settings
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Manage trip access, member join approvals, feature visibility, and invite permissions.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-3 flex-1 flex flex-col min-h-0 overflow-hidden">
          <TabsList className="grid grid-cols-3 w-full rounded-2xl bg-muted p-1 shrink-0">
            <TabsTrigger value="access" className="rounded-xl font-bold text-xs" data-testid="tab-access-settings">
              <Lock className="w-3.5 h-3.5 mr-1.5" /> Access Controls
            </TabsTrigger>
            <TabsTrigger value="features" className="rounded-xl font-bold text-xs" data-testid="tab-feature-controls">
              <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" /> Feature Controls
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-xl font-bold text-xs relative" data-testid="tab-join-requests">
              <Users className="w-3.5 h-3.5 mr-1.5" /> Join Requests
              {pendingRequests.length > 0 ? (
                <span className="ml-1.5 px-1.5 py-0.2 text-[10px] font-black rounded-full bg-amber-500 text-white">
                  {pendingRequests.length}
                </span>
              ) : approvedMembers.length > 0 ? (
                <span className="ml-1.5 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  {approvedMembers.length}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: ACCESS CONTROLS */}
          <TabsContent value="access" className="flex-1 overflow-y-auto space-y-6 pt-4 pr-1 scroll-thin data-[state=inactive]:hidden">
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Visibility: Private vs Public */}
              <div className="space-y-2">
                <Label className="font-bold text-xs sm:text-sm">Trip Visibility</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, visibility: "private" })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${settings.visibility === "private"
                      ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                      : "border-border hover:bg-muted"
                      }`}
                  >
                    <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Private Trip</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Joined via invite link or code only</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, visibility: "public" })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${settings.visibility === "public"
                      ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                      : "border-border hover:bg-muted"
                      }`}
                  >
                    <Globe className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Public Trip</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Listed under Explore Public Trips</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Join Mode: Auto vs Approval */}
              <div className="space-y-2">
                <Label className="font-bold text-xs sm:text-sm">Join Mode</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, join_mode: "auto" })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${settings.join_mode === "auto"
                      ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                      : "border-border hover:bg-muted"
                      }`}
                  >
                    <Sparkles className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Instant Join</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Members join automatically</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, join_mode: "approval" })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${settings.join_mode === "approval"
                      ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                      : "border-border hover:bg-muted"
                      }`}
                  >
                    <UserCheck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Approval Required</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Trip leader approves each request</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Capacity & Waitlist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="max-members" className="font-bold text-xs sm:text-sm">Max Members Limit</Label>
                  <Input
                    id="max-members"
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={settings.max_members}
                    onChange={(e) => setSettings({ ...settings, max_members: e.target.value })}
                    className="h-11 mt-1 rounded-2xl"
                  />
                  <div className="text-[11px] text-muted-foreground mt-1">Leave empty for unlimited members</div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-muted/30 mt-1 sm:mt-6">
                  <div>
                    <div className="font-bold text-sm">Waitlist Enabled</div>
                    <div className="text-xs text-muted-foreground">Allow joining waitlist when trip is full</div>
                  </div>
                  <Switch
                    checked={settings.waitlist_enabled}
                    onCheckedChange={(checked) => setSettings({ ...settings, waitlist_enabled: checked })}
                  />
                </div>
              </div>

              {/* Toggles: Joining Open, Links & Codes */}
              <div className="space-y-3 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-border">
                  <div>
                    <div className="font-bold text-sm">Allow New Members (Joining Open)</div>
                    <div className="text-xs text-muted-foreground">Turn off to stop accepting new member requests</div>
                  </div>
                  <Switch
                    checked={settings.joining_open}
                    onCheckedChange={(checked) => setSettings({ ...settings, joining_open: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-border">
                  <div>
                    <div className="font-bold text-sm">Enable Invite Links</div>
                    <div className="text-xs text-muted-foreground">Allow users to join via direct shareable link</div>
                  </div>
                  <Switch
                    checked={settings.invite_link_enabled}
                    onCheckedChange={(checked) => setSettings({ ...settings, invite_link_enabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-border">
                  <div>
                    <div className="font-bold text-sm">Enable Trip Code</div>
                    <div className="text-xs text-muted-foreground">
                      Current code: <strong className="font-mono text-primary">{trip?.invite_code}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRegenerateCode}
                      disabled={regenerating}
                      className="h-8 text-xs rounded-xl"
                    >
                      {regenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1" />}
                      Regenerate
                    </Button>
                    <Switch
                      checked={settings.trip_code_enabled}
                      onCheckedChange={(checked) => setSettings({ ...settings, trip_code_enabled: checked })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl font-bold text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl font-bold text-xs px-6 bg-primary text-primary-foreground"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 2: FEATURE CONTROLS & VISIBILITY */}
          <TabsContent value="features" className="flex-1 overflow-y-auto space-y-5 pt-4 pr-1 scroll-thin data-[state=inactive]:hidden">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-border">
              <div>
                <h4 className="font-bold text-sm text-foreground">Trip Feature Visibility & Policy</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Control which collaborative features, communication channels, and tracking tools are active for travelers in this trip.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleEnableAllFeatures}
                className="rounded-xl text-[11px] font-bold h-7 px-2.5 gap-1 border-border hover:bg-muted cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-primary" /> Enable All
              </Button>
            </div>

            <div className="space-y-3">
              {TRIP_FEATURE_DEFINITIONS.map((feat) => {
                const isEnabled = settings.feature_controls?.[feat.id] !== false;
                const IconComponent = feat.icon;

                return (
                  <div
                    key={feat.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${feat.color}`}>
                        <IconComponent className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-bold truncate ${isEnabled ? "text-foreground" : "text-muted-foreground line-through opacity-75"}`}>
                            {feat.name}
                          </span>
                          <Badge className={isEnabled ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 text-[10px] font-bold" : "bg-muted text-muted-foreground border-0 text-[10px]"}>
                            {isEnabled ? "Visible" : "Hidden"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {feat.desc}
                        </p>
                      </div>
                    </div>

                    <Switch
                      checked={isEnabled}
                      onCheckedChange={() => toggleFeature(feat.id)}
                      aria-label={`Toggle ${feat.name}`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border sticky bottom-0 bg-card/95 backdrop-blur-xs py-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveSettings}
                disabled={saving}
                className="rounded-xl font-bold text-xs px-6 bg-primary text-primary-foreground"
              >
                {saving ? "Saving Changes..." : "Save Feature Controls"}
              </Button>
            </div>
          </TabsContent>

          {/* TAB 3: JOIN REQUESTS & APPROVED TRAVELERS */}
          <TabsContent value="requests" className="flex-1 overflow-y-auto space-y-6 pt-4 pr-1 scroll-thin data-[state=inactive]:hidden">
            {loadingRequests ? (
              <div className="py-12 text-center text-muted-foreground space-y-2">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                <div className="text-xs">Loading requests and members...</div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* 1. PENDING REQUESTS */}
                <div>
                  <h4 className="font-bold text-sm mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      ⏳ Pending Join Requests ({pendingRequests.length})
                    </span>
                    <Badge variant="outline" className={`text-xs ${pendingRequests.length > 0 ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold" : ""}`}>
                      {pendingRequests.length} awaiting approval
                    </Badge>
                  </h4>

                  {pendingRequests.length === 0 ? (
                    <div className="p-6 text-center border border-dashed rounded-2xl border-border/80 text-muted-foreground text-xs bg-muted/10">
                      No pending join requests for this trip.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingRequests.map((req) => {
                        const reqUserId = req.user_id || req.id;
                        return (
                          <div
                            key={reqUserId}
                            className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-card hover:bg-muted/30 transition-colors shadow-2xs"
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-2">
                              <Avatar className="w-10 h-10 border border-border shrink-0">
                                <AvatarImage src={req.picture} />
                                <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">{(req.name || "U")[0]}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-bold text-sm truncate">{req.name}</div>
                                <div className="text-xs text-muted-foreground flex items-center gap-2 truncate">
                                  <span className="truncate">{req.email || "Traveler"}</span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1 shrink-0"><Clock className="w-3 h-3 text-amber-500" /> Pending</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRequestAction(reqUserId, "rejected")}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl h-8 px-3 text-xs font-semibold cursor-pointer"
                              >
                                <UserX className="w-3.5 h-3.5 mr-1" /> Decline
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleRequestAction(reqUserId, "approved")}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-8 px-3 text-xs font-bold shadow-xs cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5 mr-1" /> Approve
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. APPROVED TRAVELERS (JOINED MEMBERS) */}
                <div>
                  <h4 className="font-bold text-sm mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-foreground">
                      👥 Approved Travelers ({approvedMembers.length})
                    </span>
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 text-xs font-bold">
                      {approvedMembers.length} joined
                    </Badge>
                  </h4>

                  {approvedMembers.length === 0 ? (
                    <div className="p-6 text-center border border-dashed rounded-2xl border-border/80 text-muted-foreground text-xs bg-muted/10">
                      No approved travelers yet. Approved requests appear here.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {approvedMembers.map((mem) => {
                        const mUserId = mem.user_id || mem.id;
                        return (
                          <div
                            key={mUserId}
                            className="flex items-center justify-between p-3.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors shadow-2xs"
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-2">
                              <Avatar className="w-10 h-10 border border-emerald-500/40 shrink-0 ring-1 ring-emerald-500/20">
                                <AvatarImage src={mem.picture} />
                                <AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold text-xs">
                                  {(mem.name || "U")[0]}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-foreground flex items-center gap-2 truncate">
                                  <span className="truncate">{mem.name}</span>
                                  <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0 rounded-md font-bold shrink-0">
                                    ✓ Approved
                                  </Badge>
                                </div>
                                <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5 truncate">
                                  <span className="truncate">{mem.email || "Joined Traveler"}</span>
                                  {mem.vehicle_type && (
                                    <>
                                      <span>•</span>
                                      <span className="shrink-0">{mem.vehicle_type}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRemoveMember(mUserId, mem.name)}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl h-8 px-2.5 text-xs font-semibold cursor-pointer border-destructive/20"
                                title="Remove traveler from trip"
                              >
                                <UserX className="w-3.5 h-3.5 mr-1" /> Remove
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. WAITLIST */}
                {settings.waitlist_enabled && (
                  <div>
                    <h4 className="font-bold text-sm mb-3 flex items-center justify-between">
                      <span>Waitlist Queue ({waitlistMembers.length})</span>
                      <Badge variant="outline" className="text-xs">{waitlistMembers.length} waitlisted</Badge>
                    </h4>

                    {waitlistMembers.length === 0 ? (
                      <div className="p-6 text-center border border-dashed rounded-2xl border-border/80 text-muted-foreground text-xs">
                        No members currently on the waitlist.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {waitlistMembers.map((req) => (
                          <div
                            key={req.user_id}
                            className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-card"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar className="w-10 h-10 border border-border shrink-0">
                                <AvatarImage src={req.picture} />
                                <AvatarFallback>{(req.name || "U")[0]}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-bold text-sm truncate">{req.name}</div>
                                <div className="text-xs text-muted-foreground truncate">{req.email}</div>
                              </div>
                            </div>

                            <Button
                              size="sm"
                              onClick={() => handleRequestAction(req.user_id, "approved")}
                              className="bg-primary text-primary-foreground rounded-xl h-8 px-3 text-xs font-bold cursor-pointer"
                            >
                              Promote to Member
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
