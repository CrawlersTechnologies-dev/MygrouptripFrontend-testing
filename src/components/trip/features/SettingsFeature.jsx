import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Shield, Users, Lock, Globe, CheckCircle2, XCircle, RefreshCw,
  UserCheck, UserX, Clock, Loader2, Key, Link2, Settings as SettingsIcon, Check, X,
  MessageCircle, Wallet, ClipboardList, Vote, Car, Image as ImageIcon, LineChart, Sliders,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { upsertTrip } from "@/store/slices/tripsSlice";
import {
  getTripRequests, updateJoinRequestStatus, updateTripSettings,
  formatApiError,
} from "@/lib/api";

// Available trip workspace features that organizers can enable/disable per trip_id
const TOGGLEABLE_TRIP_FEATURES = [
  { id: "chat", name: "Trip Chat", icon: MessageCircle, desc: "Member trip chat & voice messages" },
  { id: "expenses", name: "Expenses Split", icon: Wallet, desc: "Bill splitting and expense tracking" },
  { id: "checklist", name: "Checklist", icon: ClipboardList, desc: "Shared packing & trip to-do list" },
  { id: "polls", name: "Polls & Decisions", icon: Vote, desc: "Group voting and decision making" },
  { id: "convoy", name: "Convoy Mode", icon: Car, desc: "Real-time location tracking & convoy mode" },
  // { id: "memories", name: "Memories Gallery", icon: ImageIcon, desc: "Shared photo and video gallery" },
  { id: "members", name: "Members", icon: Users, desc: "Trip member list & status directory" },
  { id: "analytics", name: "Trip Analytics", icon: LineChart, desc: "Distance & attendance analytics" },
];

export default function SettingsFeature({ trip, tripId, currentUserId, refresh, onClose }) {
  const isLeader = trip?.leader_id === currentUserId || trip?.creator_id === currentUserId;
  const [activeTab, setActiveTab] = useState("features");
  const [saving, setSaving] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requests, setRequests] = useState([]);
  const [processingId, setProcessingId] = useState(null);

  // Disabled feature IDs for this trip_id
  const [disabledFeatures, setDisabledFeatures] = useState(
    Array.isArray(trip?.disabled_features) ? trip.disabled_features : []
  );

  // Access & joining settings
  const [settings, setSettings] = useState({
    visibility: trip?.visibility || "private",
    join_mode: trip?.join_mode || "auto",
    max_members: trip?.max_members != null ? String(trip.max_members) : "",
    joining_open: trip?.joining_open ?? true,
    waitlist_enabled: trip?.waitlist_enabled ?? false,
    invite_link_enabled: trip?.invite_link_enabled ?? true,
    trip_code_enabled: trip?.trip_code_enabled ?? true,
  });

  useEffect(() => {
    if (trip) {
      setDisabledFeatures(Array.isArray(trip.disabled_features) ? trip.disabled_features : []);
      setSettings({
        visibility: trip.visibility || "private",
        join_mode: trip.join_mode || "auto",
        max_members: trip.max_members != null ? String(trip.max_members) : "",
        joining_open: trip.joining_open ?? true,
        waitlist_enabled: trip.waitlist_enabled ?? false,
        invite_link_enabled: trip.invite_link_enabled ?? true,
        trip_code_enabled: trip.trip_code_enabled ?? true,
      });
    }
  }, [trip?.trip_id]);

  const loadRequests = async () => {
    if (!tripId || !isLeader) return;
    setLoadingRequests(true);
    try {
      const data = await getTripRequests(tripId);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    if (isLeader) {
      loadRequests();
    }
  }, [tripId, isLeader]);

  const toggleFeatureEnablement = (featureId) => {
    setDisabledFeatures((prev) => {
      if (prev.includes(featureId)) {
        return prev.filter((id) => id !== featureId);
      } else {
        return [...prev, featureId];
      }
    });
  };

  const handleSaveSettings = async (e) => {
    e?.preventDefault();
    if (!tripId) return;
    setSaving(true);
    try {
      const payload = {
        visibility: settings.visibility,
        join_mode: settings.join_mode,
        max_members: settings.max_members ? parseInt(settings.max_members, 10) : null,
        joining_open: settings.joining_open,
        waitlist_enabled: settings.waitlist_enabled,
        invite_link_enabled: settings.invite_link_enabled,
        trip_code_enabled: settings.trip_code_enabled,
        disabled_features: disabledFeatures,
      };
      const updatedTrip = await updateTripSettings(tripId, payload);
      if (updatedTrip) {
        setDisabledFeatures(Array.isArray(updatedTrip.disabled_features) ? updatedTrip.disabled_features : []);
        setSettings({
          visibility: updatedTrip.visibility || "private",
          join_mode: updatedTrip.join_mode || "auto",
          max_members: updatedTrip.max_members != null ? String(updatedTrip.max_members) : "",
          joining_open: updatedTrip.joining_open ?? true,
          waitlist_enabled: updatedTrip.waitlist_enabled ?? false,
          invite_link_enabled: updatedTrip.invite_link_enabled ?? true,
          trip_code_enabled: updatedTrip.trip_code_enabled ?? true,
        });
      }
      toast.success("Trip settings updated!");
      refresh?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestAction = async (userId, newStatus) => {
    if (!tripId) return;
    setProcessingId(userId);
    try {
      await updateJoinRequestStatus(tripId, userId, newStatus);
      toast.success(`Request ${newStatus === "approved" ? "approved" : "rejected"}!`);
      loadRequests();
      refresh?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setProcessingId(null);
    }
  };

  if (!isLeader) {
    return (
      <div className="p-6 md:p-10 max-w-xl mx-auto text-center space-y-4">
        <Card className="p-8 border-border rounded-2xl bg-card space-y-3">
          <Shield className="w-12 h-12 text-muted-foreground mx-auto" />
          <h3 className="font-display text-lg font-bold text-foreground">Organizer Access Only</h3>
          <p className="text-xs text-muted-foreground">
            Only the trip organizer can configure access rules and settings for this trip.
          </p>
        </Card>
      </div>
    );
  }

  const pendingRequests = requests.filter((r) => r.request_status === "pending");

  return (
    <div className="h-full max-h-full overflow-y-auto p-4 sm:p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h2 className="font-display text-2xl font-black text-foreground flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-primary" /> Trip Settings
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure enabled features, access rules, and join approvals specifically for this trip.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
        <TabsList className="grid grid-cols-3 w-full rounded-xl bg-muted p-1">
          <TabsTrigger value="features" className="rounded-lg font-bold text-xs" data-testid="tab-trip-features">
            <Sliders className="w-3.5 h-3.5 mr-1.5" /> Trip Features
          </TabsTrigger>
          <TabsTrigger value="access" className="rounded-lg font-bold text-xs" data-testid="tab-access-settings">
            <Lock className="w-3.5 h-3.5 mr-1.5" /> Joining &amp; Access
          </TabsTrigger>
          <TabsTrigger value="requests" className="rounded-lg font-bold text-xs relative" data-testid="tab-join-requests">
            <Users className="w-3.5 h-3.5 mr-1.5" /> Join Requests
            {pendingRequests.length > 0 && (
              <Badge className="ml-1.5 bg-primary text-primary-foreground text-[10px] px-1.5 py-0 h-4">
                {pendingRequests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TRIP FEATURES TOGGLES */}
        <TabsContent value="features" className="space-y-6">
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <Card className="p-5 border-border rounded-2xl space-y-4 bg-card">
              <div>
                <h3 className="text-sm font-bold font-display text-foreground">Trip Features Control</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Enable or disable specific features for this trip. Disabled features will be hidden from members.
                </p>
              </div>

              <div className="space-y-3">
                {TOGGLEABLE_TRIP_FEATURES.map((feat) => {
                  const IconComp = feat.icon;
                  const isEnabled = !disabledFeatures.includes(feat.id);
                  return (
                    <div
                      key={feat.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-muted/40 border border-border/60 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isEnabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          }`}>
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground flex items-center gap-2">
                            <span>{feat.name}</span>
                            <Badge className={`text-[9px] px-1.5 py-0 font-bold uppercase tracking-wider ${isEnabled ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" : "bg-muted text-muted-foreground"
                              }`}>
                              {isEnabled ? "ON" : "OFF"}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">{feat.desc}</div>
                        </div>
                      </div>

                      <Switch
                        checked={isEnabled}
                        onCheckedChange={() => toggleFeatureEnablement(feat.id)}
                        data-testid={`toggle-feature-${feat.id}`}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground font-bold rounded-xl px-6 h-10 text-xs shadow-sm">
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Save Changes
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* TAB 2: ACCESS & JOINING */}
        <TabsContent value="access" className="space-y-6">
          <form onSubmit={handleSaveSettings} className="space-y-6">
            {/* Visibility Section */}
            <Card className="p-5 border-border rounded-2xl space-y-4 bg-card">
              <h3 className="text-sm font-bold font-display text-foreground">Trip Visibility</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, visibility: "private" }))}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all ${settings.visibility === "private"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <Lock className="w-4 h-4 text-primary" /> Private Trip
                    </span>
                    {settings.visibility === "private" && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Only invited members can view and join.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, visibility: "public" }))}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all ${settings.visibility === "public"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                      <Globe className="w-4 h-4 text-primary" /> Public Trip
                    </span>
                    {settings.visibility === "public" && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Discoverable on the Explore feed for all users.</p>
                </button>
              </div>
            </Card>

            {/* Joining Rules Section */}
            <Card className="p-5 border-border rounded-2xl space-y-4 bg-card">
              <h3 className="text-sm font-bold font-display text-foreground">Join Rules &amp; Mode</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, join_mode: "auto" }))}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all ${settings.join_mode === "auto"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-foreground">Instant Join</span>
                    {settings.join_mode === "auto" && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Anyone with code/link joins instantly.</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, join_mode: "approval" }))}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-2 transition-all ${settings.join_mode === "approval"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border hover:bg-muted text-muted-foreground"
                    }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-foreground">Approval Required</span>
                    {settings.join_mode === "approval" && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">Organizer must approve pending requests.</p>
                </button>
              </div>

              {/* Max Capacity */}
              <div className="pt-2">
                <Label className="text-xs font-bold text-foreground block mb-1">Maximum Capacity (Members Cap)</Label>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  placeholder="Unlimited (Leave blank)"
                  value={settings.max_members}
                  onChange={(e) => setSettings((s) => ({ ...s, max_members: e.target.value }))}
                  className="h-10 rounded-xl max-w-xs text-sm"
                />
              </div>
            </Card>

            {/* Feature Toggles Section */}
            <Card className="p-5 border-border rounded-2xl space-y-4 bg-card">
              <h3 className="text-sm font-bold font-display text-foreground">Permissions &amp; Toggles</h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                  <div>
                    <div className="text-xs font-bold text-foreground">Joining Status (Open/Closed)</div>
                    <div className="text-[11px] text-muted-foreground">Allow new members to join or request to join.</div>
                  </div>
                  <Switch
                    checked={settings.joining_open}
                    onCheckedChange={(val) => setSettings((s) => ({ ...s, joining_open: val }))}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                  <div>
                    <div className="text-xs font-bold text-foreground">Waitlist System</div>
                    <div className="text-[11px] text-muted-foreground">Waitlist members when max capacity is reached.</div>
                  </div>
                  <Switch
                    checked={settings.waitlist_enabled}
                    onCheckedChange={(val) => setSettings((s) => ({ ...s, waitlist_enabled: val }))}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                  <div>
                    <div className="text-xs font-bold text-foreground">Invite Link Sharing</div>
                    <div className="text-[11px] text-muted-foreground">Allow members to share trip invite links.</div>
                  </div>
                  <Switch
                    checked={settings.invite_link_enabled}
                    onCheckedChange={(val) => setSettings((s) => ({ ...s, invite_link_enabled: val }))}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/40">
                  <div>
                    <div className="text-xs font-bold text-foreground">Trip Code Entry</div>
                    <div className="text-[11px] text-muted-foreground">Allow joining via unique 6-character trip code.</div>
                  </div>
                  <Switch
                    checked={settings.trip_code_enabled}
                    onCheckedChange={(val) => setSettings((s) => ({ ...s, trip_code_enabled: val }))}
                  />
                </div>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground font-bold rounded-xl px-6 h-10 text-xs shadow-sm">
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Save Settings
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* TAB 3: JOIN REQUESTS */}
        <TabsContent value="requests" className="space-y-4">
          <Card className="p-5 border-border rounded-2xl bg-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-display text-foreground">Pending Join Requests</h3>
              <Button size="sm" variant="ghost" onClick={loadRequests} disabled={loadingRequests} className="h-8 text-xs">
                <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loadingRequests ? "animate-spin" : ""}`} /> Refresh
              </Button>
            </div>

            {loadingRequests ? (
              <div className="p-8 text-center text-xs text-muted-foreground">Loading requests...</div>
            ) : pendingRequests.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground border-dashed border border-border/60 rounded-xl">
                No pending join requests at this time.
              </div>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((req) => {
                  const reqUserId = req.user_id || req.id;
                  return (
                    <div key={reqUserId} className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/60 gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-9 h-9 shrink-0">
                          <AvatarImage src={req.picture} />
                          <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                            {(req.name || "U").charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{req.name || "Traveler"}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{req.vehicle_type ? `Vehicle: ${req.vehicle_type}` : "Pending approval"}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          disabled={processingId === reqUserId}
                          onClick={() => handleRequestAction(reqUserId, "approved")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg h-8 px-3 text-xs font-bold"
                        >
                          {processingId === reqUserId ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3.5 h-3.5 mr-1" />}
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={processingId === reqUserId}
                          onClick={() => handleRequestAction(reqUserId, "rejected")}
                          className="text-destructive hover:bg-destructive/10 border-destructive/30 rounded-lg h-8 px-3 text-xs font-bold"
                        >
                          <UserX className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
