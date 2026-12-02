import { clearLegacyStoredToken } from "@/lib/authSession";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import InitialPageLoader from "@/components/common/InitialPageLoader";
import SessionUnavailable from "@/components/common/SessionUnavailable";
import {
  ACCOUNT_TYPES,
  getUserAccountType,
  isApprovedTravelAgency,
  resolveAgencyHostId,
} from "@/lib/authNavigation";
import { isAdminUser } from "@/lib/adminAccess";

/**
 * Canonical ProtectedRoute enforcing portal boundaries by account_type.
 *
 * Hierarchy:
 *  1. ADMIN -> /admin/*
 *  2. TOUR_OPERATOR -> /agency/:host_id/manage/* (Agency portal only)
 *  3. EVENT_ORGANIZER -> /event-host/*

 *  4. USER -> /user/*
 */
export default function ProtectedRoute({ children }) {
  const { user, activeMode, loading, sessionUnavailable } = useAuth();
  const location = useLocation();

  if (loading) {
    return <InitialPageLoader message="Authenticating session..." />;
  }

  if (!user && sessionUnavailable) {
    return <SessionUnavailable />;
  }

  if (!user) {
    if (typeof window !== "undefined") {
      clearLegacyStoredToken();
    }
    // If the user intentionally signed out, send them cleanly to home page without login prompt
    const justLoggedOut = typeof window !== "undefined" ? sessionStorage.getItem("mgt_just_logged_out") : null;
    if (justLoggedOut) {
      sessionStorage.removeItem("mgt_just_logged_out");
      return <Navigate to="/" replace />;
    }

    const dest = location.pathname + (location.search || "");
    const target = `/login?redirect=${encodeURIComponent(dest)}`;
    return <Navigate to={target} replace />;
  }

  const accountType = getUserAccountType(user);

  // 1. ADMIN Portal Guard
  if (accountType === ACCOUNT_TYPES.ADMIN) {
    if (!location.pathname.startsWith("/admin")) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return children;
  }

  // Prevent non-admins from entering /admin. Partners a Super Admin gave a team role may enter;
  // AdminLayout and the API limit them to their sections.
  if (location.pathname.startsWith("/admin") && !isAdminUser(user)) {
    return <Navigate to="/user/trips" replace />;
  }


  return children;
}
