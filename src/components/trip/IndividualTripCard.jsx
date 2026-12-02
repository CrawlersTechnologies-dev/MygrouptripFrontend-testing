import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  MoreVertical,
  Pencil,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Car,
  Compass,
  Tent,
  Mountain,
  Eye,
  ChevronLeft,
  ChevronRight,
  Settings as SettingsIcon,
  Sparkles,
  Lock,
} from "lucide-react";

import { getTripLifecycle } from "@/lib/tripLifecycle";
import { formatShortCity, capitalizeTitle, getPublicTripUrl } from "@/lib/utils";
import UserAvatar from "@/components/UserAvatar";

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

function formatHumanDate(travelDate, travelTime) {
  if (!travelDate) return "Flexible Date";
  try {
    const dateStr = typeof travelDate === "string" ? travelDate.split("T")[0] : new Date(travelDate).toISOString().split("T")[0];
    const parts = dateStr.split("-").map((n) => parseInt(n, 10));
    if (parts.length < 3) return travelDate;
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const timeStr = travelTime ? ` · ${travelTime}` : "";

    if (dateObj.getTime() === today.getTime()) {
      return `Today${timeStr}`;
    }
    if (dateObj.getTime() === tomorrow.getTime()) {
      return `Tomorrow${timeStr}`;
    }

    const monthStr = dateObj.toLocaleDateString("en-US", { month: "short" });
    const dayNum = dateObj.getDate();
    return `${dayNum} ${monthStr}${timeStr}`;
  } catch (e) {
    return travelDate;
  }
}

function getCategoryBadge(vehicleType, category) {
  const cat = (category || vehicleType || "").toLowerCase();
  if (cat.includes("trek") || cat.includes("hike")) {
    return { label: "TREKKING", icon: Mountain };
  }
  if (cat.includes("camp")) {
    return { label: "CAMPING", icon: Tent };
  }
  if (cat.includes("convoy") || cat.includes("car")) {
    return { label: "ROAD TRIP", icon: Car };
  }
  return { label: "COMMUNITY TRIP", icon: Compass };
}

/**
 * Individual Trip Card (Personal / Community / Friend Trips)
 * Links directly to the collaborative trip workspace (/user/trips/:tripId)
 */
export default function IndividualTripCard({
  trip,
  currentUser,
  isExploreView = false,
  onEdit = null,
  onSettings = null,
  onDelete = null,
}) {
  const router = useRouter();
  const t = trip;

  const currentUserId = currentUser?.user_id || currentUser?.id || currentUser?._id;
  const isHost = Boolean(
    currentUserId &&
    (t.leader_id === currentUserId ||
      t.creator_id === currentUserId ||
      t.created_by === currentUserId ||
      t.user_id === currentUserId ||
      t.is_creator ||
      t.is_leader)
  );

  const reqStat = (t.user_request_status || t.request_status || "").toLowerCase();
  const isApprovedMember = reqStat === "approved" || Boolean(t.is_member || t.is_joined || (!isExploreView && t.is_personal));
  const isJoinedMember = isHost || isApprovedMember;
  const isPendingReq = !isJoinedMember && (reqStat === "pending" || reqStat === "requested");
  const isRejectedReq = !isJoinedMember && reqStat === "rejected";

  const isPrivateTrip = t.visibility === "private" || t.is_private;
  const isLeaderOrAdmin = isHost || String(currentUser?.role || "").toUpperCase() === "ADMIN";
  const lifecycle = getTripLifecycle(t, isJoinedMember);
  const isCompleted = lifecycle.isCompleted;
  const isCancelled = lifecycle.isCancelled;
  const isActive = lifecycle.isStarted || t.status === "active";

  const memberCount = Number(t.member_count ?? 1);
  const maxMembers = t.max_members ? Number(t.max_members) : null;
  const isFull = lifecycle.isSoldOut || (maxMembers != null && memberCount >= maxMembers);
  const spotsLeft = maxMembers != null ? lifecycle.spotsLeft : null;

  const fromCity = formatShortCity(t.start_location);
  const toCity = formatShortCity(t.destination);

  const coverUrl = t.cover_url || t.image_url || t.picture || t.cover_image;
  const rawImages = Array.isArray(t.images) && t.images.length > 0
    ? t.images
    : (coverUrl ? [coverUrl] : []);
  const imagesList = Array.from(new Set(rawImages.filter((img) => Boolean(img) && typeof img === "string")));
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [failedImages, setFailedImages] = useState({});

  const prevSlide = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === 0 ? imagesList.length - 1 : prev - 1));
  };

  const nextSlide = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === imagesList.length - 1 ? 0 : prev + 1));
  };

  const activeImage = imagesList[currentSlideIdx] || coverUrl;
  const isImageFailed = activeImage ? Boolean(failedImages[activeImage]) : false;
  const categoryInfo = getCategoryBadge(t.vehicle_type, t.category);
  const CategoryIcon = categoryInfo.icon;

  const leaderName = t.leader_name || t.leader?.name || "Organizer";
  const leaderPic = t.leader_picture || t.leader?.picture;
  const avatarUrl = getAvatarUrl(leaderPic, leaderName, isHost ? currentUser : null);

  const targetTripId = t.public_trip_id || t.slug || t.trip_id;
  const publicOverviewUrl = getPublicTripUrl(t);
  // This card is rendered inside the signed-in Trips area. Use its client-side
  // overview route so cards do not depend on the server's public-slug lookup.
  const overviewUrl = targetTripId
    ? `/user/trips/${encodeURIComponent(targetTripId)}/overview`
    : publicOverviewUrl;

  // Approved members and hosts enter the collaborative workspace; pending/non-joined users view the public Overview
  const targetLink = isJoinedMember ? `/user/trips/${targetTripId}` : publicOverviewUrl;

  return (
    <Card
      className="relative border border-border/70 rounded-3xl shadow-xs hover:shadow-md hover:border-primary/30 transition-all duration-300 flex flex-col justify-between h-full bg-card overflow-hidden group"
      data-testid={`individual-trip-card-${t.trip_id}`}
    >
      <div>
        {/* 1. Cover Image Section with Photo Slider */}
        <div className="relative w-full h-44 bg-gradient-to-br from-primary/80 via-primary/60 to-purple-900/80 overflow-hidden shrink-0">
          {activeImage && !isImageFailed ? (
            <img
              src={activeImage}
              alt={`${t.name} photo ${currentSlideIdx + 1}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={() => {
                if (activeImage) {
                  setFailedImages((prev) => ({ ...prev, [activeImage]: true }));
                }
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-white/90 bg-gradient-to-br from-primary/90 to-purple-950/80">
              <CategoryIcon className="w-10 h-10 mb-1 opacity-80" />
              <span className="text-xs font-medium tracking-wide uppercase opacity-70">Community Trip</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

          {/* Slider Controls */}
          {imagesList.length > 1 && (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
                onClick={prevSlide}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
                onClick={nextSlide}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>

              <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-0.5 z-20">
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
                      className={`h-2 rounded-full transition-all duration-300 block ${idx === currentSlideIdx ? "w-5 bg-white shadow-xs" : "w-2 bg-white/60 hover:bg-white/90"
                        }`}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Top Overlay Badges */}
          <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2 z-10" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge className="bg-blue-600/80 backdrop-blur-md text-white border border-white/10 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1 shadow-sm cursor-default">
                <Users className="w-3.5 h-3.5 shrink-0" /> Community
              </Badge>

              {t.joining_open === false && !isCompleted && !isCancelled && (
                <Badge className="bg-rose-500/90 text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1 shadow-sm cursor-default">
                  <Lock className="w-2.5 h-2.5" /> Closed
                </Badge>
              )}

              {isPrivateTrip ? (
                <Badge className="bg-black/60 backdrop-blur-md text-white/90 border-0 text-[10px] px-2 py-0.5 rounded-full cursor-default">
                  🔒 Private
                </Badge>
              ) : (
                <Badge className="bg-emerald-600/80 backdrop-blur-md text-white border-0 font-bold text-[10px] px-2 py-0.5 rounded-full cursor-default">
                  🌐 Public
                </Badge>
              )}

              {isActive && (
                <Badge className="bg-red-600 text-white border-none font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 shrink-0 flex items-center gap-1 animate-pulse cursor-default">
                  <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" /> LIVE
                </Badge>
              )}
            </div>

            {/* Top-Right Menu or Status */}
            <div className="shrink-0 flex items-center gap-1">
              {isHost ? (
                <div className="flex items-center gap-1.5">
                  <Badge onClick={(e) => e.stopPropagation()} className="bg-[hsl(var(--community))] backdrop-blur-md text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm cursor-default select-none">
                    👑 Host
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/10 backdrop-blur-md cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52 rounded-2xl bg-card border-border shadow-lg p-1" onClick={(e) => e.stopPropagation()}>
                      {onEdit && isLeaderOrAdmin && (
                        <DropdownMenuItem onClick={() => onEdit(t)} className="rounded-xl font-bold text-xs py-2">
                          <Pencil className="w-3.5 h-3.5 mr-2 text-[hsl(var(--community))]" /> Edit Trip
                        </DropdownMenuItem>
                      )}
                      {onSettings && isLeaderOrAdmin && (
                        <DropdownMenuItem onClick={() => onSettings(t)} className="rounded-xl font-bold text-xs py-2">
                          <SettingsIcon className="w-3.5 h-3.5 mr-2 text-[hsl(var(--community))]" /> Trip Settings
                        </DropdownMenuItem>
                      )}
                      {onDelete && isLeaderOrAdmin && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onDelete(t)} className="text-destructive font-bold rounded-xl text-xs py-2 text-black">
                            <Trash2 className="w-3.5 h-3.5 mr-2 text-[hsl(var(--community))]" /> Delete Trip
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : isJoinedMember ? (
                <Badge className="bg-emerald-600 backdrop-blur-md text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm">
                  ✓ Joined
                </Badge>
              ) : isPendingReq ? (
                <Badge className="bg-amber-500 backdrop-blur-md text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm">
                  ⏳ Join Request Sent
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {/* 2. Card Body */}
        <div className="p-5 space-y-3.5">
          {/* Route Header */}
          <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[hsl(var(--community))]" />
            <span className="truncate flex items-center gap-1.5">
              <span className="text-[hsl(var(--community))] font-bold">{fromCity || "Start"}</span>
              <ArrowRight className="w-3 h-3 shrink-0 text-muted-foreground" />
              <strong className="text-foreground font-black">{toCity || t.destination || "Destination"}</strong>
            </span>
          </div>

          {/* Trip Title */}
          <h3 className="font-display text-lg font-black tracking-tight text-foreground line-clamp-1 leading-snug">
            {capitalizeTitle(t.name)}
          </h3>

          {/* Details (Date & Members) */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 pb-2 border-b border-border/50">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Calendar className="w-3.5 h-3.5 text-[hsl(var(--community))] shrink-0" />
              <span>{formatHumanDate(t.travel_date, t.travel_time)}</span>
            </div>

            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Users className="w-3.5 h-3.5 text-[hsl(var(--community))] shrink-0" />
              <span>
                {memberCount}{maxMembers ? ` / ${maxMembers}` : ""} joined
                {isFull && <span className="text-destructive font-bold ml-1">· Full</span>}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Card Footer */}
      <div className="px-5 pb-5 pt-1 space-y-3">
        {/* Organizer Row */}
        <div className="flex items-center justify-between text-xs text-muted-foreground gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
            <UserAvatar
              src={isHost ? (currentUser?.picture || leaderPic) : leaderPic}
              name={isHost ? (currentUser?.name || leaderName) : leaderName}
              size="xs"
              className="w-6 h-6 ring-1 ring-primary/30 shadow-2xs shrink-0"
            />
            <span className="truncate text-xs font-medium">
              {isHost ? (
                <span>👑 Hosted by <strong className="text-foreground font-bold">You</strong></span>
              ) : (
                <span>Hosted by <strong className="text-foreground font-bold">{leaderName}</strong></span>
              )}
            </span>
          </div>
        </div>

        {/* Action Button: Direct Trip Entry or Join */}
        <div className="pt-1">
          {isCancelled ? (
            <Button
              size="sm"
              variant="outline"
              disabled
              className="w-full rounded-xl font-bold bg-destructive/10 text-destructive border-destructive/30 text-xs h-10"
            >
              Cancelled
            </Button>
          ) : isCompleted ? (
            <Link href={`/user/trips/${targetTripId}`} className="w-full" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" className="w-full rounded-xl font-bold bg-purple-600 hover:bg-purple-700 text-white text-xs h-10 gap-1.5 shadow-sm cursor-pointer">
                <Sparkles className="w-3.5 h-3.5" /> View Memories
              </Button>
            </Link>
          ) : isHost ? (
            <div className="flex items-center gap-2">
              <Link href={overviewUrl} className="flex-1" onClick={(e) => e.stopPropagation()}>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full rounded-xl font-bold border-border bg-card hover:bg-muted text-foreground text-xs h-10 gap-1.5 cursor-pointer shadow-2xs"
                  data-testid={`card-overview-btn-${t.trip_id}`}
                >
                  <Eye className="w-3.5 h-3.5 text-muted-foreground" /> Overview
                </Button>
              </Link>
              <Link href={`/user/trips/${targetTripId}`} className="flex-1" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" className="w-full rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-10 gap-1.5 shadow-sm cursor-pointer">
                  👑 Open Trip <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          ) : isJoinedMember ? (
            <div className="flex items-center gap-2">
              <Link href={overviewUrl} className="flex-1" onClick={(e) => e.stopPropagation()}>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full rounded-xl font-bold border-border bg-card hover:bg-muted text-foreground text-xs h-10 gap-1.5 cursor-pointer shadow-2xs"
                  data-testid={`card-overview-btn-${t.trip_id}`}
                >
                  <Eye className="w-3.5 h-3.5 text-muted-foreground" /> Overview
                </Button>
              </Link>
              <Link href={`/user/trips/${targetTripId}`} className="flex-1" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" className="w-full rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-10 gap-1.5 shadow-sm cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Open Trip <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          ) : isPendingReq ? (
            <Link href={overviewUrl} className="w-full" onClick={(e) => e.stopPropagation()}>
              <Button
                size="sm"
                variant="outline"
                className="w-full rounded-xl font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 text-xs h-10 gap-1.5 cursor-pointer shadow-xs"
              >
                ⏳ Join Request Sent · View Overview <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          ) : isRejectedReq ? (
            <Button size="sm" variant="outline" disabled className="w-full rounded-xl font-bold text-muted-foreground text-xs h-10">
              Declined ✕
            </Button>
          ) : t.joining_open === false ? (
            <Button size="sm" variant="outline" disabled className="w-full rounded-xl font-bold bg-rose-500/10 text-rose-600 border-rose-500/30 text-xs h-10 gap-1">
              Joining Closed 🔒
            </Button>
          ) : (
            <Link href={overviewUrl} className="w-full" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" className="w-full rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-10 gap-1.5 shadow-sm cursor-pointer">
                {t.join_mode === "approval_required" ? "Request to Join" : "Join Trip"} <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
