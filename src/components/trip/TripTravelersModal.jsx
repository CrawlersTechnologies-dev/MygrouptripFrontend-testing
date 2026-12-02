import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getTripMembers, formatApiError } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Search,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Car,
  ExternalLink,
  Crown,
  UserCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function TripTravelersModal({ trip, isOpen, onClose }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && trip?.trip_id) {
      fetchMembers();
    }
  }, [isOpen, trip?.trip_id]);

  const fetchMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getTripMembers(trip.trip_id);
      setMembers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(formatApiError(err?.response?.data?.detail) || "Failed to load travelers list.");
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = members.filter((m) => {
    const q = search.toLowerCase();
    return (
      (m.name && m.name.toLowerCase().includes(q)) ||
      (m.role && m.role.toLowerCase().includes(q)) ||
      (m.vehicle_type && m.vehicle_type.toLowerCase().includes(q))
    );
  });

  const goingCount = members.filter((m) => m.status !== "not_going").length;
  const notGoingCount = members.filter((m) => m.status === "not_going").length;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden rounded-3xl border border-border shadow-2xl bg-card max-h-[85vh] flex flex-col font-sans">
        {/* Header */}
        <div className="p-6 bg-muted/30 border-b border-border/60 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-primary text-primary-foreground text-[10px] font-bold py-0.5 px-2.5 rounded-full">
                  Booked Travelers
                </Badge>
                {trip?.vehicle_type && (
                  <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <Car className="w-3.5 h-3.5 text-primary" /> {trip.vehicle_type}
                  </span>
                )}
              </div>
              <DialogTitle className="font-display font-black text-xl sm:text-2xl text-foreground mt-1 tracking-tight">
                {trip?.name || "Trip Travelers"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                Departure: {trip?.travel_date || "Upcoming"} • {members.length} Confirmed {members.length === 1 ? "Traveler" : "Travelers"}
              </DialogDescription>
            </div>

            <Link to={`/user/trips/${trip?.trip_id}`}>
              <Button size="sm" className="rounded-xl font-bold text-xs h-9 px-3.5 bg-primary text-primary-foreground gap-1.5 shrink-0">
                <ExternalLink className="w-3.5 h-3.5" /> Open Workspace
              </Button>
            </Link>
          </div>

          {/* Quick Stats Strip */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="p-2.5 rounded-xl bg-card border border-border/70 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Total Booked</span>
              <span className="text-sm font-black text-foreground">{members.length}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border/70 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Going</span>
              <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{goingCount}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border/70 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Not Going</span>
              <span className="text-sm font-black text-muted-foreground">{notGoingCount}</span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-3 border-b border-border/40 bg-card">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search traveler by name, role, or transport..."
              className="pl-9 h-9.5 text-xs rounded-xl bg-muted/40 border-border"
            />
          </div>
        </div>

        {/* Travelers List Content */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          ) : error ? (
            <div className="p-8 text-center space-y-2 text-destructive">
              <AlertCircle className="w-8 h-8 mx-auto opacity-80" />
              <p className="text-xs font-bold">{error}</p>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-muted-foreground">
              <Users className="w-8 h-8 mx-auto opacity-50" />
              <p className="text-xs font-medium">
                {search ? "No travelers matched your search." : "No confirmed travelers yet on this trip."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredMembers.map((member, idx) => {
                const isLeader = member.role === "leader" || member.is_organizer || member.user_id === trip?.leader_id;
                const isNotGoing = member.status === "not_going";

                return (
                  <div
                    key={member.user_id || idx}
                    className="p-3.5 rounded-2xl border border-border/70 bg-card hover:bg-muted/30 transition-all flex items-center justify-between gap-3 shadow-2xs"
                  >
                    {/* Avatar & Name Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {member.picture ? (
                          <img
                            src={member.picture}
                            alt={member.name}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm ring-2 ring-primary/20">
                            {(member.name || "T")[0].toUpperCase()}
                          </div>
                        )}
                        {isLeader && (
                          <div className="absolute -top-1 -right-1 bg-amber-500 text-white rounded-full p-0.5 shadow-xs">
                            <Crown className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-foreground truncate">
                            {member.name || "Anonymous Traveler"}
                          </h4>
                          {isLeader && (
                            <Badge variant="outline" className="text-[10px] font-bold py-0 px-1.5 rounded-md border-amber-500/40 text-amber-600 bg-amber-500/10">
                              Organizer
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span>Joined: {member.joined_at ? new Date(member.joined_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "Confirmed"}</span>
                          {member.vehicle_type && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Car className="w-3 h-3" /> {member.vehicle_type}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Status Badges */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isNotGoing ? (
                        <Badge variant="outline" className="border-destructive/30 text-destructive text-[10px] font-bold py-0.5 px-2 rounded-full">
                          Not Going
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-600 text-white text-[10px] font-bold py-0.5 px-2 rounded-full gap-1 shadow-2xs">
                          <CheckCircle2 className="w-3 h-3" /> Confirmed
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
