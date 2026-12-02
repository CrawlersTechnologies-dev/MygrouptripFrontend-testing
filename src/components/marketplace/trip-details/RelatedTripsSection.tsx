import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AppLink as Link } from "@/components/AppRouter";
import { MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  getFallbackTripImage,
  tripsService,
} from "@/services/marketplace/trips.service";
import { getOperatorPublicSlug, getPublicTripUrl } from "@/lib/utils";
import { isCommunityTrip } from "@/lib/tripClassification";
import { isActiveDeparture } from "@/lib/tripLifecycle";
import { MarketplaceTrip } from "@/types/marketplace";

interface RelatedTripsSectionProps {
  trips?: MarketplaceTrip[];
  currentTripId: string;
  operatorName?: string;
  operatorSlug?: string;
  hostProfileId?: string;
  isLoading?: boolean;
}

export const RelatedTripsSection: React.FC<RelatedTripsSectionProps> = ({
  trips = [],
  currentTripId,
  operatorName = "Tour Operator",
  operatorSlug,
  hostProfileId,
  isLoading = false,
}) => {
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const [items, setItems] = useState<MarketplaceTrip[]>(trips);
  const [isInternalLoading, setIsInternalLoading] = useState<boolean>(
    !trips || trips.length === 0,
  );

  useEffect(() => {
    if (trips && trips.length > 0) {
      setItems(trips);
      setIsInternalLoading(false);
    } else {
      let isMounted = true;
      setIsInternalLoading(true);
      tripsService.fetchTourOperatorTrips().then((list) => {
        if (isMounted) {
          if (Array.isArray(list) && list.length > 0) {
            setItems(list);
          }
          setIsInternalLoading(false);
        }
      });
      return () => {
        isMounted = false;
      };
    }
  }, [trips]);

  const loading = isLoading || isInternalLoading;

  // Loading skeleton state
  if (loading && items.length === 0) {
    return (
      <Card className="p-6 rounded-[24px] border border-slate-200 bg-white shadow-xs space-y-4 animate-pulse">
        <div className="h-4 bg-muted/60 rounded-md w-1/2" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-2.5 rounded-2xl border border-border/50 bg-muted/10"
            >
              <div className="w-14 h-14 rounded-xl bg-muted/60 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-muted/60 rounded w-3/4" />
                <div className="h-3 bg-muted/40 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
        <div className="pt-2 border-t border-border">
          <div className="h-11 bg-muted/40 rounded-2xl w-full" />
        </div>
      </Card>
    );
  }

  // Strictly filter only Agency / Tour Packages (excluding the current trip and completed departures)
  const otherTrips = (items || []).filter((t) => {
    const id = t.trip_id || t.id || "";
    if (id === currentTripId) return false;
    if (isCommunityTrip(t)) return false;
    if (!isActiveDeparture(t)) return false;
    return true;
  });

  const resolvedOperatorSlug =
    operatorSlug ||
    otherTrips[0]?.operator_slug ||
    (items[0] as any)?.operator_slug ||
    (hostProfileId || operatorName
      ? getOperatorPublicSlug({
        id: hostProfileId,
        name: operatorName,
        display_name: operatorName,
        agency_name: operatorName,
      })
      : null);
  const viewMoreLink = resolvedOperatorSlug ? `/tour-operators/${resolvedOperatorSlug}` : "/trips";

  // Prefer trips matching same host/operator ID or operator name
  const sameOperatorTrips = otherTrips.filter((t) => {
    if (
      hostProfileId &&
      t.host_profile_id &&
      t.host_profile_id === hostProfileId
    )
      return true;
    if (
      operatorName &&
      ((t.agency_name &&
        t.agency_name.toLowerCase().trim() ===
        operatorName.toLowerCase().trim()) ||
        (t.host_display_name &&
          t.host_display_name.toLowerCase().trim() ===
          operatorName.toLowerCase().trim()))
    ) {
      return true;
    }
    return false;
  });

  const headerTitle =
    sameOperatorTrips.length > 0 && operatorName
      ? `More from ${operatorName}`
      : "More Upcoming Trips";

  const filtered = (
    sameOperatorTrips.length > 0 ? sameOperatorTrips : otherTrips
  ).slice(0, 3);

  if (filtered.length === 0) return null;

  return (
    <Card className=" p-6 rounded-[24px] border border-slate-200 bg-white shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="caption font-bold uppercase tracking-wider text-muted-foreground text-xs">
          {headerTitle}
        </h4>
      </div>

      <div className="space-y-3">
        {filtered.map((t) => {
          const fallback = getFallbackTripImage(t.destination || t.location, t.title || t.name);
          const imgSrc = t.cover_url || t.cover_image || t.cover || (t as any).image_url || fallback;
          const tripId = t.public_trip_id || t.slug || t.trip_id || t.id;
          const publicLink = getPublicTripUrl(t);

          return (
            <Link
              key={tripId}
              to={publicLink}
              className="flex items-center gap-3 p-2.5 rounded-2xl border border-border/80 hover:border-primary/40 bg-muted/20 hover:bg-muted/50 transition-all group cursor-pointer"
            >
              <img
                src={imgSrc}
                alt={t.title || t.name}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = fallback;
                }}
                className="w-14 h-14 rounded-xl object-cover shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="flex-1 min-w-0 space-y-0.5">
                <h5 className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                  {t.title || t.name}
                </h5>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate">
                      {t.destination || t.location}
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Bottom CTA to View All Trips */}
      <div className="pt-2 border-t border-border">
        <Link to={viewMoreLink} className="block w-full">
          <Button
            variant="outline"
            className="w-full rounded-2xl text-xs font-bold h-11 gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-primary border-primary/20 hover:border-primary/40 cursor-pointer"
          >
            <span>See more</span>
          </Button>
        </Link>
      </div>
    </Card>
  );
};
