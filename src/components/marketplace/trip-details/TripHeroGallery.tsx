import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Heart, Share2, ChevronLeft, ChevronRight, Grid3x3, MapPin, Clock, BadgeCheck, UserRound } from "lucide-react";
import { getDurationLabel, isAgencyVerified } from "@/lib/agencyTrip";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { MarketplaceTrip } from "@/types/marketplace";
import { getFallbackTripImage } from "@/services/marketplace/trips.service";
import PhotoViewer from "@/components/gallery/PhotoViewer";
import { getPublicTripUrl } from "@/lib/utils";
import { buildWishlistItem, wishlistPublicId } from "@/lib/wishlist";

interface TripHeroGalleryProps {
  trip: MarketplaceTrip;
  onShare?: () => void;
}

export const TripHeroGallery: React.FC<TripHeroGalleryProps> = ({ trip, onShare }) => {
  const { isInCart, toggleSavedItem } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  const fallback = getFallbackTripImage(trip.destination || trip.location, trip.title || trip.name);
  const primaryCover =
    trip.cover_url ||
    trip.cover_image ||
    trip.cover ||
    (trip as any).image_url ||
    (trip as any).image ||
    fallback;

  // Aggregate and deduplicate images
  const rawList: string[] = [];
  if (primaryCover) rawList.push(primaryCover);
  if (Array.isArray(trip.gallery_images)) rawList.push(...trip.gallery_images);
  if (Array.isArray(trip.images)) rawList.push(...trip.images);

  const images = Array.from(new Set(rawList.filter(Boolean)));
  if (images.length === 0) images.push(fallback);

  // Keyboard navigation for cover images
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewerOpen || images.length <= 1) return;
      if (e.key === "ArrowRight") nextSlide();
      if (e.key === "ArrowLeft") prevSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [images.length, viewerOpen]);

  const nextSlide = () => {
    setActiveMediaIndex((prev) => (prev + 1) % images.length);
  };

  const prevSlide = () => {
    setActiveMediaIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const publicId = wishlistPublicId(trip);
  const tripPrice = Number(trip.unit_price || trip.price_per_person || trip.price || 0);
  const cartItem = buildWishlistItem(trip, {
    title: trip.title || trip.name || "Trip",
    image: primaryCover,
    price: tripPrice,
    isCommunity: trip.is_community,
    url: location.pathname.startsWith("/app") || user?.user_id
      ? `/user/trips/${publicId}/overview`
      : getPublicTripUrl(trip),
  });
  const favorited = isInCart(cartItem.key);

  // Prepare images format for PhotoViewer
  const viewerImages = images.map((url) => ({
    url,
    caption: trip.title || trip.name || "Trip Photo",
  }));

  const openAt = (idx: number) => {
    setActiveMediaIndex(idx);
    setViewerOpen(true);
  };
  const onImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
  };
  const title = trip.title || trip.name || "Group trip departure";
  const place = trip.destination || trip.location || "";
  const duration = getDurationLabel(trip);
  const operator = trip.agency_name || trip.host_display_name || "";
  const verified = isAgencyVerified(trip);
  const tiles = images.slice(0, 5);
  const category = trip.category || trip.trip_category || "";

  return (
    <div className="space-y-5">
      {/* Title row (Option B) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-[26px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[36px]">{title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold text-slate-600">
            {place && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />{place}</span>}
            {duration && <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />{duration}</span>}
            {operator && (
              <span className={`flex items-center gap-1.5 ${verified ? "text-sky-700" : "text-indigo-700"}`}>
                {verified ? <BadgeCheck className="h-4 w-4" aria-hidden="true" /> : <UserRound className="h-4 w-4" aria-hidden="true" />}
                {operator} · {verified ? "Verified" : "Individual organiser"}
              </span>
            )}
            {category && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">{category}</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onShare && (
            <button type="button" onClick={onShare} className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-slate-800 underline-offset-4 hover:bg-slate-100 hover:underline">
              <Share2 className="h-4 w-4" aria-hidden="true" /> Share
            </button>
          )}
          <button type="button" onClick={() => toggleSavedItem(cartItem)} aria-pressed={favorited} className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-slate-800 underline-offset-4 hover:bg-slate-100 hover:underline">
            <Heart className={`h-4 w-4 ${favorited ? "fill-[#FF5A2C] text-[#FF5A2C]" : ""}`} aria-hidden="true" /> {favorited ? "Saved" : "Save"}
          </button>
        </div>
      </div>

      {/* Desktop: photo mosaic */}
      <div className={`relative hidden h-[440px] gap-2 overflow-hidden rounded-[26px] md:grid ${tiles.length >= 5 ? "grid-cols-4 grid-rows-2" : tiles.length >= 3 ? "grid-cols-3 grid-rows-2" : tiles.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
        {tiles.map((img, idx) => (
          <button
            key={img}
            type="button"
            onClick={() => openAt(idx)}
            aria-label={`Open photo ${idx + 1} of ${images.length}`}
            className={`group relative overflow-hidden bg-slate-800 ${idx === 0 && tiles.length >= 3 ? "col-span-2 row-span-2" : ""}`}
          >
            <img src={img} alt={idx === 0 ? title : ""} onError={onImgError} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" aria-hidden="true" />
          </button>
        ))}
        {images.length > 1 && (
          <button type="button" onClick={() => openAt(0)} className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl border border-slate-900/10 bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-md hover:bg-slate-50">
            <Grid3x3 className="h-4 w-4" aria-hidden="true" /> Show all {images.length} photos
          </button>
        )}
      </div>

      {/* Phone: swipe gallery */}
      <div className="relative h-[260px] overflow-hidden rounded-3xl bg-slate-800 sm:h-[340px] md:hidden">
        <img src={images[activeMediaIndex]} alt={`${title} photo ${activeMediaIndex + 1}`} onError={onImgError} onClick={() => setViewerOpen(true)} className="h-full w-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" onClick={prevSlide} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={nextSlide} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-900 shadow">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-bold text-white">{activeMediaIndex + 1} / {images.length}</span>
          </>
        )}
      </div>

      {viewerOpen && (
        <PhotoViewer
          images={viewerImages}
          index={activeMediaIndex}
          onIndexChange={setActiveMediaIndex}
          onClose={() => setViewerOpen(false)}
          canManage={false}
          onDelete={() => { }}
          onCaptionSave={() => { }}
        />
      )}
    </div>
  );
};
