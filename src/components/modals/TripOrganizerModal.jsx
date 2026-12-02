import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  X,
  ShieldCheck,
  Star,
  MapPin,
  Users2,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { api } from "@/lib/api";
import { getPublicTripUrl } from "@/lib/utils";
import { isCommunityTrip } from "@/lib/tripClassification";

export default function TripOrganizerModal({
  isOpen,
  onClose,
  organizer,
  allTrips = [],
}) {
  const locationHook = useLocation();
  const isInsideApp = locationHook.pathname.startsWith("/app");
  const [organizerTrips, setOrganizerTrips] = useState([]);
  const [loading, setLoading] = useState(false);

  const isCommunity = Boolean(organizer?.isCommunity) || isCommunityTrip(organizer);

  // Close on Escape key and lock body scroll
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !organizer) return;

    const opName = (
      organizer.name ||
      organizer.agency_name ||
      organizer.display_name ||
      organizer.organizer_name ||
      ""
    ).toLowerCase();
    const opId = organizer.id || organizer.host_id || organizer.user_id;

    const matched = (allTrips || []).filter((t) => {
      const tripAgencyName = (
        t.agency_name ||
        t.host_display_name ||
        t.host_name ||
        t.leader_name ||
        t.leader?.name ||
        t.organizer_name ||
        t.host_profile?.display_name ||
        ""
      ).toLowerCase();
      const tripHostId = t.host_id || t.host_profile_id || t.leader_id || t?.user_id;
      return (
        (opName && tripAgencyName && (tripAgencyName.includes(opName) || opName.includes(tripAgencyName))) ||
        (opId && tripHostId && tripHostId === opId)
      );
    });

    if (matched.length > 0) {
      setOrganizerTrips(matched);
    } else if (Array.isArray(organizer.trips) && organizer.trips.length > 0) {
      setOrganizerTrips(organizer.trips);
    } else {
      setLoading(true);
      api
        .get("/trips/explore")
        .then((res) => {
          const list = Array.isArray(res?.data) ? res.data : res?.data?.items || res?.data?.trips || [];
          const found = list.filter((t) => {
            const tName = (
              t.host_display_name ||
              t.agency_name ||
              t.organizer_name ||
              t.host_profile?.display_name ||
              ""
            ).toLowerCase();
            const tHostId = t.host_id || t.host_profile_id || t.leader_id;
            return (
              (opName && tName && (tName.includes(opName) || opName.includes(tName))) ||
              (opId && tHostId && tHostId === opId)
            );
          });
          setOrganizerTrips(found.length > 0 ? found : (organizer.trips || []));
        })
        .catch(() => {
          setOrganizerTrips(organizer.trips || []);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, organizer, allTrips]);

  if (!isOpen || !organizer) return null;

  const displayName =
    organizer.name ||
    organizer.agency_name ||
    organizer.display_name ||
    organizer.organizer_name ||
    (isCommunity ? "Community Trip Organizer" : "Verified Tour Operator");

  const location =
    organizer.location ||
    [organizer.city, organizer.state].filter(Boolean).join(", ");

  // Only real review data is shown.
  const ratingValue = Number(organizer.rating);
  const reviewsCount = Number(organizer.reviewsCount || organizer.reviews_count || organizer.total_reviews) || 0;
  const rating = ratingValue > 0 && reviewsCount > 0 ? ratingValue.toFixed(1) : null;

  const avatarImg =
    organizer.picture ||
    organizer.avatar_url ||
    organizer.logo_url ||
    organizer.logo ||
    "";

  const bannerCover =
    organizer.cover ||
    organizer.cover_url ||
    organizer.banner ||
    (organizerTrips[0]?.cover_url || organizerTrips[0]?.cover_image) ||
    "";

  return (
    <div className="fixed inset-0 z-50 !m-0 overflow-y-auto bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="flex min-h-full items-center justify-center p-3 sm:p-6 text-center">
        {/* Backdrop click handler */}
        <div
          className="fixed inset-0"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="relative w-full max-w-3xl my-6 sm:my-8 bg-card text-foreground rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col text-left z-10 animate-in zoom-in-95 duration-200 max-h-[90vh]">
          {/* Header Cover Banner & Static Profile Info */}
          <div className="relative shrink-0 bg-card">
            <div className="relative h-36 sm:h-44 overflow-hidden bg-slate-900">
              {bannerCover ? (
                <img
                  src={bannerCover}
                  alt="Cover"
                  className="w-full h-full object-cover"
                />
              ) : null}

              <div
                className={`absolute inset-0 ${isCommunity
                  ? "bg-gradient-to-t from-slate-950/80 via-emerald-950/40 to-black/30"
                  : "bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-black/30"
                  }`}
              />
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/40 via-transparent to-transparent" />

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md transition-colors cursor-pointer z-20 shadow-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Meta & Avatar Row (Row-wise alignment) */}
            <div className="px-5 sm:px-6 pt-0 pb-4 border-b border-border/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Left: Floating Avatar + Name & Meta aligned horizontally */}
                <div className="flex items-center gap-4 min-w-0">
                  {/* Avatar alone floats above the banner with negative margin */}
                  <div className="-mt-12 sm:-mt-14 shrink-0 relative z-20">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-card border-4 border-card shadow-xl overflow-hidden flex items-center justify-center text-3xl font-black text-primary">
                      {avatarImg ? (
                        <img
                          src={avatarImg}
                          alt={displayName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : isCommunity ? (
                        <div className="w-full h-full bg-emerald-500/10 flex items-center justify-center">
                          <Users2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      ) : (
                        <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                          <Building2 className="w-9 h-9 text-primary" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Name and Meta in Card Body */}
                  <div className="space-y-1 min-w-0 pt-1 sm:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="heading-h3 text-foreground font-black truncate max-w-full">
                        {displayName}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${isCommunity
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-primary/10 text-primary border-primary/20"
                          }`}
                      >
                        {isCommunity ? (
                          <Users2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        )}
                        <span>{isCommunity ? "Community Trip Organizer" : "Verified Tour Operator"}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted-foreground font-medium">
                      {location ? (
                        <span className="flex items-center gap-1 truncate max-w-[220px]">
                          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{location}</span>
                        </span>
                      ) : null}
                      {location && rating ? <span>•</span> : null}
                      {rating ? (
                        <span className="flex items-center gap-1 text-amber-500 font-bold shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          {rating} ({reviewsCount} {reviewsCount === 1 ? "review" : "reviews"})
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>


              </div>
            </div>
          </div>

          {/* Modal Body & Active Departures (Scrollable) */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
            {/* Active Scheduled Departures Grid */}
            <div className="space-y-4">
              {loading ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Loading upcoming trips...
                </div>
              ) : organizerTrips.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-border text-center text-muted-foreground text-xs">
                  No active departures currently listed.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {organizerTrips.map((t, idx) => (
                    <div
                      key={t.trip_id || idx}
                      className="p-3 rounded-2xl border border-border bg-card hover:border-primary/50 transition-all flex gap-3 group shadow-2xs"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted shrink-0">
                        <img
                          src={
                            t.cover_url ||
                            t.cover_image ||
                            "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=400&q=80"
                          }
                          alt={t.title || t.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="caption text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-primary" />
                            <span className="truncate">{t.destination || t.location || "India"}</span>
                          </div>
                          <h5 className="font-bold text-xs text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                            {t.title || t.name}
                          </h5>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-xs">
                          <span className="font-black text-foreground">
                            {isCommunity ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                                {t.joined_members || 6} spots filled
                              </span>
                            ) : (t.unit_price || t.price_per_person) > 0 ? (
                              `₹${Number(t.unit_price || t.price_per_person).toLocaleString("en-IN")}`
                            ) : (
                              "Inquire"
                            )}
                          </span>
                          <Link
                            to={getPublicTripUrl(t)}
                            onClick={onClose}
                            className="btn btn-primary btn-sm px-2.5 py-0.5 text-[11px] h-7"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-muted/40 border-t border-border flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="caption text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>
                {isCommunity
                  ? "Protected by MyGroupTrip Peer Safety & Community Guidelines"
                  : "Verified and protected by MyGroupTrip Operator Guarantee"}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary btn-sm px-5 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
