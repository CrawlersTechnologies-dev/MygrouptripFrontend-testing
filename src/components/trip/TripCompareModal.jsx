import React from "react";
import { AppLink as Link } from "@/components/AppRouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  X,
  Calendar,
  MapPin,
  Users,
  ShieldCheck,
  Check,
  Eye,
  MessageCircle,
  Clock,
  Car,
  Layers,
} from "lucide-react";
import { getFallbackTripImage } from "@/services/marketplace/trips.service";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { formatClockTime12h, getPublicTripUrl, cn } from "@/lib/utils";
import { AgencyAvatar } from "@/components/agency/AgencyBadge";

function formatHumanDate(travelDate, travelTime) {
  if (!travelDate) return "Flexible Date";
  try {
    const d = new Date(travelDate);
    if (isNaN(d.getTime())) return travelDate;
    const formatted = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return travelTime ? `${formatted} · ${formatClockTime12h(travelTime)}` : formatted;
  } catch {
    return travelDate;
  }
}

export default function TripCompareModal({
  isOpen,
  onClose,
  trips = [],
  onRemoveTrip,
  onContactAgency,
}) {
  if (!isOpen || trips.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[96vw] max-w-5xl md:max-w-5xl lg:max-w-6xl max-h-[92vh] overflow-hidden flex flex-col p-0 rounded-3xl border border-border bg-card shadow-2xl">
        <DialogHeader className="p-5 sm:p-6 border-b border-border/60 bg-muted/20 shrink-0">
          <div className="flex items-center justify-between">
            <div className="space-y-1 flex items-start flex-col justify-between">
              <div className="flex items-center justify-center gap-2">
                <span className="p-1.5 rounded-xl bg-primary/10 text-primary">
                  <Layers className="w-5 h-5" />
                </span>
                <DialogTitle className="text-[14px] sm:text-2xl font-black font-display text-foreground">
                  Compare Agency Trips
                </DialogTitle>
                <Badge variant="secondary" className="hidden md:block rounded-full text-xs font-bold px-2.5">
                  {trips.length} Selected
                </Badge>
              </div>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                Compare itineraries, pricing, and inclusions side-by-side to choose the best package.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Comparison Grid Scroll Container */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-1 md:p-4 sm:p-6 [scrollbar-width:thin]">
          <div
            className={cn(
              "grid gap-[0.25rem] md:gap-5",
              trips.length === 1
                ? "grid-cols-1 max-w-md mx-auto"
                : trips.length === 2
                  ? "grid-cols-2 sm:grid-cols-2 max-w-4xl mx-auto w-full md:min-w-[520px] sm:min-w-0"
                  : " grid-flow-col auto-cols-[calc((100vw-1.75rem)/2)] lg:grid-cols-3 md:min-w-[700px] lg:min-w-0"
            )}
          >
            {trips.map((trip) => {
              const tripId = trip.trip_id || trip.id;
              const title = trip.title || trip.name || "Agency Trip";
              const destination = trip.destination || trip.location || "India";
              const price = Number(trip.price_per_person || trip.unit_price || trip.price || 0);
              const originalPrice = Number(trip.original_price || trip.mrp || 0);
              // Offer price display toggle (code preserved; currently hidden per business request)
              const SHOW_OFFER_PRICE = false;
              const maxMembers = getSeatCapacity(trip);
              const memberCount = Number(trip.member_count ?? trip.booked_seats ?? 0);
              const spotsLeft = getSeatsLeft(trip);
              const isFewLeft = spotsLeft != null && spotsLeft <= 3;
              const seatsText = spotsLeft == null
                ? "Ask the agency"
                : maxMembers
                  ? `${spotsLeft} tickets available (${memberCount}/${maxMembers} booked)`
                  : `${spotsLeft} tickets available`;
              const agencyName = trip.agency_name || trip.host_display_name || "Tour Operator";
              const agencyLogo = trip.operator_logo || trip.host_avatar || trip.agency_logo;
              const fallback = getFallbackTripImage(destination, title);
              const coverImg = trip.cover_url || trip.cover_image || trip.cover || trip.image_url || fallback;
              const duration = trip.duration || (trip.duration_days ? `${trip.duration_days}D / ${trip.duration_days - 1}N` : null);
              const vehicle = trip.vehicle_type || trip.category || "Standard Transport";

              return (
                <React.Fragment key={tripId}>
                  {/* mobile comparision  */}
                  <div className="md:hidden border flex flex-col justify-start items-start relative overflow-hidden rounded-sm p-1">
                    {trips.length > 1 && onRemoveTrip && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrip(tripId)}
                        className="absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full bg-background/90 hover:bg-destructive hover:text-destructive-foreground border border-border shadow-xs flex items-center justify-center transition-all cursor-pointer"
                        title="Remove from comparison"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {/* mobile trip header image */}
                    <div className="w-full flex justify-center items-start flex-col gap-[0.75rem] ">
                      <div className="relative w-full aspect-16/10 rounded-xl overflow-hidden bg-muted h-[7rem]">
                        <img
                          src={coverImg}
                          alt={title}
                          onError={(e) => { e.currentTarget.src = fallback; }}
                          className="w-full h-full object-cover"
                        />
                        <div className=" absolute bottom-2 left-5 px-[0.25rem] rounded-md bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 text-primary" />
                          <span className=" break-all whitespace-normal"> {destination}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-[0.25rem]">
                        <AgencyAvatar name={agencyName} logo={agencyLogo} size="xs" />
                        <span className="text-[8px] font-bold text-foreground truncate flex items-start gap-1">
                          {/* {agencyName} */}
                          <span className=" break-all whitespace-normal"> {agencyName}</span>

                          <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 inline" />
                        </span>
                      </div>

                      <div className="inline-flex items-center rounded-md border border-[#d6b77c]/50 bg-[#f8f3e8] px-2.5 py-1 shadow-sm">
                        <span className="font-display text-[10px] font-medium tracking-wide text-[#8b6b3f]">
                          {title}
                        </span>
                      </div>
                    </div>
                    {/* mobile price */}
                    <div className="w-full pt-1 border-t border-border/60">
                      <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                        Price Per Person
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-[12px] font-black text-emerald-600 dark:text-emerald-400 font-display">
                          {price > 0 ? `₹${price.toLocaleString()}` : "Contact for price"}
                        </span>
                        {/* Offer price section (hidden, code preserved) */}
                        {SHOW_OFFER_PRICE && originalPrice > price && (
                          <span className="text-[10px] text-muted-foreground line-through">
                            ₹{originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* departure date mobile */}
                    <div className="w-full pt-1 border-t border-border/60 space-y-2 text-xs">
                      <div>
                        <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Departure Date
                        </span>
                        <div className="flex items-center gap-1.5 font-bold text-foreground mt-0.5">
                          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-[10px]">{formatHumanDate(trip.travel_date || trip.start_date, trip.travel_time)}</span>
                        </div>
                      </div>

                      {duration && (
                        <div>
                          <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                            Duration
                          </span>
                          <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span className="text-[10px]">{duration}</span>
                          </div>
                        </div>
                      )}

                      <div>
                        <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Seat Availability
                        </span>
                        <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5">
                          <Users className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className={cn("text-[9px]", isFewLeft && "text-amber-600 dark:text-amber-400 font-bold")}>
                            {seatsText}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Transport
                        </span>
                        <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5 capitalize">
                          <Car className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-[10px]">{vehicle}</span>
                        </div>
                      </div>
                    </div>
                    {/* mobile inclusion */}
                    <div className="pt-2 border-t border-border/60 flex-1 space-y-1.5">
                      <span className="text-[8px] uppercase font-bold tracking-wider text-muted-foreground block">
                        Inclusions
                      </span>
                      {Array.isArray(trip.inclusions) && trip.inclusions.length > 0 ? (
                        <div className="space-y-1">
                          {trip.inclusions.slice(0, 4).map((inc, i) => (
                            <div key={i} className="flex items-start gap-1.5 text-[10px] text-muted-foreground">
                              <Check className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="">{typeof inc === "string" ? inc : inc.title || inc.name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-muted-foreground italic">Standard package inclusions</span>
                      )}
                    </div>
                    {/*mobile actions  */}
                    <div className="pt-2 border-t border-border/60 space-y-2 w-full ">
                      <Link
                        to={getPublicTripUrl(trip)}
                        onClick={onClose}
                        className="block w-full"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full rounded-xl font-bold text-xs h-8 gap-1.5 border-border hover:bg-secondary cursor-pointer"
                        >
                          <Eye className="w-2.5 h-2.5 text-primary" /> View Details
                        </Button>
                      </Link>

                      {onContactAgency && (
                        <Button
                          size="sm"
                          onClick={() => {
                            onClose();
                            onContactAgency(trip);
                          }}
                          className="w-full rounded-xl font-bold text-xs h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs"
                        >
                          <MessageCircle className="w-2.5 h-2.5" /> Contact Agency
                        </Button>
                      )}
                    </div>
                  </div>
                  {/*   ....................................... */}
                  <div
                    key={tripId}
                    className="hidden md:flex flex-col rounded-2xl border border-border bg-background p-4 space-y-4 relative group"
                  >
                    {/* Remove CTA */}
                    {trips.length > 1 && onRemoveTrip && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrip(tripId)}
                        className="absolute top-6 right-6 z-10 w-7 h-7 rounded-full bg-background/90 hover:bg-destructive hover:text-destructive-foreground border border-border shadow-xs flex items-center justify-center transition-all cursor-pointer"
                        title="Remove from comparison"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Trip Card Header */}
                    <div className="space-y-3">
                      <div className="aspect-16/10 rounded-xl overflow-hidden relative bg-muted">
                        <img
                          src={coverImg}
                          alt={title}
                          onError={(e) => { e.currentTarget.src = fallback; }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 text-primary" /> {destination}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <AgencyAvatar name={agencyName} logo={agencyLogo} size="xs" />
                        <span className="text-xs font-bold text-foreground truncate flex items-center gap-1">
                          {agencyName}
                          <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 inline" />
                        </span>
                      </div>

                      <h4 className="font-display font-black text-sm text-foreground line-clamp-2 leading-snug">
                        {title}
                      </h4>
                    </div>

                    {/* Section 1: Pricing */}
                    <div className="pt-3 border-t border-border/60">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                        Price Per Person
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-display">
                          {price > 0 ? `₹${price.toLocaleString()}` : "Contact for price"}
                        </span>
                        {/* Offer price section (hidden, code preserved) */}
                        {SHOW_OFFER_PRICE && originalPrice > price && (
                          <span className="text-xs text-muted-foreground line-through">
                            ₹{originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Section 2: Departure & Schedule */}
                    <div className="pt-3 border-t border-border/60 space-y-2 text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Departure Date
                        </span>
                        <div className="flex items-center gap-1.5 font-bold text-foreground mt-0.5">
                          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{formatHumanDate(trip.travel_date || trip.start_date, trip.travel_time)}</span>
                        </div>
                      </div>

                      {duration && (
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                            Duration
                          </span>
                          <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{duration}</span>
                          </div>
                        </div>
                      )}

                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Seat Availability
                        </span>
                        <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5">
                          <Users className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className={isFewLeft ? "text-amber-600 dark:text-amber-400 font-bold" : ""}>
                            {seatsText}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Transport
                        </span>
                        <div className="flex items-center gap-1.5 font-semibold text-foreground mt-0.5 capitalize">
                          <Car className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{vehicle}</span>
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Inclusions */}
                    <div className="pt-3 border-t border-border/60 flex-1 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                        Inclusions
                      </span>
                      {Array.isArray(trip.inclusions) && trip.inclusions.length > 0 ? (
                        <div className="space-y-1">
                          {trip.inclusions.slice(0, 4).map((inc, i) => (
                            <div key={i} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                              <Check className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{typeof inc === "string" ? inc : inc.title || inc.name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Standard package inclusions</span>
                      )}
                    </div>

                    {/* Section 4: Actions */}
                    <div className="pt-3 border-t border-border/60 space-y-2">
                      <Link
                        to={getPublicTripUrl(trip)}
                        onClick={onClose}
                        className="block w-full"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full rounded-xl font-bold text-xs h-9 gap-1.5 border-border hover:bg-secondary cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-primary" /> View Details
                        </Button>
                      </Link>

                      {onContactAgency && (
                        <Button
                          size="sm"
                          onClick={() => {
                            onClose();
                            onContactAgency(trip);
                          }}
                          className="w-full rounded-xl font-bold text-xs h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Contact Agency
                        </Button>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border/60 bg-muted/20 flex items-center justify-between">
          <span className="text-[9px] md:text-xs text-muted-foreground">
            Contact organizers directly with any questions regarding custom pricing or itineraries.
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground bg-red-500 text-white"
          >
            Close Comparison
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
