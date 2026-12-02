import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSelector, useDispatch } from "react-redux";
import { upsertTrip } from "@/store/slices/tripsSlice";
import { api } from "@/lib/api";
import { Map, ArrowLeft, ShieldCheck, SlidersHorizontal } from "lucide-react";
import useTripView from "@/hooks/useTripView";
import useFeatureVisibility from "@/hooks/useFeatureVisibility";
import { toast } from "sonner";
import { AgencyAvatar } from "@/components/agency/AgencyBadge";
import { FEATURES, calculateTripFeatures } from "@/config/tripFeatures";
import { isCommercialTrip } from "@/lib/tripClassification";
import NotificationBell from "@/components/NotificationBell";
import ProfileMenu from "@/components/landingpage/ProfileMenu";
import { PARTNER_BASE_URL } from "@/constants";


/**
 * Shell for the authenticated traveler app.
 *
 * Mounted exactly once, by the persistent App Router group in
 * `src/app/(app)/user/layout.tsx`, which passes the current page as `children`.
 * Every `/app` screen is native, so this component navigates exclusively through
 * the App Router: a `<Link>` swap keeps the layout mounted instead of tearing the
 * whole document down and rebuilding the providers.
 *
 * It used to also serve the react-router SPA in `src/App.jsx`, which nested
 * screens through `<Outlet />`. That block is gone, so there is no `<Outlet />`
 * fallback here any more.
 */
export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const dispatch = useDispatch();
  const pathname = usePathname();

  // Equivalent to the old matchPath({ path: "/user/trips/:tripId", end: true }):
  // exactly one segment after `/user/trips`, and never the `new`/`edit` siblings.
  const tripMatch = /^\/(?:app|user)\/trips\/([^/]+)$/.exec(pathname || "");
  const tripId = tripMatch && tripMatch[1] !== "new" ? tripMatch[1] : null;

  const { view, activeFeatureId, selectMap, selectFeature } = useTripView();
  const { visibleFeatures } = useFeatureVisibility();

  const currentTrip = useSelector((state) => (tripId ? state.trips.byId[tripId] || state.trips.list.find((t) => t.trip_id === tripId) : null));

  useEffect(() => {
    if (tripId && !currentTrip) {
      api.get(`/trips/${tripId}`).then((res) => {
        if (res.data) {
          dispatch(upsertTrip(res.data));
        }
      }).catch(() => { });
    }
  }, [tripId, currentTrip, dispatch]);

  const disabledFeatures = Array.isArray(currentTrip?.disabled_features) ? currentTrip.disabled_features : [];

  const isAgencyTrip = isCommercialTrip(currentTrip);



  const agencyName =
    currentTrip?.agency_name ||
    currentTrip?.host_display_name ||
    currentTrip?.host_profile?.display_name ||
    "Verified Travel Agency";

  const agencyLogo =
    currentTrip?.agency_logo ||
    currentTrip?.host_profile?.logo_url ||
    null;

  const isMapDisabled = disabledFeatures.includes("map") || isAgencyTrip;

  const isAgencyOwnerOrAdmin = Boolean(
    user?.user_id && (
      currentTrip?.leader_id === user.user_id ||
      currentTrip?.creator_id === user.user_id ||
      currentTrip?.created_by === user.user_id ||
      currentTrip?.host_user_id === user.user_id ||
      (user.host_profile_id && currentTrip?.host_profile_id === user.host_profile_id) ||
      String(user?.role || "").toUpperCase() === "ADMIN"
    )
  );

  const availableFeatures = calculateTripFeatures({
    trip: currentTrip,
    user,
    visibleFeatures,
  });



  useEffect(() => {
    const handler = (ev) => {
      const sos = ev.detail || {};
      const label = (sos.emergency_type || "general").replace("_", " ");
      toast.error(`🚨 SOS: ${sos.user_name || "Member"} — ${label}`, {
        duration: 10000,
        description: sos.note || "Tap to open the trip",
        action: sos.trip_id ? {
          label: "Open trip",
          onClick: () => router.push(`/user/trips/${sos.trip_id}`),
        } : undefined,
      });
    };
    window.addEventListener("mgt:sos", handler);
    return () => window.removeEventListener("mgt:sos", handler);
  }, [router]);

  // Outside a trip the shared public header (h-16, lg:h-[72px], plus its 1px border)
  // sits above this shell; inside a trip NavbarControl drops it and the trip bar
  // below carries the way back and the account menu.
  return (
    <div
      data-testid="app-shell"
      className={`${tripId ? "h-[100dvh]" : "h-[calc(100dvh-4rem-1px)] lg:h-[calc(100dvh-72px-1px)]"} bg-background flex flex-col overflow-hidden`}
    >
      {tripId && (
        <>
          <div
            className="flex items-center gap-1.5 md:gap-2.5 px-2 md:px-5 h-14 border-b border-border bg-card shrink-0 pt-[env(safe-area-inset-top)] box-content md:box-border md:pt-0"
            data-testid="trip-workspace-bar"
          >
            <Link
              href="/user/trips"
              aria-label="Back to My Trips"
              className="flex items-center justify-center gap-2 w-10 h-10 md:w-auto md:h-auto md:px-2.5 md:py-1.5 rounded-full md:rounded-md text-sm font-medium text-foreground md:text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted transition-colors shrink-0"
              data-testid="back-to-trips-link"
            >
              <ArrowLeft className="w-5 h-5 md:w-4 md:h-4 shrink-0" />
              <span className="hidden md:inline">My Trips</span>
            </Link>
            <span className="md:hidden min-w-0 flex-1 truncate font-display text-base font-bold text-foreground" data-testid="trip-bar-title">
              {currentTrip?.name || ""}
            </span>
            <div className="ml-auto flex items-center gap-1.5 md:gap-3 shrink-0">
              <NotificationBell />
              <ProfileMenu user={user} onSignIn={() => router.push("/login")} onSignOut={() => logout?.("/")} />
            </div>
          </div>

          {/* Mobile trip tools: the same list as the desktop sidebar, as scrollable tabs */}
          <nav
            aria-label="Trip tools"
            className="md:hidden flex px-1 overflow-x-auto no-scrollbar border-b border-border bg-card shrink-0 snap-x"
            data-testid="trip-tools-tabs"
          >
            {!currentTrip ? (
              [0, 1, 2].map((i) => <div key={i} className="h-5 w-20 my-3 mx-3 shrink-0 rounded bg-muted/60 animate-pulse" />)
            ) : (
              <>
                {!isMapDisabled && (
                  <TripToolTab active={view === "map"} icon={Map} label="Live Map" onClick={selectMap} testId="trip-tab-map" />
                )}
                {availableFeatures.map((f) => (
                  <TripToolTab
                    key={f.id}
                    active={view === "features" && activeFeatureId === f.id}
                    icon={f.icon}
                    label={f.name}
                    onClick={() => selectFeature(f.id)}
                    testId={`trip-tab-${f.id}`}
                  />
                ))}
              </>
            )}
          </nav>
        </>
      )}

      <div className="flex-1 flex min-h-0">
        {/* Desktop trip tools sidebar */}
        {tripId && (
          <aside className="hidden md:flex w-72 shrink-0 bg-card border-r border-border flex-col overflow-hidden">
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scroll-thin" data-testid="trip-sidebar-desktop">
              {!currentTrip ? (
                <div className="space-y-2 p-1 animate-pulse" data-testid="sidebar-features-skeleton">
                  <div className="h-9 bg-muted/60 rounded-xl w-full" />
                  <div className="h-9 bg-muted/60 rounded-xl w-full" />
                  <div className="h-9 bg-muted/60 rounded-xl w-full" />
                  <div className="h-9 bg-muted/60 rounded-xl w-full" />
                </div>
              ) : (
                <>
                  {/* If Agency Trip: Show Verified Agency Identity Header Card */}
                  {isAgencyTrip ? (
                    <div className="px-2.5 pt-1 pb-3 mb-2 border-b border-border/80 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <AgencyAvatar name={agencyName} logo={agencyLogo} size="xs" />
                        <div className="min-w-0 flex-1 flex items-center gap-1.5">
                          <span className="font-bold text-sm text-foreground truncate font-display">
                            {agencyName}
                          </span>
                          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                        </div>
                      </div>
                      {isAgencyOwnerOrAdmin && (
                        <a
                          href={`${PARTNER_BASE_URL}/manage/travel/trips/edit/${tripId}`}
                          title="Agency Trip Feature Settings & Controls"
                          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors cursor-pointer shrink-0"
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ) : null}

                  {!isMapDisabled && (
                    <SidebarButton
                      active={view === "map"}
                      icon={Map}
                      label="Live Map"
                      onClick={selectMap}
                      testId="sidebar-live-map-btn"
                    />
                  )}

                  {availableFeatures.map((f) => (
                    <SidebarButton
                      key={f.id}
                      active={view === "features" && activeFeatureId === f.id}
                      icon={f.icon}
                      label={f.name}
                      onClick={() => selectFeature(f.id)}
                      testId={`sidebar-feature-${f.id}-btn`}
                    />
                  ))}
                  {availableFeatures.length === 0 && isMapDisabled && (
                    <p className="px-3 text-[11px] text-muted-foreground">
                      All features hidden or disabled for this trip.
                    </p>
                  )}
                </>
              )}
            </nav>
          </aside>
        )}

        {/* Main scroll area — pads for the public mobile bottom bar, which a trip workspace does not show */}
        <main className={`flex-1 min-w-0 overflow-y-auto ${tripId ? "pb-0" : "pb-16 md:pb-0"}`}>
          {children}
        </main>
      </div>
    </div>
  );
}


function TripToolTab({ active, icon: Icon, label, onClick, testId }) {
  const ref = useRef(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative shrink-0 snap-start inline-flex items-center gap-1.5 h-11 px-3 text-[13px] whitespace-nowrap transition-colors active:bg-muted/60 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t-full after:transition-colors ${active
        ? "text-primary font-bold after:bg-primary"
        : "text-muted-foreground font-medium after:bg-transparent"
        }`}
      data-testid={testId}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {label}
    </button>
  );
}

function SidebarButton({ active, icon: Icon, label, onClick, testId }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${active ? "bg-primary text-primary-foreground font-semibold shadow-sm" : "text-foreground hover:bg-muted"
        }`}
      data-testid={testId}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      <span className="truncate">{label}</span>
    </button>
  );
}