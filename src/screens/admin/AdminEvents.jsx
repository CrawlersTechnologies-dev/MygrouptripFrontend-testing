import React, { useState, useEffect } from "react";
import { getAdminEvents, updateAdminEventStatus, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Calendar, Search, Star, EyeOff, CheckCircle2 } from "lucide-react";

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("all");

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setLoadError("");
      const data = await getAdminEvents({ search: search.trim() || undefined, visibility: visibilityFilter });
      setEvents(data || []);
    } catch (err) {
      setEvents([]);
      setLoadError(formatApiError(err) || "Failed to load events for moderation");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [visibilityFilter]);

  const handleToggleStatus = async (eventId, newVisibility, isFeatured) => {
    try {
      await updateAdminEventStatus(eventId, { visibility: newVisibility, is_featured: isFeatured });
      toast.success("Event status updated successfully");
      fetchEvents();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to update event status");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight flex items-center gap-2 text-foreground">
            <Calendar className="w-6 h-6 text-primary" /> Events Moderation Control
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">
            Platform event moderation, publication approvals, featuring community events, and compliance.
          </p>
        </div>
      </div>

      {/* Search & Visibility Filters */}
      <Card className="p-4 rounded-2xl border border-border bg-card flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search by event title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchEvents()}
            className="pl-9 h-10 text-xs rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {["all", "public", "pending", "private"].map((v) => (
            <Button
              key={v}
              size="sm"
              variant={visibilityFilter === v ? "default" : "outline"}
              onClick={() => setVisibilityFilter(v)}
              className="rounded-xl text-xs font-bold capitalize flex-1 md:flex-initial"
            >
              {v}
            </Button>
          ))}
        </div>
      </Card>

      {/* Events Grid */}
      {loadError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-2">
          <p className="text-sm font-bold text-foreground">Could not load events</p>
          <p className="text-xs text-muted-foreground">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => fetchEvents()} className="font-semibold">
            Retry
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground md:col-span-2">Loading events directory...</div>
        ) : loadError ? null : events.length === 0 ? (
          <Card className="p-12 text-center text-xs text-muted-foreground rounded-2xl border-dashed md:col-span-2">
            No events found matching criteria.
          </Card>
        ) : (
          events.map((evt) => {
            const currentPrice = evt.ticket_price || 0;
            const isFree = currentPrice === 0 || evt.is_free;

            return (
              <Card key={evt.event_id} className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-primary/10 text-primary border-none text-[10px] font-bold">{evt.category || "General"}</Badge>
                      <Badge variant="outline" className="text-[10px] font-bold capitalize">{evt.visibility}</Badge>
                      <Badge
                        className={`text-[10px] font-extrabold px-2 py-0.5 ${isFree ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" : "bg-purple-500/15 text-purple-600 border-purple-500/30"
                          }`}
                      >
                        {isFree ? "🎟 FREE EVENT" : `₹${currentPrice} / ticket`}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-sm text-foreground line-clamp-1">{evt.title}</h3>
                    <div className="text-[11px] text-muted-foreground">Host: <strong className="text-foreground">{evt.host?.name || evt.host?.display_name || "Verified Host"}</strong> ({evt.host?.email || ""})</div>
                  </div>

                  {evt.is_featured && (
                    <Badge className="bg-amber-500 text-black text-[10px] font-bold gap-1 shrink-0">
                      <Star className="w-3 h-3 fill-black" /> Featured
                    </Badge>
                  )}
                </div>

                <div className="text-xs text-muted-foreground flex justify-between border-t border-b border-border/60 py-2">
                  <span>Date: <strong className="text-foreground">{evt.start_date}</strong></span>
                  <span>Venue: <strong className="text-foreground">{evt.city || "Online"}</strong></span>
                  <span>Bookings: <strong className="text-foreground">{evt._count?.bookings || 0}</strong></span>
                </div>

                {/* Moderation Action Toolbar */}
                <div className="flex items-center justify-end gap-2 pt-1 text-xs">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleStatus(evt.event_id, evt.visibility, !evt.is_featured)}
                    className="rounded-xl text-[11px] h-8 gap-1.5 font-bold"
                  >
                    <Star className={`w-3.5 h-3.5 ${evt.is_featured ? "fill-amber-500 text-amber-500" : ""}`} />
                    {evt.is_featured ? "Unfeature" : "Feature"}
                  </Button>

                  {evt.visibility === "public" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleStatus(evt.event_id, "private", evt.is_featured)}
                      className="rounded-xl text-[11px] h-8 text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5 font-bold"
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Unpublish
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleToggleStatus(evt.event_id, "public", evt.is_featured)}
                      className="rounded-xl text-[11px] h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Publish
                    </Button>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
