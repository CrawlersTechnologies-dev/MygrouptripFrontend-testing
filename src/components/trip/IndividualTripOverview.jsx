import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AppLink as Link, useAppNavigate } from "@/components/AppRouter";
import { requestToJoinTrip, updateJoinRequestStatus, updateTripSettings, api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import TripShareDialog from "@/components/TripShareDialog";
import BookingStatusToggle from "@/components/trip/BookingStatusToggle";
import TripSettingsDialog from "@/components/trip/TripSettingsDialog";
import { useCart } from "@/contexts/CartContext";
import { setPendingRedirect } from "@/lib/safeRedirect";
import { getPublicTripUrl } from "@/lib/utils";
import { wishlistKey } from "@/lib/wishlist";
import UserAvatar from "@/components/UserAvatar";
import {
  ArrowLeft, Clock, Users, Route as RouteIcon, Loader2, AlertCircle, Rocket, CheckCircle2,
  MapPin, Calendar, BookOpen, Key, Check, X, ShieldCheck, ArrowRight, Sparkles,
  MessageSquare, ListChecks, Compass, Info, Share2, ChevronLeft, ChevronRight,
  Car, Lock, Unlock, Heart, Settings as SettingsIcon,
} from "lucide-react";

function formatPostedDate(iso) {
  if (!iso) return "Recently";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  } catch (e) {
    return "Recently";
  }
}

function getAvatarUrl(picture, name, currentUser) {
  if (picture && typeof picture === "string" && picture.trim().length > 0) {
    return picture;
  }
  if (currentUser?.picture && typeof currentUser.picture === "string" && currentUser.picture.trim().length > 0) {
    return currentUser.picture;
  }
  const displayName = name || currentUser?.name || "Organizer";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=002FA7&color=ffffff&bold=true`;
}

export default function IndividualTripOverview({
  summary,
  tripId,
  user,
  joinRequests = [],
  loadingRequests = false,
  onRefresh,
}) {
  const navigate = useAppNavigate();
  const location = useLocation();
  const [requesting, setRequesting] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [openShareDialog, setOpenShareDialog] = useState(false);
  const { isInCart, toggleSavedItem } = useCart();
  const publicTripId = summary.public_trip_id || summary.slug || summary.trip_id || summary.id || tripId;
  const savedKey = wishlistKey("TRIP", publicTripId);
  const isSaved = isInCart(savedKey);
  const [openSettings, setOpenSettings] = useState(false);
  const [settingsTrip, setSettingsTrip] = useState(null);
  const [extraMembers, setExtraMembers] = useState([]);

  const isHost = Boolean(user?.user_id && (summary.leader_id === user.user_id || summary.creator_id === user.user_id));
  const isJoiningOpen = summary.joining_open !== false;
  const [togglingBooking, setTogglingBooking] = useState(false);
  const status = summary.user_request_status;
  const isMemberOrHost = isHost || status === "approved" || summary.is_joined;
  const maxCapacity = summary.max_members || "Unlimited";
  const postedDate = formatPostedDate(summary.created_at);

  useEffect(() => {
    if (tripId && isMemberOrHost) {
      api.get(`/trips/${tripId}/members`).then((res) => {
        if (Array.isArray(res?.data)) setExtraMembers(res.data);
      }).catch(() => { });
    }
  }, [tripId, isMemberOrHost]);

  const displayMembers = (Array.isArray(summary.members) && summary.members.length > 0)
    ? summary.members
    : extraMembers;

  const joinedTravelers = (Array.isArray(displayMembers) ? displayMembers : [])
    .filter((m) => (m.user_id || m.id) !== summary.leader_id && (m.user_id || m.id) !== summary.creator_id);

  const coverUrl = summary.cover_url || summary.image_url || summary.picture || summary.cover_image;
  const rawImages = Array.isArray(summary.images) && summary.images.length > 0
    ? summary.images
    : (coverUrl ? [coverUrl] : []);
  const imagesList = Array.from(new Set(rawImages.filter((img) => Boolean(img) && typeof img === "string")));

  const prevSlide = (e) => {
    if (e) e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === 0 ? imagesList.length - 1 : prev - 1));
  };

  const nextSlide = (e) => {
    if (e) e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === imagesList.length - 1 ? 0 : prev + 1));
  };

  const handleToggleBooking = async (newOpen) => {
    setTogglingBooking(true);
    try {
      await updateTripSettings(tripId, { joining_open: newOpen });
      toast.success(newOpen ? "Bookings opened for this trip! 🎉" : "Bookings closed for this trip 🔒");
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || "Failed to update booking status.");
    } finally {
      setTogglingBooking(false);
    }
  };

  const handleUpdateRequest = async (userId, newStatus) => {
    setProcessingId(userId);
    try {
      await updateJoinRequestStatus(tripId, userId, newStatus);
      toast.success(`Request ${newStatus === "approved" ? "approved" : "rejected"}!`);
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || "Failed to update request.");
    } finally {
      setProcessingId(null);
    }
  };

  // Opens TripSettingsDialog instantly with non-blocking background refresh for full authoritative details
  const openTripSettings = () => {
    setSettingsTrip(summary);
    setOpenSettings(true);
    api.get(`/trips/${tripId}`)
      .then((res) => {
        if (res?.data?.trip_id) setSettingsTrip(res.data);
      })
      .catch(() => { });
  };

  const handleJoin = async () => {
    if (!user?.user_id) {
      toast.info("Please sign in or register to join this community trip!");
      const targetUrl = getPublicTripUrl(summary);
      setPendingRedirect(targetUrl);
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`);
      return;
    }

    setRequesting(true);
    try {
      const res = await requestToJoinTrip(tripId, summary?.vehicle_type || "Car");
      toast.success(res?.message || "Join request submitted!");
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || "Unable to join trip.");
    } finally {
      setRequesting(false);
    }
  };

  const activeImage = imagesList[currentSlideIdx] || coverUrl;
  const isImageFailed = activeImage ? Boolean(failedImages[activeImage]) : false;

  const cartItem = {
    key: savedKey,
    type: "trip",
    item_type: "TRIP",
    refId: publicTripId,
    title: summary.name || "Trip",
    image: activeImage || coverUrl,
    price: null,
    isCommunity: true,
    quantity: 1,
    url: getPublicTripUrl(summary),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-5 font-sans sm:px-6 sm:py-6">
      {/* Header Bar with Favorite & Share Options */}
      <div className="flex-col md:flex-row items-start flex md:items-center justify-between gap-2 mb-2">
        <Button
          variant="ghost"
          onClick={() => {
            if (window.history.length > 1) {
              navigate(-1);
            } else {
              navigate(user ? "/user/trips" : "/community-trips");
            }
          }}
          className="rounded-xl font-semibold hover:bg-muted cursor-pointer sm:hidden"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <nav aria-label="Breadcrumb" className="hidden flex-wrap items-center gap-1.5 text-[13px] font-semibold text-slate-500 sm:flex">
          <Link to="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link to="/community-trips" className="hover:text-slate-900">Community trips</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-w-[260px] truncate text-slate-800" aria-current="page">{summary.name}</span>
        </nav>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => toggleSavedItem(cartItem)}
            className={`rounded-xl font-bold gap-1.5 text-xs h-9 px-3 cursor-pointer transition-all ${isSaved
              ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-600 scale-105"
              : "border-border text-muted-foreground hover:text-foreground"
              }`}
            title={isSaved ? "Saved to wishlist" : "Save to wishlist"}
          >
            <Heart className={`w-4 h-4 transition-transform ${isSaved ? "fill-rose-500 text-rose-500 scale-110" : ""}`} />
            <span>{isSaved ? "Saved" : "Save"}</span>
          </Button>

          <Button variant="outline" onClick={() => setOpenShareDialog(true)} className="rounded-xl font-bold gap-2 text-xs h-9" data-testid="share-trip-btn">
            <Share2 className="w-4 h-4 text-primary" /> Share Trip
          </Button>

          {isHost && (
            <Button
              variant="outline"
              onClick={openTripSettings}
              className="rounded-xl font-bold gap-2 text-xs h-9"
              data-testid="overview-trip-settings-btn"
            >
              <SettingsIcon className="w-4 h-4 text-primary" /> Trip Settings
            </Button>
          )}
        </div>
      </div>

      {/* 1. Hero Card */}
      <Card className="overflow-hidden rounded-[28px] border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.08)] space-y-0">
        {/* Cover Image Banner with Multi-Photo Slider */}
        {activeImage && !isImageFailed ? (
          <div className="group relative h-64 w-full overflow-hidden bg-slate-800 sm:h-80 md:h-[420px]">
            <img
              src={activeImage}
              alt={`${summary.name} photo ${currentSlideIdx + 1}`}
              className="w-full h-full object-cover transition-all duration-300"
              onError={() => {
                if (activeImage) {
                  setFailedImages((prev) => ({ ...prev, [activeImage]: true }));
                }
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 to-transparent" />

            {/* Slider Controls */}
            {imagesList.length > 1 && (
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20"
                  onClick={prevSlide}
                  data-testid="overview-prev-slide-btn"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20"
                  onClick={nextSlide}
                  data-testid="overview-next-slide-btn"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>

                {/* Slider Dots */}
                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-0.5 z-20">
                  {imagesList.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setCurrentSlideIdx(idx); }}
                      className="p-1 cursor-pointer flex items-center justify-center focus:outline-none"
                      title={`View photo ${idx + 1}`}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <span
                        className={`h-2 rounded-full transition-all duration-300 block ${idx === currentSlideIdx ? "w-5 bg-white shadow-md" : "w-2 bg-white/60 hover:bg-white/90"
                          }`}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="h-44 w-full bg-gradient-to-br from-primary/80 via-primary/60 to-purple-900/80 p-6 flex flex-col justify-end text-white relative">
            <div className="text-xs font-bold uppercase tracking-wider opacity-80 mb-1">Personal Peer Trip</div>
            <div className="font-display text-2xl font-black">{summary.name}</div>
          </div>
        )}

        <div className="p-6 md:p-8 space-y-4">
          {/* Organizer Top Profile Banner */}
          <div className="flex items-center gap-3 pb-3 border-b border-border/50">
            <UserAvatar
              src={isHost ? (user?.picture || summary.leader_picture) : summary.leader_picture}
              name={isHost ? (user?.name || summary.leader_name) : summary.leader_name}
              size="md"
              className="w-10 h-10 ring-2 ring-primary/40 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground font-medium">Hosted by</span>
                <span className="font-bold text-foreground text-sm truncate">
                  {isHost ? "You" : (summary.leader_name || "Organizer")}
                </span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              </div>
              <div className="text-[11px] text-muted-foreground">Peer Group Organizer • {postedDate}</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {isHost ? (
                <Badge className="bg-amber-500/15 text-amber-700 border border-amber-500/30 font-bold">You are the host</Badge>
              ) : isMemberOrHost ? (
                <Badge className="bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 font-bold">You have joined</Badge>
              ) : (
                <Badge className="border border-indigo-200 bg-indigo-50 font-bold text-indigo-700 hover:bg-indigo-50">Community trip · Free to join</Badge>
              )}
              {isJoiningOpen ? (
                <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 font-bold text-xs">
                  🟢 Booking Open
                </Badge>
              ) : (
                <Badge className="bg-red-500/15 text-red-600 border border-red-500/30 font-bold text-xs">
                  🔒 Booking Closed
                </Badge>
              )}
              <Badge variant="outline" className="text-xs font-semibold">
                {summary.visibility === "public" ? "🌐 Public" : "🔒 Private"}
              </Badge>
              {summary.vehicle_type && (
                <Badge variant="secondary" className="text-xs font-semibold gap-1 bg-muted">
                  <Car className="w-3 h-3 text-primary" /> {summary.vehicle_type}
                </Badge>
              )}
            </div>
          </div>

          <h1 className="text-[26px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[34px]">{summary.name}</h1>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-muted/50 border border-border/50">
              <div className="flex items-center gap-2 text-primary font-bold">
                <Users className="w-4 h-4" />
                <span>{summary.member_count} / {maxCapacity}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">Joined Travelers</div>
            </div>

            <div className="p-4 rounded-2xl bg-muted/50 border border-border/50">
              <div className="flex items-center gap-2 text-emerald-500 font-bold truncate">
                <Calendar className="w-4 h-4 shrink-0" />
                <span className="truncate">{summary.travel_date || "Upcoming"}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">Departure Schedule</div>
            </div>
          </div>

          {/* Host Booking Open/Close Control Box */}
          {isHost && (
            <BookingStatusToggle
              tripId={tripId}
              trip={summary}
              isOpen={isJoiningOpen}
              onStatusChange={() => {
                if (onRefresh) onRefresh();
              }}
              variant="card"
              className="mt-3"
            />
          )}

          {/* Non-host Notice when Booking Closed */}
          {!isHost && !isJoiningOpen && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-2.5 text-xs font-medium text-red-600 dark:text-red-400 mt-3">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Bookings are currently <strong>closed</strong> for this trip. The organizer is not accepting new travelers at this time.</span>
            </div>
          )}
        </div>
      </Card>

      {/* 2. 📍 Route & Destination */}
      {(summary.start_location || summary.destination) && (
        <Card className="p-6 rounded-3xl border-border bg-card space-y-2">
          <h3 className="font-display text-base font-bold flex items-center gap-2 text-foreground">
            <RouteIcon className="w-4 h-4 text-primary" /> Route & Destination
          </h3>
          <div className="flex items-center gap-3 pt-2">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                <span>Start Point</span>
                <ArrowRight className="w-3 h-3 text-muted-foreground/60" />
                <span>Destination</span>
              </div>
              <div className="text-sm sm:text-base font-bold text-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{summary.start_location || "Start Location"}</span>
                <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                <span>{summary.destination || "Destination"}</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 3. 📅 Schedule & Departure */}
      {(summary.travel_date || summary.travel_time) && (
        <Card className="p-6 rounded-3xl border-border bg-card space-y-2">
          <h3 className="font-display text-base font-bold flex items-center gap-2 text-foreground">
            <Clock className="w-4 h-4 text-emerald-500" /> Schedule & Time
          </h3>
          <div className="flex items-center gap-3 pt-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Date & Departure Time</div>
              <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
                {summary.travel_date}{summary.travel_time ? ` at ${summary.travel_time}` : ""}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 4. 📖 About this trip */}
      <Card className="p-6 rounded-3xl border-border bg-card space-y-3">
        <h3 className="font-display text-base font-bold flex items-center gap-2 text-foreground">
          <BookOpen className="w-4 h-4 text-primary" /> About This Trip
        </h3>
        {Boolean(summary.description?.trim()) ? (
          <p className="text-xs sm:text-sm text-foreground/90 font-sans leading-relaxed whitespace-pre-line">
            {summary.description}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground italic">No trip description provided.</p>
        )}
        <div className="flex items-center gap-2 flex-wrap pt-2">
          <div className="px-3 py-1.5 rounded-xl bg-muted text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-primary" /> Max Capacity: {maxCapacity}
          </div>
          {(summary.invite_code || summary.code) && (
            <div className="px-3 py-1.5 rounded-xl bg-muted text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-primary" /> Invite Code: {summary.invite_code || summary.code}
            </div>
          )}
        </div>
      </Card>

      {/* 5. 👥 People & Pending Join Requests */}
      <Card className="p-6 rounded-3xl border-border bg-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-foreground">👥 People Joined</h3>
          <Badge className="bg-primary/10 text-primary font-bold text-xs">
            {summary.member_count} / {maxCapacity}
          </Badge>
        </div>

        <div className="space-y-3">
          {/* 1. Trip Organizer */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border border-border/40">
            <div className="flex items-center gap-3">
              <UserAvatar
                src={isHost ? (user?.picture || summary.leader_picture) : summary.leader_picture}
                name={isHost ? (user?.name || summary.leader_name) : summary.leader_name}
                size="sm"
                className="w-9 h-9 ring-1 ring-primary/30 shrink-0"
              />
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  {summary.leader_name}
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div className="text-xs text-muted-foreground">Trip Organizer</div>
              </div>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs">Organizer</Badge>
          </div>

          {/* 2. Joined Travelers — names shown only to logged-in users */}
          {user?.user_id ? (
            joinedTravelers.map((mem) => {
              const memId = mem.user_id || mem.id;
              return (
                <div key={memId} className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      src={mem.picture}
                      name={mem.name}
                      size="sm"
                      className="w-9 h-9 ring-1 ring-emerald-500/30 shrink-0"
                    />
                    <div>
                      <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                        {mem.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {mem.vehicle_type ? `Traveler · ${mem.vehicle_type}` : "Joined Traveler"}
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-600/30 text-xs font-semibold">
                    ✓ Joined
                  </Badge>
                </div>
              );
            })
          ) : joinedTravelers.length > 0 ? (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border border-border/40">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-foreground">{joinedTravelers.length} {joinedTravelers.length === 1 ? "Traveler" : "Travelers"} Joined</div>
                  <div className="text-xs text-muted-foreground">Sign in to see who's joined</div>
                </div>
              </div>
              <Users className="w-4 h-4 text-muted-foreground" />
            </div>
          ) : null}
        </div>

        {/* Pending Requests for Host */}
        {isHost && (joinRequests.length > 0 || loadingRequests) && (
          <div className="pt-4 mt-4 border-t border-border/60 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                📋 {joinRequests.length} Pending Join Requests
              </h4>
              {loadingRequests && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
            </div>

            {joinRequests.map((req, idx) => (
              <div key={req.user_id || req.id || idx} className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                    {(req.name || req.username || "A")[0]}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-foreground">{req.name || req.username || "Applicant"}</div>
                    <div className="text-[11px] text-amber-600 font-semibold">Wants to join</div>
                  </div>
                </div>

                {processingId === (req.user_id || req.id) ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                ) : (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-3"
                      onClick={() => handleUpdateRequest(req.user_id || req.id, "approved")}
                    >
                      <Check className="w-3.5 h-3.5 mr-1" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-destructive hover:bg-destructive/10 rounded-xl text-xs font-bold px-2.5"
                      onClick={() => handleUpdateRequest(req.user_id || req.id, "rejected")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 6. Sticky CTA Bar */}
      <div className="pt-2 sticky bottom-4 z-20">
        <Card className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-[0_20px_50px_rgba(15,23,42,0.18)] backdrop-blur-md md:flex-row md:items-center md:px-6">
          <div>
            {isHost || isMemberOrHost || status === "pending" ? (
              <>
                <div className="text-xs font-semibold text-slate-500">Your status</div>
                <div className="text-base font-extrabold text-slate-900">
                  {isHost ? "You are the organiser" : isMemberOrHost ? "You are a member" : "Request sent, waiting for the host"}
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-semibold text-slate-500">Joining fee</div>
                <div className="flex items-baseline gap-2"><span className="text-xl font-extrabold text-emerald-700">Free</span><span className="text-xs font-semibold text-slate-500">· the host approves each request</span></div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isMemberOrHost ? (
              <>
                <Link to={`/user/trips/${tripId}`}>
                  <Button className="rounded-xl font-bold text-xs h-10 px-5 bg-primary text-primary-foreground shadow-md gap-1.5">
                    <Rocket className="w-4 h-4" /> Open Workspace
                  </Button>
                </Link>
                {isHost && (
                  <Button
                    variant="outline"
                    onClick={openTripSettings}
                    className="rounded-xl font-bold text-xs h-10 px-4 border-border gap-1.5"
                    data-testid="overview-cta-settings-btn"
                  >
                    <SettingsIcon className="w-3.5 h-3.5" /> Settings
                  </Button>
                )}
              </>
            ) : status === "pending" ? (
              <Button disabled variant="outline" className="rounded-xl text-xs font-bold h-10 px-4 border-amber-500/40 text-amber-600 bg-amber-500/10">
                <Clock className="w-4 h-4 mr-1.5 animate-pulse" /> Awaiting Approval
              </Button>
            ) : !isJoiningOpen ? (
              <Button
                disabled
                variant="outline"
                className="rounded-xl text-xs font-bold h-10 px-5 border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/10 cursor-not-allowed"
              >
                <Lock className="w-3.5 h-3.5 mr-1.5" /> Booking Closed
              </Button>
            ) : (
              <Button
                onClick={handleJoin}
                disabled={requesting || summary.is_full}
                className="h-12 rounded-2xl bg-indigo-600 px-7 text-sm font-extrabold text-white shadow-md hover:bg-indigo-700"
              >
                {requesting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                ) : summary.is_full ? (
                  "Trip Full"
                ) : (
                  "Join trip"
                )}
              </Button>
            )}
          </div>
        </Card>
      </div>

      <TripShareDialog
        open={openShareDialog}
        onOpenChange={setOpenShareDialog}
        tripId={tripId}
        tripName={summary.name}
        inviteCode={summary.invite_code || summary.code}
      />

      <TripSettingsDialog
        open={openSettings}
        onOpenChange={setOpenSettings}
        trip={settingsTrip}
        isLeader={isHost}
        onUpdated={onRefresh}
      />
    </div>
  );
}
