/**
 * Centralized User-Type Architecture & Navigation Resolver
 *
 * Distinct Account Types:
 *  - ADMIN: Platform Super Admin -> /admin/*
 *  - TOUR_OPERATOR: Commercial Tour Operator -> /agency/:host_id/manage/*
 *  - EVENT_ORGANIZER: Approved Event Organizer -> /event-host/*
 *  - USER: Individual Traveler & Peer Trip Host -> /user/*
 */


import { ACCOUNT_TYPES, BUSINESS_CATEGORIES } from "@/constants/accountTypes";

export { ACCOUNT_TYPES, BUSINESS_CATEGORIES };

export function isTravelAgencyAccount(user, agencyData = null) {
  if (!user) return false;

  if (user?.account_type === ACCOUNT_TYPES.TOUR_OPERATOR || user?.account_type === "TOUR_OPERATOR") return true;

  const profType = String(
    user?.host_profile?.professional_type ||
    user?.professional_type ||
    (agencyData && agencyData.user_id === user?.user_id ? agencyData.professional_type : "") ||
    ""
  ).trim().toUpperCase();

  if (profType === "EVENT_HOST" || profType === "EVENT_ORGANIZER" || user?.account_type === ACCOUNT_TYPES.EVENT_ORGANIZER) {
    return false;
  }

  if (profType === "TOUR_OPERATOR" || profType === BUSINESS_CATEGORIES.TOUR_OPERATOR) return true;
  if (user?.host_type === "business" || user?.host_profile?.host_type === "business") return true;
  if (user?.role?.toUpperCase() === "HOST" && (profType === "TOUR_OPERATOR" || user?.host_profile?.host_type === "business")) return true;
  return false;
}

export const isTourOperatorAccount = isTravelAgencyAccount;

export function isApprovedTravelAgency(user, agencyData = null) {
  if (!user) return false;

  // Strict check: agencyData must explicitly belong to the currently authenticated user
  if (agencyData && agencyData.user_id && agencyData.user_id === user?.user_id) {
    const s = (agencyData.status || "").toLowerCase();
    if (s === "approved" || s === "blocked" || s === "active") return true;
  }

  // Canonical check: Host account + Tour Operator + Approved status
  const status = (user?.host_profile?.status || user?.host_status || "").toLowerCase();
  const isApprovedHost = status === "approved" || status === "blocked" || status === "active";
  const isTourOperatorType = isTravelAgencyAccount(user, agencyData);

  if (isApprovedHost && isTourOperatorType) return true;
  if (user?.is_approved_agency === true) return true;

  return false;
}

export function isApprovedEventHost(user) {
  if (!user) return false;

  const status = (user?.host_profile?.status || user?.host_status || "").toLowerCase();
  const isApprovedHost = status === "approved" || status === "active";
  const profType = (user?.host_profile?.professional_type || user?.professional_type || "").toUpperCase();
  const isEventHostType = profType === "EVENT_HOST" || profType === "EVENT_ORGANIZER" || profType === BUSINESS_CATEGORIES.EVENT_ORGANIZER;

  if (isApprovedHost && isEventHostType) return true;
  if (user.is_approved_event_host === true || user?.account_type === ACCOUNT_TYPES.EVENT_ORGANIZER) return true;

  return false;
}

export function resolveAgencyHostId(user, agencyData = null) {
  if (!user) return null;
  if (agencyData && agencyData.user_id && agencyData.user_id === user.user_id) {
    if (agencyData.host_id || agencyData.agency_id) {
      return agencyData.host_id || agencyData.agency_id;
    }
  }
  if (user?.host_id) return user.host_id;
  if (user?.host_profile_id) return user.host_profile_id;
  if (user?.host_profile?.host_id) return user.host_profile.host_id;
  if (user?.role?.toUpperCase() === "HOST" || user?.account_type === ACCOUNT_TYPES.TOUR_OPERATOR) {
    return user.user_id;
  }
  return null;
}

/**
 * Server-authoritative account type resolver.
 * Evaluates the user's role and host profile returned by /auth/me.
 * Stale or mismatched client cache is rejected.
 */
export function resolveAccountType(user, agencyData = null) {
  if (!user) {
    return {
      type: ACCOUNT_TYPES.USER,
      isOperator: false,
      isApproved: false,
      status: null,
      landingUrl: "/user/trips",
    };
  }

  const role = String(user.role || "").trim().toUpperCase();
  if (role === "ADMIN" || user.account_type === ACCOUNT_TYPES.ADMIN) {
    return {
      type: ACCOUNT_TYPES.ADMIN,
      isOperator: false,
      isApproved: false,
      status: null,
      landingUrl: "/admin/dashboard",
    };
  }

  if (isApprovedEventHost(user)) {
    return {
      type: ACCOUNT_TYPES.EVENT_ORGANIZER,
      isOperator: false,
      isApproved: true,
      status: "APPROVED",
      landingUrl: "/user/trips",
    };
  }

  if (isTravelAgencyAccount(user, agencyData)) {
    const isApproved = isApprovedTravelAgency(user, agencyData);
    const status = String(
      user?.host_profile?.status ||
      (agencyData && agencyData.user_id === user?.user_id ? agencyData.status : "") ||
      "DRAFT"
    ).trim().toUpperCase();

    return {
      type: ACCOUNT_TYPES.TOUR_OPERATOR,
      isOperator: true,
      isApproved,
      status,
      landingUrl: "/user/trips",
    };
  }

  return {
    type: ACCOUNT_TYPES.USER,
    isOperator: false,
    isApproved: false,
    status: null,
    landingUrl: "/user/trips",
  };
}

export function getUserAccountType(user, agencyData = null) {
  return resolveAccountType(user, agencyData).type;
}

import { getSafeRedirect, consumePendingRedirect } from "@/lib/safeRedirect";

export function resolveAuthenticatedLandingUrl(user, redirectParam = null, agencyData = null) {
  if (!user) return "/user/trips";

  const role = String(user?.role || "").trim().toUpperCase();
  const isAdmin = role === "ADMIN" || user?.account_type === ACCOUNT_TYPES.ADMIN;

  // Check passed redirect param or consume pending redirect preserved across OAuth
  const rawTarget = redirectParam || consumePendingRedirect("");
  const safePath = rawTarget ? getSafeRedirect(rawTarget, "") : "";

  // If user is ADMIN, only allow redirect to /admin routes; otherwise send to admin dashboard
  if (isAdmin) {
    if (safePath && safePath.startsWith("/admin")) {
      return safePath;
    }
    return "/admin/dashboard";
  }

  // If there is an explicit, safe redirect target requested, honor it (non-admins cannot access /admin)
  if (safePath) {
    if (safePath.startsWith("/admin")) {
      return "/user/trips";
    }
    return safePath;
  }

  const account = resolveAccountType(user, agencyData);
  return account.landingUrl;
}
