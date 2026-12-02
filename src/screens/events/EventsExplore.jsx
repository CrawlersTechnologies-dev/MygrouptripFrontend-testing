import { getEventBookingState } from "@/lib/paymentConfirmation";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AppLink } from "@/components/AppRouter";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import { useAuth } from "@/contexts/AuthContext";
import { getExploreEvents, getHostProfile } from "@/lib/api";
import useEventInventorySocket from "@/hooks/useEventInventorySocket";
import { formatEventStartTime } from "@/utils/eventTimeUtils";
import SEOHead from "@/components/SEOHead";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { HostProfileModal } from "@/components/events/HostProfileModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Calendar,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  PlusCircle,
  SlidersHorizontal,
  Compass,
  Star,
  Users,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  Check,
  CheckCircle2,
} from "lucide-react";

import { PREDEFINED_CATEGORIES } from "@/constants/eventCategories";
import { CategoryBadge } from "@/components/events/CategoryBadge";

const SORT_OPTIONS = [
  { id: "nearest", label: "Nearest First", icon: MapPin },
  { id: "popular", label: "Most Popular", icon: Flame },
  { id: "price_asc", label: "Price: Low to High", icon: ArrowUpRight },
  { id: "price_desc", label: "Price: High to Low", icon: ArrowDownRight },
  { id: "most_booked", label: "Seats Selling Fast", icon: Ticket },
];

/**
 * `withSEO` is passed `false` by the App Router route that owns this page's head.
 * `SEOHead` writes through react-helmet-async *after* hydration, which would
 * overwrite the tags `generateMetadata` already emitted in the server HTML. The
 * default keeps the original behaviour for any remaining SPA caller.
 */
export default function EventsExplore({ withSEO = true } = {}) {
  const { user } = useAuth();
  const { location } = useSmartLocation();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [eventType, setEventType] = useState("all"); // 'all' | 'free' | 'paid'
  const [locationFilter, setLocationFilter] = useState("anywhere");
  const [sortBy, setSortBy] = useState("nearest");
  const [sortOpen, setSortOpen] = useState(false);
  const [hostProfile, setHostProfile] = useState(null);
  const [openHostModal, setOpenHostModal] = useState(false);
  const [selectedHostId, setSelectedHostId] = useState(null);
  const [showPublicHostModal, setShowPublicHostModal] = useState(false);

  const fetchHostProfile = async () => {
    if (!user) {
      setHostProfile(null);
      return;
    }
    try {
      const hp = await getHostProfile();
      setHostProfile(hp);
    } catch {
      // Unauthenticated or no profile
    }
  };

  useEffect(() => {
    if (user) {
      fetchHostProfile();
    } else {
      setHostProfile(null);
    }
  }, [user]);

  useEventInventorySocket(
    "all",
    (payload) => {
      if (payload && payload.event_id) {
        setEvents((prevEvents) =>
          prevEvents.map((evt) => {
            if (evt.event_id === payload.event_id) {
              const updatedTypes = Array.isArray(payload.ticket_types)
                ? evt.ticket_types?.map((t) => {
                  const match = payload.ticket_types.find((item) => item.ticket_type_id === t.ticket_type_id);
                  if (match) {
                    return {
                      ...t,
                      quantity: match.quantity,
                      quantity_sold: match.quantity_sold,
                    };
                  }
                  return t;
                }) || payload.ticket_types
                : evt.ticket_types;

              const totalAvail = payload.total_available ?? updatedTypes?.reduce((acc, t) => acc + Math.max(0, (t.quantity || 0) - (t.quantity_sold || 0)), 0);

              return {
                ...evt,
                ...payload,
                allow_booking: payload.allow_booking !== undefined ? payload.allow_booking : evt.allow_booking,
                status: payload.status !== undefined ? payload.status : evt.status,
                ticket_types: updatedTypes,
                seats_remaining: totalAvail,
              };
            }
            return evt;
          })
        );
      }
    },
    true
  );

  const activeSort = SORT_OPTIONS.find((s) => s.id === sortBy) || SORT_OPTIONS[0];
  const ActiveSortIcon = activeSort.icon;

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = {
        search: search.trim() || undefined,
        category: category !== "all" ? category : undefined,
        event_type: eventType !== "all" ? eventType : undefined,
        user_lat: location?.latitude,
        user_lng: location?.longitude,
        sort_by: sortBy,
      };

      if (locationFilter === "near_you") {
        params.user_lat = location?.latitude;
        params.user_lng = location?.longitude;
      } else if (locationFilter === "city" && location?.city) {
        params.city = location.city;
      }

      const data = await getExploreEvents(params);
      // The API returns an array; tolerate { events } / { items } and never crash on an unexpected body.
      setEvents(Array.isArray(data) ? data : Array.isArray(data?.events) ? data.events : Array.isArray(data?.items) ? data.items : []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [search, category, eventType, locationFilter, sortBy]);

  const exploreSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": "https://www.mygrouptrip.in/events#breadcrumbs",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.mygrouptrip.in/" },
          { "@type": "ListItem", "position": 2, "name": "Events", "item": "https://www.mygrouptrip.in/events" }
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": "https://www.mygrouptrip.in/events#webpage",
        "url": "https://www.mygrouptrip.in/events",
        "name": "Explore Group Travel & Road Trip Events — MyGroupTrip",
        "description": "Discover curated group road trips, bike convoys, trekking expeditions, and community travel events.",
        "isPartOf": { "@id": "https://www.mygrouptrip.in/#website" }
      }
    ]
  };

  return (
    <div className="min-h-screen bg-white pb-20 text-slate-900">
      {withSEO && (
        <SEOHead
          title="Explore Group Travel & Road Trip Events"
          description="Discover curated group road trips, bike convoys, trekking expeditions, and community travel events on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/events"
          schema={exploreSchema}
        />
      )}
      {/* Header band (Option B) */}
      <section className="border-b border-slate-200 bg-[#FFF8EC]">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1 text-[13px] font-semibold text-slate-500">
            <AppLink to="/" className="hover:text-slate-900">Home</AppLink>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-slate-800" aria-current="page">Events</span>
          </nav>
          <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[38px]">Events</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-slate-600 sm:text-base">
            Festivals, meetups, rides and treks near {location?.city || "you"}. See the host, exact date, price and venue before you book.
          </p>
          <span className="mt-5 block h-1 w-16 rounded-full bg-amber-500" aria-hidden="true" />
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Search Bar & Primary Filters */}
        <div className="flex flex-col md:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by event title, category, venue or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 rounded-2xl border-slate-200 bg-white pl-10 text-base shadow-[0_10px_30px_rgba(15,23,42,0.06)]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            {/* Free vs Paid Toggle */}
            <div className="flex rounded-xl bg-muted/60 p-1 border border-border/60 text-xs font-semibold">
              <button
                onClick={() => setEventType("all")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${eventType === "all" ? "bg-card shadow text-foreground" : "text-muted-foreground"}`}
              >
                All
              </button>
              <button
                onClick={() => setEventType("free")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${eventType === "free" ? "bg-card shadow text-primary font-bold" : "text-muted-foreground"}`}
              >
                Free
              </button>
              <button
                onClick={() => setEventType("paid")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${eventType === "paid" ? "bg-card shadow text-foreground" : "text-muted-foreground"}`}
              >
                Paid
              </button>
            </div>

            {/* Custom Lucide Icon Sort Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSortOpen(!sortOpen)}
                className="h-11 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors flex items-center gap-2"
              >
                <ActiveSortIcon className="w-4 h-4 text-primary" />
                <span>{activeSort.label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-1" />
              </button>

              {sortOpen && (
                <div className="absolute right-0 top-12 w-48 rounded-2xl bg-card border border-border/80 shadow-xl py-1.5 z-30 space-y-0.5">
                  {SORT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const isSelected = opt.id === sortBy;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSortBy(opt.id);
                          setSortOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors ${isSelected ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted/50"
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-primary" />
                          <span>{opt.label}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {PREDEFINED_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-all duration-200 ${category === cat.id
                  ? "bg-slate-900 text-white shadow-md"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                  }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Event Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="p-4 space-y-3 rounded-2xl border border-border">
                <Skeleton className="w-full h-44 rounded-xl" />
                <Skeleton className="w-2/3 h-5 rounded" />
                <Skeleton className="w-1/2 h-4 rounded" />
              </Card>
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((evt) => (
              <Card
                key={evt.event_id}
                className="group flex flex-col justify-between overflow-hidden rounded-[20px] border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)]"
              >
                <div>
                  {/* 16:9 Thumbnail Header */}
                  <div className="relative aspect-[16/9] w-full bg-muted overflow-hidden">
                    {evt.cover_thumbnail ? (
                      <img
                        src={evt.cover_thumbnail}
                        alt={evt.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent flex items-center justify-center">
                        <Compass className="w-12 h-12 text-primary/40" />
                      </div>
                    )}

                    {/* Price Badge */}
                    <div className="absolute top-3 left-3">
                      <Badge className={`backdrop-blur-md border-none font-bold text-xs px-2.5 py-1 ${evt.event_type === 'paid' ? 'bg-amber-500/90 text-white' : 'bg-black/70 text-white'}`}>
                        {evt.price_label || (evt.event_type === 'paid' ? 'Paid' : 'FREE')}
                      </Badge>
                    </div>

                    {/* Distance or Booked Badge */}
                    {evt.my_booking && getEventBookingState(evt.my_booking) === "confirmed" ? (
                      <div className="absolute top-3 right-3">
                        <Badge className="bg-emerald-600 text-white border-none font-bold text-xs px-2.5 py-1 flex items-center gap-1 shadow-md">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {evt.my_booking?.ticket_count || 1} {(evt.my_booking?.ticket_count || 1) > 1 ? "Tickets" : "Ticket"} Booked
                        </Badge>
                      </div>
                    ) : evt.distance_label ? (
                      <div className="absolute top-3 right-3">
                        <Badge className="bg-black/70 backdrop-blur-md text-white border-none font-medium text-[11px] px-2 py-0.5">
                          {evt.distance_label}
                        </Badge>
                      </div>
                    ) : null}

                    {/* Category Tag */}
                    <div className="absolute bottom-3 left-3">
                      <CategoryBadge category={evt.category} />
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-2.5">
                    <h3 className="line-clamp-2 text-[17px] font-extrabold leading-snug transition-colors group-hover:text-[#E8481C]">
                      {evt.title}
                    </h3>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5 text-foreground font-semibold">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{evt.venue_name || evt.city || "Online Meetup"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatEventStartTime(evt.start_date, evt.start_time, evt.end_date)}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground font-medium flex items-center gap-1">
                        <Ticket className="w-3.5 h-3.5 text-amber-500" />
                        {(() => {
                          if (evt.allow_booking === false || evt.status === "booking_closed") {
                            return "Booking Closed 🔵";
                          }
                          const avail = evt.seats_remaining ?? (evt.ticket_types?.length > 0 ? evt.ticket_types.reduce((acc, t) => acc + Math.max(0, (t.quantity || 0) - (t.quantity_sold || 0)), 0) : evt.max_participants);
                          if (avail <= 0) return "Sold Out 🚫";
                          return avail != null ? `${avail} Seats Available` : "Passes Available";
                        })()}
                      </span>
                      <span className="font-extrabold text-foreground">
                        {(() => {
                          if (evt.event_type === "free") return "FREE";
                          const paidPrices = evt.ticket_types?.map(t => Number(t.price)).filter(p => p > 0) || [];
                          const minPrice = paidPrices.length > 0 ? Math.min(...paidPrices) : Number(evt.min_price || 0);
                          return minPrice > 0 ? `₹${minPrice} onwards` : "Paid";
                        })()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Info & Action */}
                <div className="px-4 pb-4 pt-2 border-t border-border/40 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedHostId(evt.host_id);
                      setShowPublicHostModal(true);
                    }}
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer group/host text-left max-w-[45%]"
                  >
                    <div className="w-6 h-6 rounded-full bg-emerald-600/10 text-emerald-600 flex items-center justify-center font-bold text-[10px] border border-emerald-500/20 group-hover/host:border-emerald-600 shrink-0">
                      {evt.host_name?.[0] || "H"}
                    </div>
                    <span className="truncate font-semibold group-hover/host:text-emerald-600 transition-colors text-[11px]">
                      {evt.host_name || "Event Host"}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link to={`/user/events/${evt.event_id}`}>
                      <Button size="sm" className="rounded-xl px-3.5 min-h-[34px] text-xs font-semibold bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all">
                        View Event <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-card border border-border/80 rounded-2xl space-y-3">
            <Compass className="w-12 h-12 text-muted-foreground/40 mx-auto" />
            <h3 className="text-base font-bold">No Events Found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No community events match your criteria. Try adjusting your search query or location filter.
            </p>
          </div>
        )}
      </div>

      {/* 1-Click Host Profile View Modal */}
      <HostProfileModal
        hostId={selectedHostId}
        isOpen={showPublicHostModal}
        onClose={() => setShowPublicHostModal(false)}
      />
    </div>
  );
}
