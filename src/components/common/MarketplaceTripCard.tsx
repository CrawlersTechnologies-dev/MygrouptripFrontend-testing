import React, { useState, useEffect } from "react";
import { AppLink as Link, useAppNavigate } from "@/components/AppRouter";
import {
  MapPin,
  Clock,
  Users2,
  Star,
  Image as ImageIcon,
  Heart,
  ChevronLeft,
  ChevronRight,
  Building2,
  CheckCircle2,
  Layers,
  Check,
  Calendar,
} from "lucide-react";
import AgencyBadge from "@/components/common/AgencyBadge";
import { getDurationLabel, getSeatCapacity, getSeatsLeft, isAgencyVerified } from "@/lib/agencyTrip";
import { useTripCompare } from "@/contexts/TripCompareContext";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { MarketplaceTrip, OrganizerModalData } from "@/types/marketplace";
import { getFallbackTripImage, isTripCompleted } from "@/services/marketplace/trips.service";
import { getPublicTripUrl, formatDisplayDate } from "@/lib/utils";
import { isCommunityTrip } from "@/lib/tripClassification";
import { buildWishlistItem } from "@/lib/wishlist";

export interface MarketplaceTripCardProps {
  trip: MarketplaceTrip;
  onOpenOrganizerModal?: (organizer: OrganizerModalData) => void;
  variant?: "auto" | "operator" | "community";
}

export const MarketplaceTripCard: React.FC<MarketplaceTripCardProps> = ({
  trip,
  onOpenOrganizerModal,
  variant = "auto",
}) => {
  const { user } = useAuth();
  const navigate = useAppNavigate();
  const { isCompared, toggleCompare } = useTripCompare();
  const { isInCart, toggleSavedItem } = useCart();

  if (!trip) return null;
  const tripId = trip.public_trip_id || trip.slug || trip.trip_id || trip.id || "";
  const compared = isCompared(tripId);

  const isCommunity =
    variant === "community" ||
    isCommunityTrip(trip);

  const location = trip.location || trip.destination || trip.start_location || "India";
  const title = trip.title || trip.name || "Group Trip Departure";

  const fallbackImg = getFallbackTripImage(location, title);

  // Extract all available images into a unified deduplicated list
  const rawImagesList: string[] = [];
  if (Array.isArray(trip.images) && trip.images.length > 0) {
    rawImagesList.push(...trip.images);
  } else if (typeof trip.images === "string" && (trip.images as string).startsWith("[")) {
    try {
      const parsed = JSON.parse(trip.images);
      if (Array.isArray(parsed)) rawImagesList.push(...parsed);
    } catch { }
  } else if (typeof trip.images === "string" && (trip.images as string).length > 0) {
    rawImagesList.push(...(trip.images as string).split(",").map((s) => s.trim()));
  }

  if (Array.isArray(trip.gallery_images)) {
    rawImagesList.push(...trip.gallery_images);
  }

  if (trip.cover_url) rawImagesList.unshift(trip.cover_url);
  if (trip.cover_image && !rawImagesList.includes(trip.cover_image)) rawImagesList.unshift(trip.cover_image);
  if ((trip as any).image_url && !rawImagesList.includes((trip as any).image_url)) rawImagesList.push((trip as any).image_url);

  const imagesList = Array.from(
    new Set(rawImagesList.filter((img) => Boolean(img) && typeof img === "string" && img.trim().length > 0))
  );
  if (imagesList.length === 0) {
    imagesList.push(fallbackImg);
  }

  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);

  const prevSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === 0 ? imagesList.length - 1 : prev - 1));
  };

  const nextSlide = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === imagesList.length - 1 ? 0 : prev + 1));
  };

  const activeImage = imagesList[currentSlideIdx] || fallbackImg;

  const duration = getDurationLabel(trip);

  // Operator / Host data
  const operatorName =
    trip.agency_name ||
    trip.host_display_name ||
    (trip as any).host_profile?.display_name ||
    (trip as any).host_profile?.legal_business_name ||
    (trip as any).host?.name ||
    "Tour Operator";

  const communityHostName =
    (trip.host_name && trip.host_name !== "Community Host" ? trip.host_name : "") ||
    trip.leader_name ||
    (trip as any).leader?.name ||
    trip.host_person_name ||
    (trip.host_display_name && trip.host_display_name !== "Community Host" ? trip.host_display_name : "") ||
    "Community Host";

  const organizerName = isCommunity ? communityHostName : operatorName;

  const rawPic = isCommunity
    ? (trip.host_avatar || trip.leader_picture || (trip as any).leader?.picture || trip.host_person_picture || "")
    : (trip.operator_logo || (trip as any).agency_logo || (trip as any).host_logo_url || (trip as any).host_profile?.logo_url || trip.host_avatar || "");

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(organizerName || "Host")}&background=002FA7&color=ffffff&bold=true`;
  const organizerPic = rawPic || fallbackAvatar;

  const currentUserId = user?.user_id || (user as any)?.id || (user as any)?._id;
  const isHost = Boolean(
    currentUserId &&
    (trip.leader_id === currentUserId ||
      (trip as any).creator_id === currentUserId ||
      (trip as any).created_by === currentUserId ||
      (trip as any).user_id === currentUserId ||
      (trip as any).is_creator ||
      (trip as any).is_leader)
  );

  const reqStat = ((trip as any).user_request_status || (trip as any).request_status || "").toLowerCase();
  const isApprovedMember = reqStat === "approved" || Boolean((trip as any).is_member || (trip as any).is_joined);
  const isJoinedMember = isHost || isApprovedMember;
  const isPendingReq = !isJoinedMember && (reqStat === "pending" || reqStat === "requested");

  const rating = trip.rating || null;

  // Seats / Members data
  const isCompleted = Boolean(
    trip.is_completed ||
    trip.status === "completed" ||
    trip.booking_close_reason === "DEPARTURE_STARTED" ||
    isTripCompleted(trip)
  );

  const availableSeats = isCompleted ? 0 : getSeatsLeft(trip);
  const joinedMembers = trip.member_count ?? 0;
  const maxMembers = getSeatCapacity(trip);

  // Price
  const usesStartingPrice = trip.starting_price !== undefined;
  const price = usesStartingPrice
    ? Number(trip.starting_price) || 0
    : trip.unit_price ||
    trip.price_per_person ||
    trip.price ||
    0;
  const originalPrice = Number(trip.original_price || (trip as any).mrp || 0);
  const hasDiscount = originalPrice > price && price > 0;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  // Offer price display toggle (code preserved; currently hidden per business request)
  const SHOW_OFFER_PRICE = false;
  const publicTripUrl = getPublicTripUrl(trip);
  const tripLink = publicTripUrl;

  const cartItem = buildWishlistItem(trip, {
    title,
    image: activeImage,
    price,
    isCommunity,
    url: tripLink,
  });
  const isSavedInCart = isInCart(cartItem.key);

  const handleOrganizerClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (onOpenOrganizerModal) {
      onOpenOrganizerModal({
        name: organizerName,
        picture: organizerPic,
        logo_url: organizerPic,
        cover: trip.cover_url || trip.cover_image || activeImage,
        rating,
        location,
        isCommunity,
        trip_type: isCommunity ? "Community" : "Commercial",
        id: isCommunity ? ((trip as any).leader_id || trip.trip_id) : (trip.host_profile_id || (trip as any).agency_id),
        trips: [trip],
      });
    }
  };

  const rawDate = trip.travel_date || trip.start_date || (trip as any).departure_date;
  const isSpecificDate = rawDate && !String(rawDate).toLowerCase().includes("upcoming");
  const displayDate = isSpecificDate ? formatDisplayDate(rawDate) : null;

  const handleCardClick = (e: React.MouseEvent) => {
    if (isCompleted) return;
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("a") ||
      target.closest("[role='button']")
    ) {
      return;
    }
    navigate(tripLink);
  };

  return (
    <div
      data-testid="marketplace-trip-card"
      onClick={handleCardClick}
      className={`rounded-3xl border overflow-hidden transition-all duration-300 flex flex-col group h-full ${isCompleted
        ? "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-card/60 grayscale-[25%] opacity-90 shadow-xs cursor-default"
        : `border-border/70 bg-white dark:bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.14)] hover:-translate-y-1 cursor-pointer ${isCommunity ? "card-community-hover" : "card-agency-hover"
        }`
        }`}
    >
      {/* 1. Uniform Image Container with Photo Carousel */}
      <div className="relative h-52 overflow-hidden bg-muted shrink-0 group/img">
        {activeImage ? (
          <img
            src={activeImage}
            alt={title}
            loading="lazy"
            onError={(e) => {
              if (e.currentTarget.src !== fallbackImg) {
                e.currentTarget.src = fallbackImg;
              }
            }}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground">
            <ImageIcon className="w-10 h-10 opacity-40" />
          </div>
        )}

        {/* Multi-image navigation arrows */}
        {imagesList.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity z-20 cursor-pointer shadow-md"
              title="Previous photo"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={nextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity z-20 cursor-pointer shadow-md"
              title="Next photo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Top-left: Category Badge (Tour Operator / Community) & Status */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-20 max-w-[calc(100%-60px)]">
          {isCompleted ? (
            <div className="bg-slate-800/90 dark:bg-slate-700/90 text-white backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-md border border-white/10">
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span>Completed</span>
            </div>
          ) : isCommunity ? (
            <>
              <div className="badge-community shadow-xs">
                <Users2 className="w-3 h-3 shrink-0" />
                <span>Community</span>
              </div>
              {isHost ? (
                <div className="bg-[hsl(var(--community))] text-[hsl(var(--community-foreground))] backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs">
                  👑 Host
                </div>
              ) : isPendingReq ? (
                <div className="bg-amber-500 text-white backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs flex items-center gap-0.5">
                  <span>⏳ Request Sent</span>
                </div>
              ) : isApprovedMember ? (
                <div className="bg-emerald-600 text-white backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs">
                  ✓ Joined
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex items-center gap-1 shrink-0">
              <div className="badge-agency shadow-xs">
                <Building2 className="w-3 h-3 shrink-0" />
                <span>Tour Operator</span>
              </div>
              {rating ? (
                <div className="bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-0.5 shadow-xs border border-white/10">
                  <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                  <span>{rating}</span>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Top-right: Save to Cart / Saved Trip (Isolated - Never Collides) */}
        <div className="absolute top-3 right-3 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSavedItem(cartItem);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-md cursor-pointer ${isSavedInCart
              ? "bg-white text-rose-600 shadow-rose-500/20 scale-105"
              : "bg-black/45 hover:bg-black/70 text-white hover:scale-105 border border-white/20"
              }`}
            title={isSavedInCart ? "Saved to wishlist" : "Save to wishlist"}
            aria-label={isSavedInCart ? "Remove from wishlist" : "Save to wishlist"}
          >
            <Heart
              className={`w-4 h-4 transition-transform ${isSavedInCart ? "fill-rose-500 text-rose-500 scale-110" : ""
                }`}
            />
          </button>
        </div>

        {/* Bottom-left: Location Pill */}
        <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm border border-white/15 max-w-[70%] z-20">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate">{location}</span>
        </div>

        {/* Bottom-right: Carousel Dots Indicator (when > 1 image) */}
        {imagesList.length > 1 && (
          <div className="absolute bottom-3 right-3 flex items-center gap-0.5 z-20 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/10 shadow-md">
            {imagesList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentSlideIdx(idx);
                }}
                className="p-1 cursor-pointer flex items-center justify-center focus:outline-none"
                title={`View photo ${idx + 1}`}
                aria-label={`View photo ${idx + 1}`}
              >
                <span
                  className={`h-2 rounded-full transition-all duration-300 block ${idx === currentSlideIdx ? "w-4 bg-white shadow-xs" : "w-2 bg-white/50 hover:bg-white/80"
                    }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Card Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Duration & Availability Row */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-2 font-medium">
              {duration && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                  {duration}
                </span>
              )}
              {displayDate && (
                <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200/60 dark:border-slate-700/60 shrink-0">
                  <Calendar className="w-3 h-3 text-primary shrink-0" />
                  <span>{displayDate}</span>
                </span>
              )}
            </div>

            {isCompleted ? (
              <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                Departure Concluded
              </span>
            ) : isCommunity ? (
              <span className="flex items-center gap-1 text-community font-semibold">
                <Users2 className="w-3.5 h-3.5 shrink-0" />
                {maxMembers ? `${joinedMembers} of ${maxMembers} spots` : `${joinedMembers} joined`}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-agency font-semibold">
                <Users2 className="w-3.5 h-3.5 shrink-0" />
                {trip.booking_status === "CLOSED" || trip.joining_open === false
                  ? "Bookings closed"
                  : availableSeats != null ? `${availableSeats} seats left` : "Bookings open"}
              </span>
            )}
          </div>

          {/* Trip Title */}
          {isCompleted ? (
            <h3 className="heading-h4 text-slate-600 dark:text-slate-300 line-clamp-1 cursor-default select-none">
              {title}
            </h3>
          ) : (
            <Link to={tripLink} onClick={(e) => e.stopPropagation()}>
              <h3 className="heading-h4 text-foreground line-clamp-1 group-hover:text-primary transition-colors cursor-pointer">
                {title}
              </h3>
            </Link>
          )}

          {/* Organizer / Operator Row */}
          <div>
            {isCommunity ? (
              /* COMMUNITY: "Organized by [Host]" -> Opens Popup Modal */
              <button
                type="button"
                onClick={handleOrganizerClick}
                className="flex items-center gap-2 text-xs text-muted-foreground hover:text-community transition-colors cursor-pointer text-left focus:outline-none max-w-full group/host"
              >
                <div className="relative w-6 h-6 rounded-full overflow-hidden bg-[#002FA7]/15 text-[#002FA7] border border-[#002FA7]/25 flex items-center justify-center shrink-0 shadow-2xs text-[10px] font-bold uppercase select-none">
                  <span>{(organizerName || "")[0]}</span>
                  <img
                    src={organizerPic}
                    alt={organizerName}
                    onError={(e) => {
                      if (e.currentTarget.src !== fallbackAvatar) {
                        e.currentTarget.src = fallbackAvatar;
                      } else {
                        e.currentTarget.style.display = "none";
                      }
                    }}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover rounded-full"
                  />
                </div>

                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover/host:text-community group-hover/host:underline truncate">
                  {organizerName}
                </span>
              </button>
            ) : (
              /* TOUR OPERATOR: Common AgencyBadge with Logo + Name + Verified Icon */
              <AgencyBadge
                name={operatorName}
                slug={
                  trip.operator_slug ||
                  (trip as any).host_profile?.slug ||
                  (trip as any).host_slug ||
                  (trip as any).agency_slug ||
                  ""
                }
                agencyId={trip.host_profile_id || (trip as any).host_id || ""}
                logo={organizerPic}
                isVerified={isAgencyVerified(trip)}
                size="md"
                showLink={true}
              />
            )}
          </div>
        </div>

        {/* 3. Bottom Pricing & CTA */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1 sm:gap-1.5 flex-wrap">
              <span className={`text-base sm:text-lg font-black tracking-tight leading-normal shrink-0 ${isCompleted ? "text-slate-500 dark:text-slate-400" : "text-foreground"}`}>
                {price > 0 ? (
                  `₹${Number(price).toLocaleString("en-IN")}`
                ) : isCommunity ? (
                  <span className="text-xs font-bold text-community">Free to Join</span>
                ) : (
                  <span className="text-xs font-bold text-muted-foreground">Inquire</span>
                )}
              </span>
              {/* Offer price section (hidden, code preserved) */}
              {SHOW_OFFER_PRICE && !isCompleted && hasDiscount && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs text-muted-foreground line-through font-normal">
                    ₹{Number(originalPrice).toLocaleString("en-IN")}
                  </span>
                  {discountPercent > 0 && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded leading-none">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              )}
            </div>
            {price > 0 ? (
              <span className="text-[11px] text-muted-foreground font-medium block leading-tight mt-0.5 truncate">
                {isCompleted ? "Final price" : usesStartingPrice ? "from, per traveler" : "per traveler"}
              </span>
            ) : null}
          </div>

          {isCompleted ? (
            <button
              type="button"
              disabled
              className="btn btn-sm px-4 rounded-xl font-bold shrink-0 bg-slate-100 text-slate-400 dark:bg-slate-800/90 dark:text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-80 select-none pointer-events-none"
              title="This departure has concluded and can no longer be viewed or booked"
            >
              Completed
            </button>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              {!isCommunity && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleCompare(trip);
                  }}
                  className={`btn btn-sm rounded-xl font-bold shrink-0 transition-all flex items-center justify-center gap-1 cursor-pointer border px-2.5 sm:px-3 h-8 sm:h-9 ${compared
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs"
                    : "bg-background border-border text-foreground hover:bg-muted"
                    }`}
                  title={compared ? "Remove from comparison" : "Compare this package"}
                  aria-label={compared ? "Remove from comparison" : "Compare this package"}
                  data-testid="marketplace-trip-compare-btn"
                >
                  {compared ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-white shrink-0" />
                      <span className="text-xs font-bold hidden sm:inline">Added</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-xs font-bold hidden sm:inline">Compare</span>
                    </>
                  )}
                </button>
              )}

              <Link
                to={tripLink}
                onClick={(e) => e.stopPropagation()}
                className={`btn btn-sm px-3.5 sm:px-4 h-8 sm:h-9 rounded-xl font-bold shrink-0 shadow-xs hover:shadow-md transition-all active:scale-95 whitespace-nowrap flex items-center justify-center cursor-pointer ${isPendingReq
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/40 hover:bg-amber-500/25"
                  : isJoinedMember
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : isCommunity
                      ? "btn-community"
                      : "btn-primary"
                  }`}
              >
                {isHost
                  ? "👑 Your Trip"
                  : isApprovedMember
                    ? "✓ Joined"
                    : isPendingReq
                      ? "⏳ Request Sent"
                      : isCommunity
                        ? "Join Trip"
                        : "View Trip"}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketplaceTripCard;
