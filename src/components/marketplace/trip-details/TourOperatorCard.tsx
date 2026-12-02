import React, { useState } from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { MessageSquare, Star, ShieldCheck, CheckCircle2, Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MarketplaceTrip } from "@/types/marketplace";

import { getOperatorPublicSlug } from "@/lib/utils";
import { isAgencyVerified } from "@/lib/agencyTrip";

interface TourOperatorCardProps {
  trip: MarketplaceTrip;
  onContactClick: () => void;
}

export const TourOperatorCard: React.FC<TourOperatorCardProps> = ({ trip, onContactClick }) => {
  const operatorName =
    trip.agency_name ||
    trip.host_display_name ||
    (trip as any).host_profile?.display_name ||
    (trip as any).host_profile?.legal_business_name ||
    (trip as any).host?.name ||
    "Tour Operator";
  const rating = Number(trip.rating) > 0 ? Number(trip.rating).toFixed(1) : null;
  const verified = isAgencyVerified(trip);
  const city = (trip as any).host_profile?.city || trip.start_location || "";
  const operatorSlug = getOperatorPublicSlug({
    display_name: operatorName,
    agency_name: operatorName,
    name: operatorName,
    slug:
      trip.operator_slug ||
      (trip as any).host_slug ||
      (trip as any).agency_slug ||
      (trip as any).host_profile?.slug,
    id: trip.host_profile_id || (trip as any).agency_id,
  });
  const operatorLink = `/tour-operators/${operatorSlug}`;
  const avatarUrl =
    trip.operator_logo ||
    trip.host_avatar ||
    (trip as any).agency_logo ||
    (trip as any).host_logo_url ||
    (trip as any).host_profile?.logo_url ||
    "";

  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Card className="p-6 rounded-[24px] border border-slate-200 bg-white shadow-xs space-y-5">
      <div className="flex items-center justify-between">
        <span className="caption font-bold uppercase tracking-wider text-muted-foreground text-xs">
          Organized By
        </span>
      </div>

      <div className="flex items-start gap-4">
        <Link
          to={operatorLink}
          className="shrink-0 group/avatar focus:outline-none"
        >
          {avatarUrl && !imgFailed ? (
            <img
              src={avatarUrl}
              alt={operatorName}
              className="w-14 h-14 rounded-2xl object-cover border border-border shrink-0 shadow-2xs group-hover/avatar:scale-105 transition-transform"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 shadow-2xs group-hover/avatar:scale-105 transition-transform">
              <Building2 className="w-7 h-7 text-primary" />
            </div>
          )}
        </Link>

        <div className="space-y-1 flex-1 min-w-0">
          <Link
            to={operatorLink}
            className="hover:text-primary transition-colors inline-block max-w-full"
          >
            <h4 className="font-bold text-base text-foreground truncate inline-flex items-center gap-1.5 max-w-full">
              <span className="truncate">{operatorName}</span>
              {verified && <CheckCircle2 className="w-4 h-4 text-primary fill-primary/10 stroke-[2.2] shrink-0" />}
            </h4>
          </Link>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {rating && (
              <span className="flex items-center gap-1 font-bold text-amber-500">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{rating}</span>
              </span>
            )}
            {rating && city && <span>•</span>}
            {city && <span className="truncate">{city}</span>}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-2 border-t border-border flex items-center gap-3">
        <Button
          type="button"
          onClick={onContactClick}
          variant="outline"
          className="flex-1 rounded-2xl text-xs font-bold gap-2 h-11 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <MessageSquare className="w-4 h-4 text-primary" />
          <span>Contact</span>
        </Button>

        <Link to={operatorLink} className="flex-1">
          <Button
            variant="secondary"
            className="w-full rounded-2xl text-xs font-bold h-11 cursor-pointer"
          >
            View Profile
          </Button>
        </Link>
      </div>
    </Card>
  );
};
