import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import { useAppNavigate as useNavigate, AppLink as Link } from "@/components/AppRouter";
import { getPublicAgencyProfile, getPublicAgencies, api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PARTNER_BASE_URL } from "@/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AgencyBadge, AgencyAvatar } from "@/components/agency/AgencyBadge";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import { generateAgencyMetadata } from "@/lib/seo/metadataGenerators";
import {
  Building2,
  ShieldCheck,
  Star,
  MapPin,
  Globe,
  Phone,
  Mail,
  MessageCircle,
  Calendar,
  Compass,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Users,
  CheckCircle2,
  Sparkles,
  Share2,
  Clock,
  Car,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";
import ChatLaunchButton from "@/components/chat/ChatLaunchButton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getOperatorPublicSlug } from "@/lib/utils";
import { isTripCompleted } from "@/services/marketplace/trips.service";
import { isActiveDeparture } from "@/lib/tripLifecycle";

/**
 * `withSEO` is passed `false` by the App Router route that owns this page's head.
 * `SEOHead` writes through react-helmet-async *after* hydration, which would
 * overwrite the tags `generateMetadata` already emitted in the server HTML. The
 * default keeps the original behaviour for any remaining SPA caller.
 */
export default function PublicAgencyProfile({ slug: slugProp = null, withSEO = true } = {}) {
  const { agency_id, agency_slug, agencySlug, slug } = useParams();
  const identifier = slugProp || slug || agency_slug || agencySlug || agency_id;
  const navigate = useNavigate();
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const { user } = useAuth();
  const { agencyProfile, agencyHostId } = useWorkspace();
  const [agency, setAgency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "trips" | "past_trips" | "reviews" | "about"
  const [isChatOpen, setIsChatOpen] = useState(false);

  const lastFetchedIdRef = React.useRef(null);
  const inFlightFetchRef = React.useRef(null);
  const userRef = React.useRef(user);
  userRef.current = user;
  const agencyProfileRef = React.useRef(agencyProfile);
  agencyProfileRef.current = agencyProfile;
  const agencyHostIdRef = React.useRef(agencyHostId);
  agencyHostIdRef.current = agencyHostId;

  useEffect(() => {
    if (!identifier) return;

    if (identifier === "onboarding" || identifier === "manage") {
      window.location.href = `${PARTNER_BASE_URL}/${identifier === "onboarding" ? "onboarding" : "manage/dashboard"}`;
      return;
    }

    // If this identifier has already been loaded, do not refetch and do not reset loading state
    if (lastFetchedIdRef.current === identifier && agency) {
      return;
    }

    // Prevent duplicate parallel in-flight fetch for the same identifier
    if (inFlightFetchRef.current === identifier) {
      return;
    }

    let cancelled = false;
    inFlightFetchRef.current = identifier;

    async function fetchProfile() {
      try {
        if (!agency) {
          setLoading(true);
        }
        let profile = null;

        // 1. Try fetching via API by identifier (ID or slug)
        try {
          profile = await getPublicAgencyProfile(identifier);
        } catch {
          profile = null;
        }

        // 2. Fetch from getPublicAgencies()
        if (!profile && !cancelled) {
          try {
            const allAgencies = await getPublicAgencies();
            if (Array.isArray(allAgencies)) {
              const normalizedInput = (identifier || "").toLowerCase().replace(/[^a-z0-9]/g, "");
              const match = allAgencies.find((a) => {
                const aSlug = getOperatorPublicSlug(a);
                const nameSlug = (a.display_name || a.business_name || a.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
                return (
                  aSlug === identifier ||
                  aSlug.replace(/[^a-z0-9]/g, "") === normalizedInput ||
                  nameSlug === normalizedInput ||
                  a.host_id === identifier ||
                  a.agency_id === identifier ||
                  a.id === identifier
                );
              });
              if (match) {
                profile = {
                  ...match,
                  display_name: match.display_name || match.business_name || match.name || "Verified Tour Operator",
                  is_verified: true,
                  city: match.city || "",
                  state: match.state || "",
                  bio: match.description || match.about || match.bio || "",
                  upcoming_trips: match.trips || [],
                  recent_reviews: match.recent_reviews || [],
                  rating: Number(match.rating) || 0,
                  logo_url: match.logo_url || match.cover_url || match.picture,
                };
              }
            }
          } catch { }
        }

        // 3. Fallback: Search /trips/explore for matching tour operator
        if (!profile && !cancelled) {
          try {
            const tripsRes = await api.get("/trips/explore").catch(() => null);
            const trips = Array.isArray(tripsRes?.data?.trips)
              ? tripsRes.data.trips
              : Array.isArray(tripsRes?.data)
                ? tripsRes.data
                : [];
            const normalizedInput = (identifier || "").toLowerCase().replace(/[^a-z0-9]/g, "");

            const operatorTrips = trips.filter((t) => {
              const opName = t.host_display_name || t.agency_name || t.host_profile?.display_name || t.agency?.name || t.host?.name || "";
              const opSlug = getOperatorPublicSlug({
                slug: t.host_slug || t.host_profile?.slug,
                name: opName,
                id: t.host_profile_id || t.agency_id || t.leader_id,
              });
              const normalizedOpName = opName.toLowerCase().replace(/[^a-z0-9]/g, "");
              return (
                opSlug === identifier ||
                opSlug.replace(/[^a-z0-9]/g, "") === normalizedInput ||
                normalizedOpName === normalizedInput ||
                t.host_profile_id === identifier ||
                t.agency_id === identifier ||
                t.leader_id === identifier
              );
            });

            if (operatorTrips.length > 0) {
              const firstTrip = operatorTrips[0];
              const opName =
                firstTrip.host_display_name ||
                firstTrip.agency_name ||
                firstTrip.host_profile?.display_name ||
                firstTrip.host_profile?.legal_business_name ||
                firstTrip.host?.name ||
                "Tour Operator";
              profile = {
                display_name: opName,
                is_verified: true,
                city: firstTrip.host_profile?.city || "",
                state: firstTrip.host_profile?.state || "",
                country: "",
                bio: firstTrip.host_profile?.bio || "",
                tagline: firstTrip.host_profile?.tagline || "",
                upcoming_trips: operatorTrips.map((t) => ({
                  ...t,
                  trip_id: t.trip_id || t.id,
                  id: t.trip_id || t.id,
                  name: t.title || t.name,
                  price_per_person: t.unit_price || t.price_per_person || t.price || 0,
                  unit_price: t.unit_price || t.price_per_person || t.price || 0,
                  base_price: t.base_price || t.unit_price || t.price_per_person || t.price || 0,
                  original_price: t.original_price != null ? Number(t.original_price) : (t.mrp != null ? Number(t.mrp) : 0),
                  cover_url: t.cover_url || t.cover_image,
                  travel_date: t.travel_date || t.start_date || "",
                })),
                recent_reviews: [],
                rating: 0,
                total_reviews: 0,
                logo_url: firstTrip.host_logo_url || firstTrip.agency_logo || firstTrip.host_profile?.logo_url || "",
              };
            }
          } catch { }
        }

        // 4. Authenticated operator preview: only if the logged-in user is this operator previewing their own profile
        const currentUser = userRef.current;
        const currentAgencyProfile = agencyProfileRef.current;
        const currentAgencyHostId = agencyHostIdRef.current;
        if (!profile && !cancelled && identifier && currentUser) {
          const isCurrentUser = currentUser.user_id === identifier || currentAgencyHostId === identifier || currentUser.host_profile_id === identifier;
          if (isCurrentUser && (currentAgencyProfile?.display_name || currentUser?.agency_name || currentUser?.name)) {
            profile = {
              display_name: currentAgencyProfile?.display_name || currentUser?.agency_name || currentUser?.name,
              is_verified: Boolean(currentAgencyProfile?.is_verified),
              city: currentAgencyProfile?.city || "",
              state: currentAgencyProfile?.state || "",
              country: currentAgencyProfile?.country || "",
              bio: currentAgencyProfile?.bio || currentAgencyProfile?.about || currentAgencyProfile?.description || "",
              tagline: currentAgencyProfile?.tagline || "",
              upcoming_trips: [],
              recent_reviews: [],
              rating: 0,
              total_reviews: 0,
              logo_url: currentAgencyProfile?.logo_url || currentUser?.picture || "",
            };
          }
        }

        if (!cancelled) {
          if (profile) {
            lastFetchedIdRef.current = identifier;
            setAgency(profile);
            setError(null);

            // Canonicalize URL: upgrade raw ID in URL to human-readable slug
            const canonicalSlug = profile.slug || getOperatorPublicSlug(profile);
            if (canonicalSlug && identifier !== canonicalSlug) {
              const isRawId = identifier.length > 15 && !identifier.includes("-");
              if (isRawId) {
                const targetPath = window.location.pathname.startsWith("/tour-operators")
                  ? `/tour-operators/${canonicalSlug}`
                  : `/${canonicalSlug}`;
                navigate(targetPath, { replace: true });
              }
            }
          } else {
            setError("Tour operator profile not found or not yet approved.");
          }
        }
      } catch (err) {
        if (!cancelled) setError("Tour operator profile not found or not yet approved.");
      } finally {
        inFlightFetchRef.current = null;
        if (!cancelled) setLoading(false);
      }
    }

    fetchProfile();

    return () => {
      cancelled = true;
      inFlightFetchRef.current = null;
    };
  }, [identifier, !agency ? user?.user_id : null]);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${agency?.display_name || "Tour Operator"} on MyGroupTrip`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Agency profile link copied!");
      }
    } catch { }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
          <p className="text-sm font-medium text-muted-foreground">Loading tour operator storefront...</p>
        </div>
      </div>
    );
  }

  if (error || !agency) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between font-sans">
        <div className="max-w-xl mx-auto p-12 text-center space-y-4 my-auto">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto text-2xl">
            🏢
          </div>
          <h2 className="text-xl font-bold font-display text-foreground">Tour Operator Not Found</h2>
          <p className="text-xs text-muted-foreground">{error || "This operator profile may be under review or does not exist."}</p>
          <div className="pt-2">
            <Link to="/tour-operators">
              <Button variant="outline" className="rounded-xl font-bold text-xs">
                Browse All Tour Operators
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allRawTrips = [
    ...(agency.all_trips || []),
    ...(agency.upcoming_trips || []),
    ...(agency.completed_trips || []),
  ];

  // Deduplicate by trip_id / id / tour_id and strictly enforce commercial / agency departures
  const deduplicatedTrips = Array.from(
    new Map(allRawTrips.map((t) => [t.trip_id || t.tour_id || t.id, t])).values()
  ).filter((t) => {
    // Exclude personal / community trips from commercial operator storefront
    if (t.creator_type === "INDIVIDUAL" && !t.host_profile_id && !t.tour_id) {
      return false;
    }
    return true;
  });

  const upcomingTrips = deduplicatedTrips.filter((t) => isActiveDeparture(t));
  const completedTrips = deduplicatedTrips
    .filter((t) => !isActiveDeparture(t))
    .sort((a, b) => tripDateValue(b) - tripDateValue(a))
    .slice(0, PAST_TRIP_LIMIT);

  const agencyMeta = generateAgencyMetadata(agency);
  const agencyName = agency.display_name || "Verified Tour Operator";
  const agencyLogo = agency.logo_url;

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title={agencyMeta.title}
          description={agencyMeta.description}
          canonical={agencyMeta.canonical}
          ogType={agencyMeta.ogType}
          ogImage={agencyMeta.ogImage}
          noindex={agencyMeta.noindex}
          schema={agencyMeta.schema}
        />
      )}

      <main className="flex-1 pb-16">
        {/* 1. Header Banner */}
        <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] px-4 pb-10 pt-6 text-slate-900 sm:px-6 lg:px-8">
          <div className="relative z-10 mx-auto max-w-7xl space-y-5">
            {/* Back Navigation Button */}
            <div>
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate("/tour-operators");
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <AgencyAvatar name={agencyName} logo={agencyLogo} size="xl" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[36px]">
                      {agencyName}
                    </h1>
                    <AgencyBadge size="md" />
                  </div>
                  {agency.tagline ? (
                    <p className="text-sm font-medium text-slate-600 sm:text-base">{agency.tagline}</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-sm font-semibold text-slate-600">
                    {[agency.city, agency.state, agency.country].filter(Boolean).length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-[#FF5A2C]" /> {[agency.city, agency.state, agency.country].filter(Boolean).join(", ")}
                      </span>
                    )}
                    {Boolean(agency.rating && agency.total_reviews) && (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {agency.rating} ({agency.total_reviews} reviews)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  onClick={handleShare}
                  size="sm"
                  className="h-11 flex-1 gap-1.5 rounded-xl border-slate-300 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50 sm:flex-initial"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </Button>

                <Button
                  onClick={() => setIsChatOpen(true)}
                  size="sm"
                  className="h-11 flex-1 gap-1.5 rounded-xl bg-[#FF5A2C] text-sm font-extrabold text-white shadow-md hover:bg-[#E8481C] sm:flex-initial"
                >
                  <MessageCircle className="w-4 h-4" /> Message operator
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div className="flex flex-nowrap items-center gap-1 overflow-x-auto border-b border-slate-200 pb-3 scrollbar-none">
            <Button
              variant="ghost" data-active={activeTab === "overview"}
              size="sm"
              onClick={() => setActiveTab("overview")}
              className="rounded-full px-4 text-sm font-bold text-slate-600 data-[active=true]:bg-slate-900 data-[active=true]:text-white shrink-0 whitespace-nowrap"
            >
              Overview
            </Button>
            <Button
              variant="ghost" data-active={activeTab === "trips"}
              size="sm"
              onClick={() => setActiveTab("trips")}
              className="rounded-full px-4 text-sm font-bold text-slate-600 data-[active=true]:bg-slate-900 data-[active=true]:text-white gap-1.5 shrink-0 whitespace-nowrap"
            >
              <span>Upcoming Trips</span>
              {upcomingTrips.length > 0 && (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-black">
                  {upcomingTrips.length}
                </Badge>
              )}
            </Button>
            <Button
              variant="ghost" data-active={activeTab === "past_trips"}
              size="sm"
              onClick={() => setActiveTab("past_trips")}
              className="rounded-full px-4 text-sm font-bold text-slate-600 data-[active=true]:bg-slate-900 data-[active=true]:text-white gap-1.5 shrink-0 whitespace-nowrap"
            >
              <span>Past Trips</span>
              {completedTrips.length > 0 && (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-black">
                  {completedTrips.length}
                </Badge>
              )}
            </Button>
            <Button
              variant="ghost" data-active={activeTab === "reviews"}
              size="sm"
              onClick={() => setActiveTab("reviews")}
              className="rounded-full px-4 text-sm font-bold text-slate-600 data-[active=true]:bg-slate-900 data-[active=true]:text-white shrink-0 whitespace-nowrap"
            >
              Reviews ({agency.recent_reviews?.length || 0})
            </Button>
            <Button
              variant="ghost" data-active={activeTab === "about"}
              size="sm"
              onClick={() => setActiveTab("about")}
              className="rounded-full px-4 text-sm font-bold text-slate-600 data-[active=true]:bg-slate-900 data-[active=true]:text-white shrink-0 whitespace-nowrap"
            >
              About & Credentials
            </Button>
          </div>
        </div>

        {/* 3. Tab Content */}
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* Upcoming Trips Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
                    <span>Upcoming Trips</span>
                    {upcomingTrips.length > 0 && (
                      <Badge variant="secondary" className="px-2 py-0.5 text-xs font-bold bg-primary/10 text-primary">
                        {upcomingTrips.length}
                      </Badge>
                    )}
                  </h3>
                </div>

                {upcomingTrips.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl border border-dashed border-border bg-card space-y-2">
                    <Compass className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">No upcoming trips listed at the moment.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {upcomingTrips.map((trip) => (
                      <AgencyTripMiniCard key={trip.id || trip.trip_id} trip={trip} agencyName={agencyName} />
                    ))}
                  </div>
                )}
              </div>

              {/* Past / Completed Trips Section (Greyed out) */}
              {completedTrips.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold font-display text-muted-foreground flex items-center gap-2">
                      <span>Past Trips</span>
                      <Badge variant="outline" className="px-2 py-0.5 text-xs font-semibold bg-muted text-muted-foreground border-muted-foreground/30">
                        {completedTrips.length}
                      </Badge>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {completedTrips.map((trip) => (
                      <AgencyTripMiniCard key={trip.id || trip.trip_id} trip={trip} agencyName={agencyName} isCompletedOverride={true} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "trips" && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h3 className="text-lg font-bold font-display text-foreground flex items-center gap-2">
                  <span>Upcoming Trips</span>
                  {upcomingTrips.length > 0 && (
                    <Badge variant="secondary" className="px-2 py-0.5 text-xs font-bold bg-primary/10 text-primary">
                      {upcomingTrips.length}
                    </Badge>
                  )}
                </h3>
                {upcomingTrips.length === 0 ? (
                  <div className="p-8 text-center rounded-3xl border border-dashed border-border bg-card space-y-2">
                    <Compass className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">No upcoming trips listed at the moment.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {upcomingTrips.map((trip) => (
                      <AgencyTripMiniCard key={trip.id || trip.trip_id} trip={trip} agencyName={agencyName} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "past_trips" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
                  <span>Past Trips</span>
                  {completedTrips.length > 0 && (
                    <Badge variant="outline" className="px-2 py-0.5 text-xs font-semibold bg-muted text-muted-foreground border-muted-foreground/30">
                      {completedTrips.length}
                    </Badge>
                  )}
                </h3>
              </div>

              {completedTrips.length === 0 ? (
                <div className="p-8 text-center rounded-3xl border border-dashed border-border bg-card space-y-2">
                  <Compass className="w-8 h-8 text-muted-foreground mx-auto" />
                  <p className="text-xs text-muted-foreground">No past trips recorded for this operator yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {completedTrips.map((trip) => (
                    <AgencyTripMiniCard key={trip.id || trip.trip_id} trip={trip} agencyName={agencyName} isCompletedOverride={true} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-4 max-w-2xl">
              <h3 className="text-lg font-bold font-display text-foreground">Traveler Reviews</h3>
              {(!agency.recent_reviews || agency.recent_reviews.length === 0) ? (
                <Card className="p-8 rounded-2xl border-dashed border-border bg-card text-center space-y-2">
                  <Star className="w-6 h-6 text-muted-foreground mx-auto opacity-50" />
                  <p className="text-xs text-muted-foreground">No traveler reviews published yet for this operator.</p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {(agency.recent_reviews || []).map((rev, idx) => (
                    <Card key={idx} className="p-5 rounded-2xl border-border bg-card space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs text-foreground font-bold">{rev.reviewer_name || "Traveler"}</strong>
                        <div className="flex items-center text-amber-500 text-xs">
                          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-500" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{rev.comment}</p>
                      <span className="text-[10px] text-muted-foreground block">{rev.date || "Verified Traveler"}</span>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "about" && (
            <div className="max-w-2xl space-y-4">
              <Card className="p-6 rounded-3xl border-border bg-card space-y-3">
                <h3 className="text-base font-bold font-display text-foreground">About the Agency</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {agency.bio || "This operator has not added a description yet."}
                </p>
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* Message Operator Drawer */}
      <AgencyChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        agencyName={agencyName}
        agencyLogo={agencyLogo}
        hostId={agency.host_id || agency.id || agency.agency_id}
      />
    </div>
  );
}

const PAST_TRIP_LIMIT = 3;

function tripDateValue(trip) {
  const time = new Date(trip.travel_date || trip.start_date || 0).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function AgencyTripMiniCard({ trip, agencyName, isCompletedOverride = false }) {
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const price = trip.price_per_person || trip.unit_price || trip.price || 0;
  const originalPrice = Number(trip.original_price || trip.mrp || 0);
  const hasDiscount = originalPrice > price && price > 0;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  // Offer price display toggle (code preserved; currently hidden per business request)
  const SHOW_OFFER_PRICE = false;
  const tripId = trip.public_trip_id || trip.slug || trip.trip_id || trip.id;
  const publicLink = (trip.operator_slug && (trip.public_trip_id || trip.slug))
    ? `/${trip.operator_slug}/${trip.public_trip_id || trip.slug}`
    : `/trips/${tripId}`;

  const isCompleted = isCompletedOverride || Boolean(
    trip.is_completed ||
    trip.status === "completed" ||
    trip.booking_status === "CLOSED" ||
    trip.booking_close_reason === "DEPARTURE_STARTED" ||
    isTripCompleted(trip)
  );

  const rawImagesList = [];
  if (Array.isArray(trip.images) && trip.images.length > 0) {
    rawImagesList.push(...trip.images);
  } else if (typeof trip.images === "string" && trip.images.startsWith("[")) {
    try {
      const parsed = JSON.parse(trip.images);
      if (Array.isArray(parsed)) rawImagesList.push(...parsed);
    } catch { }
  } else if (typeof trip.images === "string" && trip.images.length > 0) {
    rawImagesList.push(...trip.images.split(",").map((s) => s.trim()));
  }

  if (Array.isArray(trip.gallery_images)) {
    rawImagesList.push(...trip.gallery_images);
  }

  if (trip.cover_url) rawImagesList.unshift(trip.cover_url);
  if (trip.cover_image && !rawImagesList.includes(trip.cover_image)) rawImagesList.unshift(trip.cover_image);

  const imagesList = Array.from(
    new Set(rawImagesList.filter((img) => Boolean(img) && typeof img === "string" && img.trim().length > 0))
  );

  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const activeImage = imagesList[currentSlideIdx] || trip.cover_url || trip.cover_image;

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

  return (
    <Card
      className={`rounded-3xl border overflow-hidden transition-all flex flex-col group h-full ${isCompleted
        ? "bg-slate-50/90 dark:bg-slate-900/40 border-slate-200/90 dark:border-slate-800 shadow-none opacity-85"
        : "border-border bg-card shadow-xs hover:shadow-md"
        }`}
    >
      <div className="relative h-44 w-full bg-muted overflow-hidden group/img shrink-0">
        {activeImage ? (
          <img
            src={activeImage}
            alt={trip.name || trip.title}
            className={`w-full h-full object-cover transition-transform duration-500 ${isCompleted
              ? "grayscale contrast-75 brightness-95"
              : "group-hover:scale-105"
              }`}
          />
        ) : (
          <div className="w-full h-full bg-slate-800 flex items-center justify-center text-slate-400">
            <Compass className="w-8 h-8 opacity-40" />
          </div>
        )}

        {/* Multi-image navigation arrows */}
        {imagesList.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md opacity-0 group-hover/img:opacity-100 transition-opacity z-20 cursor-pointer shadow-md"
              title="Previous photo"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={nextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md opacity-0 group-hover/img:opacity-100 transition-opacity z-20 cursor-pointer shadow-md"
              title="Next photo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Dots indicator */}
            <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1 z-20 pointer-events-none">
              {imagesList.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentSlideIdx ? "w-4 bg-white shadow-xs" : "w-1.5 bg-white/50"
                    }`}
                />
              ))}
            </div>
          </>
        )}

        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {isCompleted ? (
            <Badge className="bg-slate-900/85 backdrop-blur-md text-slate-200 border border-slate-700 text-[10px] font-bold shadow-xs">
              Concluded
            </Badge>
          ) : (
            <Badge className="bg-background/90 text-foreground text-[10px] font-bold shadow-xs">
              <ShieldCheck className="w-3 h-3 mr-1 inline text-primary" /> {agencyName}
            </Badge>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1">
          <h3
            className={`font-display font-bold text-sm line-clamp-1 transition-colors ${isCompleted
              ? "text-slate-600 dark:text-slate-400"
              : "text-foreground group-hover:text-primary"
              }`}
          >
            {trip.name || trip.title}
          </h3>
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
            <Calendar
              className={`w-3.5 h-3.5 shrink-0 ${isCompleted ? "text-slate-400" : "text-primary"}`}
            />
            <span className={isCompleted ? "text-slate-500 font-medium" : ""}>
              {trip.travel_date || (isCompleted ? "Past Trip" : "Upcoming Trip")}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/60 flex items-center justify-between">
          <div>
            {price > 0 && (
              <div>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span
                    className={`text-sm font-black ${isCompleted ? "text-slate-400 line-through font-semibold" : "text-foreground"
                      }`}
                  >
                    ₹{Number(price).toLocaleString()}
                  </span>
                  {/* Offer price section (hidden, code preserved) */}
                  {SHOW_OFFER_PRICE && !isCompleted && hasDiscount && (
                    <>
                      <span className="text-xs text-muted-foreground line-through font-normal">
                        ₹{Number(originalPrice).toLocaleString()}
                      </span>
                      {discountPercent > 0 && (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1 py-0.5 rounded leading-none">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground font-medium block leading-tight mt-0.5">
                  {isCompleted ? "final price" : "per traveler"}
                </span>
              </div>
            )}
          </div>
          {isCompleted ? (
            <Button
              size="sm"
              variant="outline"
              disabled
              className="rounded-xl font-semibold text-xs bg-slate-100 text-slate-400 dark:bg-slate-800/60 dark:text-slate-500 border-slate-200 dark:border-slate-800 cursor-not-allowed opacity-75 shadow-none select-none pointer-events-none"
            >
              Concluded
            </Button>
          ) : (
            <Link to={publicLink}>
              <Button
                size="sm"
                className="rounded-xl font-bold text-xs bg-primary text-primary-foreground shadow-xs cursor-pointer"
              >
                View Trip
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
