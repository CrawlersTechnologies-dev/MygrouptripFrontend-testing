import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { getTripLifecycle } from "@/lib/tripLifecycle";
import { getPublicTripUrl } from "@/lib/utils";
import { toast } from "sonner";
import {
  Loader2,
  AlertTriangle,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  ArrowRight,
  LogIn,
  CheckCircle2,
  Crown,
  Lock,
  Compass,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * QR-code & Join Link Flow:
 *  1. Scan QR / Open Join Link
 *  2. Validate Link
 *  3. Is user already joined? -> "You're already part of this trip" -> Open Trip Workspace
 *  4. Is user organizer? -> "You're the organizer" -> Open Trip Workspace
 *  5. Is trip accepting joins? -> NO: "This trip is not accepting members"
 *  6. Vehicle selection not required -> Direct "Join Trip" -> "Successfully Joined"
 */
export default function JoinTrip() {
  const [sp] = useSearchParams();
  const { user, loading, openAuthModal } = useAuth();
  const nav = useNavigate();
  const code = (sp.get("code") || "").trim();

  const [validating, setValidating] = useState(true);
  const [tripPreview, setTripPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [joinedSuccess, setJoinedSuccess] = useState(false);

  const openMobileApp = () => {
    if (!code) return;
    const isAndroid = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");
    const isIOS = typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent || "");

    if (isAndroid) {
      window.location.href = `intent://join?code=${encodeURIComponent(code)}#Intent;scheme=mygrouptrip;package=com.mygrouptripapp;end`;
    } else if (isIOS) {
      window.location.href = `mygrouptrip://join?code=${encodeURIComponent(code)}`;
    } else {
      window.location.href = `mygrouptrip://join?code=${encodeURIComponent(code)}`;
    }
  };

  useEffect(() => {
    if (!code) {
      setError("Missing invite code.");
      setValidating(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setValidating(true);
      setError(null);
      try {
        const { data } = await api.get(`/trips/validate-invite/${encodeURIComponent(code)}`);
        if (!cancelled) {
          setTripPreview(data);
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err?.response?.status === 404
              ? "This invite code is invalid or has expired."
              : formatApiError(err?.response?.data?.detail) || err.message || "Could not validate invite.";
          setError(msg);
        }
      } finally {
        if (!cancelled) setValidating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const handleJoin = async () => {
    setBusy(true);
    try {
      const defaultVehicle = tripPreview?.vehicle_type || tripPreview?.vehicle || "Car";
      const { data } = await api.post("/trips/join", {
        invite_code: tripPreview?.invite_code || code,
        vehicle_type: defaultVehicle,
      });
      const status = data.request_status || "approved";
      if (status === "approved") {
        toast.success(`Successfully joined "${data.name || tripPreview?.name}"! 🎉`);
        setJoinedSuccess(true);
      } else if (status === "pending") {
        toast.info("Your join request was submitted and is pending trip organizer approval.");
        setTimeout(() => {
          nav(getPublicTripUrl(data || tripPreview));
        }, 800);
      } else if (status === "waitlisted") {
        toast.info("You have been added to the trip waitlist.");
        setTimeout(() => {
          nav(getPublicTripUrl(data || tripPreview));
        }, 800);
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message || "Failed to join trip");
    } finally {
      setBusy(false);
    }
  };

  // ----- Loading State -----
  if (loading || validating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans">
        <div className="flex items-center gap-2.5 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-sm font-medium">Validating trip invite…</span>
        </div>
      </div>
    );
  }

  // ----- Error / Invalid Link State -----
  if (error || !tripPreview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-error-card">
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-4">Invite not valid</h1>
          <p className="text-muted-foreground mt-2 text-sm" data-testid="join-error-message">
            {error || "We couldn't find a trip for this code."}
          </p>
          <div className="flex gap-2 mt-6">
            <Button
              variant="outline"
              className="flex-1 rounded-xl font-semibold"
              onClick={() => nav("/")}
              data-testid="join-error-go-home-btn"
            >
              Go home
            </Button>
            {user && (
              <Button
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold"
                onClick={() => nav("/user/trips")}
                data-testid="join-go-trips-btn"
              >
                My trips
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  // Trip preview block
  const TripPreviewBlock = (
    <div className="bg-muted/60 border border-border/70 rounded-xl p-4 mt-5 space-y-2" data-testid="join-trip-preview">
      <div className="font-display text-lg font-bold tracking-tight text-foreground">{tripPreview.name}</div>
      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="truncate">
          {tripPreview.start_location?.split(",")[0] || "Start"}  {tripPreview.destination?.split(",")[0] || "Destination"}
        </span>
      </div>
      {(tripPreview.travel_date || tripPreview.travel_time) && (
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>
            {tripPreview.travel_date} {tripPreview.travel_time && `· ${tripPreview.travel_time}`}
          </span>
        </div>
      )}
      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Users className="w-3.5 h-3.5 text-primary shrink-0" />
        <span>
          {tripPreview.member_count ?? 1} member{tripPreview.member_count === 1 ? "" : "s"} joined
        </span>
      </div>
    </div>
  );

  // ----- Not logged in -> show explicit confirmation/sign-in flow -----
  if (!user) {
    const onSignInClick = () => {
      try {
        sessionStorage.setItem("mgt_join_code", code);
      } catch { }
      openAuthModal({ intent: 'JOIN_TRIP' });
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-confirm-card">
          <div className="uppercase-label text-primary font-bold text-xs tracking-wider">You've been invited</div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-2">Join this trip?</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Sign in (or continue with mobile) to join the trip and coordinate with the group.
          </p>

          {TripPreviewBlock}

          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>
              Invite code <strong className="text-foreground tracking-wider">{tripPreview.invite_code}</strong> verified
            </span>
          </div>

          {/* Mobile App First Option */}
          <div className="mt-6 pt-5 border-t border-border/70 space-y-2">
            <Button
              onClick={openMobileApp}
              className="w-full h-12 bg-[#002FA7] hover:bg-[#002280] text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 text-sm"
              data-testid="join-open-app-btn"
            >
              <Smartphone className="w-4 h-4" />
              Open in MyGroupTrip App
            </Button>
            <p className="text-[11px] text-muted-foreground text-center">
              Have the app installed on Android/iOS? Tap to open directly.
            </p>
          </div>

          <div className="relative my-3">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/70" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
              <span className="bg-card px-2 text-muted-foreground">Or join on web</span>
            </div>
          </div>

          <Button
            onClick={onSignInClick}
            variant="outline"
            className="w-full h-11 border-border font-semibold rounded-xl text-sm"
            data-testid="join-confirm-signin-btn"
          >
            <LogIn className="w-4 h-4 mr-2" />
            Sign in / Register on Web
          </Button>

          <button
            type="button"
            onClick={() => nav("/")}
            className="w-full mt-2 text-xs text-muted-foreground hover:underline text-center"
            data-testid="join-confirm-cancel-btn"
          >
            Not now
          </button>
        </Card>
      </div>
    );
  }

  // Determine membership & role statuses
  const isOrganizer = tripPreview.is_organizer || (user && tripPreview.leader_id === user.user_id);
  const isAlreadyJoined =
    tripPreview.is_joined ||
    tripPreview.user_request_status === "approved" ||
    (user && tripPreview.members?.some((m) => m.user_id === user.user_id && m.request_status === "approved"));
  const lifecycle = getTripLifecycle(tripPreview, isAlreadyJoined);
  const isJoiningClosed = lifecycle.isBookingClosed;

  // ----- Successfully Joined Celebration View -----
  if (joinedSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px] text-center flex flex-col items-center" data-testid="join-success-card">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl mb-3">
            🎉
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 text-foreground">
            Welcome to the Trip!
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            You have successfully joined <strong className="text-foreground">"{tripPreview.name}"</strong>!
          </p>

          <div className="w-full text-left">
            {TripPreviewBlock}
          </div>

          <Button
            onClick={() => nav(`/user/trips/${tripPreview.trip_id}`)}
            className="w-full mt-6 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center justify-center"
            data-testid="open-joined-workspace-btn"
          >
            Open Trip Workspace <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <Button
            variant="outline"
            onClick={() => nav("/user/trips")}
            className="w-full mt-2.5 h-10 rounded-xl font-semibold"
          >
            Go to My Trips
          </Button>
        </Card>
      </div>
    );
  }

  // ----- Case 1: Is user already joined? -> "You're already part of this trip" -----
  if (isAlreadyJoined && !isOrganizer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-already-member-card">
          <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-4">You're already part of this trip</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            You are an active member of this trip. You can open the trip workspace to view the route, live map, and group chat.
          </p>

          {TripPreviewBlock}

          <Button
            onClick={() => nav(`/user/trips/${tripPreview.trip_id}`)}
            className="w-full mt-6 h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl"
            data-testid="open-joined-trip-btn"
          >
            Open Trip Workspace
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <Button
            variant="outline"
            onClick={() => nav("/user/trips")}
            className="w-full mt-2.5 h-10 rounded-xl font-semibold"
          >
            Go to My Trips
          </Button>
        </Card>
      </div>
    );
  }

  // ----- Case 2: Is user organizer? -> "You're the organizer" -----
  if (isOrganizer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-organizer-card">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Crown className="w-6 h-6" />
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-4">You're the organizer</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            You created and are organizing this trip. Open your trip workspace to manage participants, settings, and itinerary.
          </p>

          {TripPreviewBlock}

          <Button
            onClick={() => nav(`/user/trips/${tripPreview.trip_id}`)}
            className="w-full mt-6 h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-bold rounded-xl"
            data-testid="open-organizer-trip-btn"
          >
            Open Trip Workspace
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <Button
            variant="outline"
            onClick={() => nav("/user/trips")}
            className="w-full mt-2.5 h-10 rounded-xl font-semibold"
          >
            Go to My Trips
          </Button>
        </Card>
      </div>
    );
  }

  // ----- Case 3: Is trip accepting joins? -> NO: "This trip is not accepting members" -----
  if (isJoiningClosed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-closed-card">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-4">This trip is not accepting members</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Joining is currently closed or this trip has already concluded.
          </p>

          {TripPreviewBlock}

          <div className="flex gap-2.5 mt-6">
            <Button
              variant="outline"
              className="flex-1 rounded-xl font-semibold"
              onClick={() => nav("/user/trips")}
            >
              My Trips
            </Button>
            <Button
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold"
              onClick={() => nav("/user/explore")}
            >
              <Compass className="w-4 h-4 mr-1.5" />
              Explore Trips
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ----- Case 4: Eligible to join -> Vehicle selection not required -> Direct Join Trip -----
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white font-sans p-6">
      <Card className="w-full max-w-md p-8 border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.12)] bg-white rounded-[28px]" data-testid="join-direct-card">
        <div className="uppercase-label text-primary font-bold text-xs tracking-wider">Join trip</div>
        <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 mt-2">{tripPreview.name}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          You've been invited to join this trip. Tap below to join the group instantly.
        </p>

        {TripPreviewBlock}

        <Button
          onClick={handleJoin}
          disabled={busy || joinedSuccess}
          className="w-full mt-6 h-12 bg-primary text-primary-foreground hover:bg-primary/90 font-bold rounded-xl text-sm"
          data-testid="confirm-join-btn"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Joining…
            </>
          ) : joinedSuccess ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-300" /> Successfully Joined!
            </>
          ) : (
            <>
              Join Trip <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={openMobileApp}
          className="w-full mt-2.5 h-11 rounded-xl font-semibold flex items-center justify-center gap-2 text-primary border-primary/30 hover:bg-primary/5 text-sm"
          data-testid="join-open-app-secondary-btn"
        >
          <Smartphone className="w-4 h-4" />
          Open in Mobile App
        </Button>
      </Card>
    </div>
  );
}
