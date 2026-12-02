import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPublicHostProfile } from "@/lib/api";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  User,
  Calendar,
  Star,
  MapPin,
  Loader2,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

export function HostProfileModal({ hostId, isOpen, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && hostId) {
      (async () => {
        try {
          setLoading(true);
          const data = await getPublicHostProfile(hostId);
          setProfile(data);
        } catch {
          toast.error("Failed to load host profile");
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [isOpen, hostId]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg rounded-2xl p-0 overflow-hidden border border-border">
        {loading ? (
          <div className="p-12 text-center space-y-3 bg-card min-h-[300px] flex flex-col items-center justify-center">
            <Loader2 className="w-9 h-9 text-emerald-600 animate-spin mx-auto" />
            <p className="text-xs font-extrabold text-foreground tracking-wide">Fetching Host Profile & Events...</p>
          </div>
        ) : profile ? (
          <div className="space-y-0">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 p-6 text-white space-y-3 relative">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border-2 border-white/40 overflow-hidden flex items-center justify-center shrink-0">
                  {profile.picture ? (
                    <img src={profile.picture} alt={profile.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-white" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold font-display leading-tight">{profile.name}</h2>
                    {profile.is_verified && (
                      <Badge className="bg-white text-emerald-700 font-extrabold text-[10px] px-2 py-0.5 flex items-center gap-1 shadow-sm">
                        <ShieldCheck className="w-3 h-3 text-emerald-600 fill-emerald-600" /> Verified Host
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-white/80 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-white/90" /> {profile.city || "India"} {profile.state ? `, ${profile.state}` : ""}
                  </p>
                </div>
              </div>

              {profile.bio && (
                <p className="text-xs text-white/90 leading-relaxed font-sans pt-1 border-t border-white/20 line-clamp-2">
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Content Body */}
            <div className="p-5 space-y-4 bg-card">
              {/* Quick Stats Grid */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">Events</div>
                  <div className="font-extrabold text-base text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {profile.total_events || 0}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">Attendees</div>
                  <div className="font-extrabold text-base text-blue-700 dark:text-blue-400 mt-0.5">
                    {profile.total_attendees || 0}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">Rating</div>
                  <div className="font-extrabold text-base text-amber-600 mt-0.5 flex items-center justify-center gap-1">
                    {Number(profile.rating_avg) > 0 ? (
                      <>
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {Number(profile.rating_avg).toFixed(1)}
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-muted-foreground">No ratings yet</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Public Events Hosted by this Host */}
              <div className="space-y-2.5 pt-1">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                  <span>Events by {profile.name}</span>
                  <Badge variant="outline" className="text-[10px]">{profile.public_events?.length || 0} Public</Badge>
                </h3>

                {profile.public_events?.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground bg-muted/20 rounded-xl">
                    No active public events hosted right now.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {profile.public_events?.map((evt) => (
                      <Link
                        key={evt.event_id}
                        to={`/user/events/${evt.event_id}`}
                        onClick={onClose}
                        className="block group"
                      >
                        <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5 truncate">
                            <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0 border border-border/50">
                              {evt.cover_thumbnail ? (
                                <img src={evt.cover_thumbnail} alt={evt.title} className="w-full h-full object-cover" />
                              ) : (
                                <Calendar className="w-5 h-5 text-primary m-2" />
                              )}
                            </div>
                            <div className="truncate">
                              <h4 className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                {evt.title}
                              </h4>
                              <p className="text-[11px] text-muted-foreground flex items-center gap-2">
                                <span>📅 {evt.start_date}</span>
                                <span>• 📍 {evt.city || "Venue"}</span>
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 ml-2" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
