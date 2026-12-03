import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Share2, MapPin, CalendarDays, BadgeCheck, UserRound, Users2 } from "lucide-react";
import { toast } from "sonner";
import { AppLink as Link, useAppNavigate } from "@/components/AppRouter";
import { useCart } from "@/contexts/CartContext";
import { getDurationLabel, getSeatCapacity, getSeatsLeft, isAgencyVerified } from "@/lib/agencyTrip";
import { getFallbackTripImage } from "@/services/marketplace/trips.service";
import { getPublicTripUrl, formatDisplayDate } from "@/lib/utils";
import { buildWishlistItem } from "@/lib/wishlist";

/*
 * Homepage trip card (Option B).
 * Change document items covered: multiple images (slider), organiser name + badge
 * (company vs individual), save & share, offers shown clearly, location on every card,
 * community trips shown as free to join with capacity.
 */

const COMPANY_TYPES = ["registered_company", "partnership", "llp", "private_limited", "public_limited", "company"];

export function imagesOf(trip, fallback) {
  const list = [];
  const push = (v) => {
    if (typeof v === "string" && v.trim() && !list.includes(v)) list.push(v);
  };
  push(trip.cover_image);
  push(trip.cover_url);
  let imgs = trip.images;
  if (typeof imgs === "string") {
    if (imgs.startsWith("[")) {
      try { imgs = JSON.parse(imgs); } catch { imgs = []; }
    } else {
      imgs = imgs.split(",").map((s) => s.trim());
    }
  }
  if (Array.isArray(imgs)) imgs.forEach(push);
  if (Array.isArray(trip.gallery_images)) trip.gallery_images.forEach(push);
  push(trip.image_url);
  if (list.length === 0) list.push(fallback);
  return list.slice(0, 6);
}

/** Organiser badge: verified company vs individual / social-media organiser. */
export function organizerBadge(trip, isCommunity) {
  if (isCommunity) return { kind: "individual", label: "Traveller host" };
  const businessType = String(
    trip.business_type || trip.host_business_type || trip.host_profile?.business_type || ""
  ).toLowerCase();
  const verified = isAgencyVerified(trip);
  if (verified && (!businessType || COMPANY_TYPES.includes(businessType))) {
    return { kind: "company", label: "Verified company" };
  }
  if (verified) return { kind: "individual-verified", label: "Verified individual" };
  return { kind: "individual", label: "Individual organiser" };
}

export default function HomeTripCard({ trip, isCommunity = false, nearLabel = "", onOpenOrganizer = null }) {
  const { isInCart, toggleSavedItem } = useCart();
  const navigate = useAppNavigate();
  const [slide, setSlide] = useState(0);
  if (!trip) return null;

  const title = trip.title || trip.name || "Group trip";
  const location = trip.destination || trip.location || trip.start_location || "India";
  const fallback = getFallbackTripImage(location, title);
  const images = imagesOf(trip, fallback);
  const img = images[slide] || fallback;
  const url = getPublicTripUrl(trip);

  const duration = getDurationLabel(trip);
  const capacity = getSeatCapacity(trip);
  const seatsLeft = getSeatsLeft(trip);
  const joined = Number(trip.member_count ?? (capacity && seatsLeft != null ? capacity - seatsLeft : 0)) || 0;
  const fill = capacity ? Math.min(100, Math.round((joined / capacity) * 100)) : 0;

  const price = Number(trip.starting_price ?? trip.unit_price ?? trip.price_per_person ?? trip.price ?? 0) || 0;
  const original = Number(trip.original_price || trip.mrp || 0);
  const offerPct = original > price && price > 0 ? Math.round(((original - price) / original) * 100) : 0;

  const rawDate = trip.travel_date || trip.start_date || trip.departure_date;
  const date = rawDate && !String(rawDate).toLowerCase().includes("upcoming") ? formatDisplayDate(rawDate) : "";

  const organizerName = isCommunity
    ? trip.host_name || trip.leader_name || trip.host_person_name || "Community host"
    : trip.agency_name || trip.host_display_name || trip.host_profile?.display_name || "Tour operator";
  const organizerPic = isCommunity
    ? trip.host_avatar || trip.leader_picture || trip.host_person_picture || ""
    : trip.operator_logo || trip.agency_logo || trip.host_profile?.logo_url || trip.host_avatar || "";
  const badge = organizerBadge(trip, isCommunity);

  const wish = buildWishlistItem(trip, { title, image: img, price, isCommunity, url });
  const saved = isInCart(wish.key);

  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const go = (dir) => (e) => {
    stop(e);
    setSlide((s) => (s + dir + images.length) % images.length);
  };
  const onSave = (e) => {
    stop(e);
    toggleSavedItem(wish);
  };
  const onShare = async (e) => {
    stop(e);
    const full = typeof window !== "undefined" ? new URL(url, window.location.origin).toString() : url;
    try {
      if (navigator.share) {
        await navigator.share({ title, url: full });
      } else {
        await navigator.clipboard.writeText(full);
        toast.success("Trip link copied");
      }
    } catch {
      /* share sheet closed */
    }
  };
  const onOrganizer = (e) => {
    if (!onOpenOrganizer) return;
    stop(e);
    onOpenOrganizer({
      name: organizerName,
      picture: organizerPic,
      logo_url: organizerPic,
      cover: img,
      rating: trip.rating || null,
      location,
      isCommunity,
      trip_type: isCommunity ? "Community" : "Commercial",
      id: isCommunity ? trip.leader_id || trip.trip_id : trip.host_profile_id || trip.agency_id,
      trips: [trip],
    });
  };

  return (
    <article
      onClick={(e) => {
        if (e.target.closest("button, a")) return;
        navigate(url);
      }}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white text-slate-900 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)]"
    >
      <div className="relative h-48 shrink-0 overflow-hidden bg-slate-700">
        <img
          src={img}
          alt={title}
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent" aria-hidden="true" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {duration && <span className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-900">{duration}</span>}
          {!isCommunity && offerPct > 0 ? (
            <span className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">{offerPct}% off</span>
          ) : null}
        </div>
        <div className="absolute right-3 top-3 flex gap-1.5">
          <button type="button" onClick={onShare} aria-label={`Share ${title}`} className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-800 shadow hover:bg-white">
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={onSave} aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`} aria-pressed={saved} className="grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow hover:bg-white">
            <Heart className={`h-4 w-4 ${saved ? "fill-[#FF5A2C] text-[#FF5A2C]" : "text-slate-800"}`} aria-hidden="true" />
          </button>
        </div>
        {images.length > 1 && (
          <>
            <button type="button" onClick={go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1" aria-hidden="true">
              {images.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i === slide ? "w-4 bg-white" : "w-1.5 bg-white/60"}`} />
              ))}
            </div>
          </>
        )}
        {isCommunity && (
          <span className="absolute bottom-2.5 left-3 flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-xs font-semibold text-white"><Users2 className="h-3.5 w-3.5" aria-hidden="true" />Free to join</span>
        )}
        {!isCommunity && seatsLeft != null && seatsLeft > 0 && seatsLeft <= 10 && (
          <span className="absolute bottom-2.5 right-3 rounded-lg bg-[#FF5A2C] px-2 py-1 text-xs font-semibold text-white">{seatsLeft} seats left</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <button type="button" onClick={onOrganizer} className="flex items-center gap-2 text-left">
          {organizerPic ? (
            <img src={organizerPic} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-slate-200" />
          ) : (
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{organizerName.charAt(0).toUpperCase()}</span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-slate-800">{organizerName}</span>
            <span className={`flex items-center gap-1 text-[11px] font-medium ${badge.kind === "company" ? "text-sky-700" : badge.kind === "individual-verified" ? "text-emerald-700" : "text-indigo-700"}`}>
              {badge.kind === "individual" ? <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> : <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              {badge.label}
            </span>
          </span>
        </button>

        <h3 className="text-[15px] font-semibold leading-snug line-clamp-2 sm:text-base"><Link to={url} className="text-slate-900 hover:text-[#E8481C]">{title}</Link></h3>

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-slate-600">
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#FF5A2C]" aria-hidden="true" />{location}</span>
          {date && <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-[#FF5A2C]" aria-hidden="true" />{date}</span>}
        </div>
        {nearLabel && <span className="self-start rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">{nearLabel}</span>}

        {capacity > 0 && (
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${isCommunity ? "bg-indigo-500" : "bg-[#FF5A2C]"}`} style={{ width: `${fill}%` }} />
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {joined} of {capacity} {isCommunity ? "joined" : "seats booked"}
              {isCommunity && seatsLeft != null && seatsLeft > 0 ? ` · ${seatsLeft} spots left` : ""}
            </p>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between border-t border-dashed border-slate-200 pt-3">
          {isCommunity ? (
            <>
              <span className="flex flex-col"><span className="text-xs font-semibold text-slate-500">Joining fee</span><span className="text-lg font-semibold text-emerald-700">Free</span></span>
              <Link to={url} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Join trip</Link>
            </>
          ) : (
            <>
              <span className="flex min-w-0 flex-col">
                <span className="text-xs font-semibold text-slate-500">
                  per person{offerPct > 0 && <span className="ml-1.5 text-slate-400 line-through">₹{original.toLocaleString("en-IN")}</span>}
                </span>
                <span className="text-[19px] font-semibold">{price > 0 ? `₹${price.toLocaleString("en-IN")}` : "See price"}</span>
              </span>
              <Link to={url} className="shrink-0 whitespace-nowrap text-sm font-semibold text-[#E8481C] hover:text-[#B93A14]">View itinerary →</Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
