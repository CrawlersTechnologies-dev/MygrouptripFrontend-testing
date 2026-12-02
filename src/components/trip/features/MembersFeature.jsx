import { useCallback, useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  UserMinus,
  MoreVertical,
  Crown,
  Shield,
  Car,
  User,
} from "lucide-react";
import { VEHICLE_ICONS } from "@/lib/vehicleIcons";

const ROLE_CONFIG = {
  ORGANIZER: {
    label: "Organizer",
    icon: Crown,
    bg: "bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-500/20",
  },
  CO_ORGANIZER: {
    label: "Co-Organizer",
    icon: Shield,
    bg: "bg-indigo-500/10",
    text: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-500/20",
  },
  DRIVER: {
    label: "Driver",
    icon: Car,
    bg: "bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-500/20",
  },
  MEMBER: {
    label: "Member",
    icon: User,
    bg: "bg-slate-500/10",
    text: "text-slate-600 dark:text-slate-400",
    border: "border-slate-500/20",
  },
};

function normalizeRole(role, isLeader) {
  if (isLeader) return "ORGANIZER";
  const r = (role || "").toUpperCase().replace(/[-_\s]+/g, "_");
  if (r === "LEADER" || r === "ORGANIZER" || r === "HOST") return "ORGANIZER";
  if (r === "CO_ORGANIZER" || r === "CO_LEADER" || r === "COHOST")
    return "CO_ORGANIZER";
  if (r === "DRIVER") return "DRIVER";
  return "MEMBER";
}

export default function MembersFeature({
  trip,
  members,
  currentUserId,
  refresh,
}) {
  const [removeTarget, setRemoveTarget] = useState(null);
  const [transferTarget, setTransferTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [roleUpdating, setRoleUpdating] = useState(false);

  // Leader/role/removal state lives on the server, but the panel is rendered
  // from TripDetail's local props, so only the browser that performed the
  // mutation ever saw it update. TripDetail's 15s poll is gated behind
  // `view === "map"` and this panel is only reachable from the features view,
  // so nothing refetched the roster while it was open — other members kept
  // seeing the stale list until a manual page reload.
  //
  // Two cheap ways to converge on the truth while this panel is mounted:
  //  1. Reuse the parent's `refresh` (it re-fetches trip + members and also
  //     syncs Redux) on a timer and whenever the tab regains focus.
  //  2. Listen for any membership-related WebSocket event the trip socket
  //     forwards, so changes land immediately instead of on the next tick.
  const tripId = trip?.db_trip_id || trip?.trip_id;

  useEffect(() => {
    if (!tripId || !refresh) return;

    const sync = () => {
      // Skip background tabs; a focus event will catch up when it returns.
      if (typeof document !== "undefined" && document.hidden) return;
      refresh?.();
    };

    const id = setInterval(sync, 15000);
    const onVisible = () => {
      if (!document.hidden) sync();
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tripId, refresh]);

  useEffect(() => {
    // The trip socket forwards a range of event names; membership mutations
    // land here as `mgt:<type>`. Refetch on any of them rather than trying to
    // patch local state, since the server owns role/leader truth.
    const handler = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      refresh?.();
    };
    const events = [
      "mgt:member_joined",
      "mgt:member_removed",
      "mgt:member_left",
      "mgt:member_role_updated",
      "mgt:member_updated",
      "mgt:membership_updated",
      "mgt:ownership_transferred",
      "mgt:trip_updated",
    ];
    events.forEach((e) => window.addEventListener(e, handler));
    return () => events.forEach((e) => window.removeEventListener(e, handler));
  }, [refresh]);

  const isLeader = trip.leader_id === currentUserId;

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await api.delete(
        `/trips/${tripId}/members/${removeTarget.user_id}`,
      );
      toast.success(`${removeTarget.name} removed`);
      setRemoveTarget(null);
      refresh?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setRemoving(false);
    }
  };

  const handleRoleChange = async (member, newRole) => {
    setRoleUpdating(true);
    try {
      await api.put(`/trips/${tripId}/members/${member.user_id}/role`, {
        role: newRole,
      });
      toast.success(
        `Role updated: ${member.name} is now ${ROLE_CONFIG[newRole].label}`,
      );
      refresh?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setRoleUpdating(false);
    }
  };

  const confirmTransfer = async () => {
    if (!transferTarget) return;
    setTransferring(true);
    try {
      await api.put(`/trips/${tripId}/transfer-ownership`, {
        new_leader_id: transferTarget.user_id,
      });
      toast.success(`Trip leadership transferred to ${transferTarget.name}`);
      setTransferTarget(null);
      refresh?.();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setTransferring(false);
    }
  };

  return (
    <>
      <div className="space-y-2">
        {members.map((m) => {
          const Veh = VEHICLE_ICONS[m.vehicle_type] || VEHICLE_ICONS.Car;
          const isPrimaryLeader = m.user_id === trip.leader_id;
          const roleKey = normalizeRole(m.role, isPrimaryLeader);
          const roleCfg = ROLE_CONFIG[roleKey] || ROLE_CONFIG.MEMBER;
          const RoleIcon = roleCfg.icon;
          const isNotGoing = m.status === "not_going";
          const canManage =
            isLeader && m.user_id !== currentUserId && !isPrimaryLeader;

          return (
            <Card
              key={m.user_id}
              className={`p-4 border shadow-none transition-colors group border-neutral-200 hover:border-neutral-400 dark:border-neutral-800 ${isNotGoing ? "opacity-60" : ""
                }`}
              data-testid={`member-${m.user_id}`}
            >
              <div className="flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={m.picture} />
                  <AvatarFallback className="bg-[#002FA7] text-white text-xs">
                    {(m.name || "U").charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate flex items-center gap-1.5 flex-wrap">
                    <span>{m.name}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${roleCfg.bg} ${roleCfg.text} ${roleCfg.border}`}
                    >
                      <RoleIcon className="w-3 h-3" />
                      {roleCfg.label}
                    </span>
                    <Veh className="w-3 h-3 text-muted-foreground" />
                    {isNotGoing && (
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#FF3B30]/10 text-[#FF3B30] rounded font-bold">
                        Not going
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {isNotGoing ? (
                      "Sitting this one out"
                    ) : (
                      <>
                        {m.status === "delayed" && (
                          <span className="text-[#FF3B30]">Delayed · </span>
                        )}
                        {m.status === "arrived" && (
                          <span className="text-[#34C759]">Arrived · </span>
                        )}
                        {m.distance_remaining != null
                          ? `${m.distance_remaining} km · `
                          : ""}
                        {m.eta_minutes != null
                          ? `ETA ${m.eta_minutes}m`
                          : m.location
                            ? ""
                            : "No signal"}
                      </>
                    )}
                  </div>
                </div>

                {canManage && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        data-testid={`manage-member-${m.user_id}-btn`}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        disabled={roleUpdating}
                        onClick={() =>
                          handleRoleChange(
                            m,
                            roleKey === "CO_ORGANIZER"
                              ? "MEMBER"
                              : "CO_ORGANIZER",
                          )
                        }
                      >
                        <Shield className="w-4 h-4 mr-2 text-indigo-500" />
                        {roleKey === "CO_ORGANIZER"
                          ? "Demote to Member"
                          : "Make Co-Organizer"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={roleUpdating}
                        onClick={() =>
                          handleRoleChange(
                            m,
                            roleKey === "DRIVER" ? "MEMBER" : "DRIVER",
                          )
                        }
                      >
                        <Car className="w-4 h-4 mr-2 text-emerald-500" />
                        {roleKey === "DRIVER"
                          ? "Set as Normal Member"
                          : "Assign as Driver"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setTransferTarget(m)}
                        className="text-amber-600 focus:text-amber-700"
                      >
                        <Crown className="w-4 h-4 mr-2 text-amber-500" />
                        Transfer Leadership
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setRemoveTarget(m)}
                        className="text-[#FF3B30] focus:text-[#FF3B30]"
                      >
                        <UserMinus className="w-4 h-4 mr-2" />
                        Remove Member
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Remove Member Dialog */}
      <Dialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight">
              Remove member?
            </DialogTitle>
            <DialogDescription>
              {removeTarget?.name} will be removed from{" "}
              <span className="font-semibold">{trip.name}</span>, lose access to
              live tracking, and get a notification.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2">
            <Button
              variant="outline"
              onClick={() => setRemoveTarget(null)}
              data-testid="cancel-remove-btn"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmRemove}
              disabled={removing}
              className="bg-[#FF3B30] hover:bg-[#cc2e25] text-white"
              data-testid="confirm-remove-btn"
            >
              {removing
                ? "Removing…"
                : `Remove ${removeTarget?.name?.split(" ")[0] || "member"}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Ownership Dialog */}
      <Dialog
        open={!!transferTarget}
        onOpenChange={(o) => !o && setTransferTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" /> Transfer Leadership?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to make{" "}
              <span className="font-semibold text-foreground">
                {transferTarget?.name}
              </span>{" "}
              the primary organizer of{" "}
              <span className="font-semibold text-foreground">{trip.name}</span>
              ? You will become a Co-Organizer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={() => setTransferTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmTransfer}
              disabled={transferring}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {transferring ? "Transferring…" : "Confirm Transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
