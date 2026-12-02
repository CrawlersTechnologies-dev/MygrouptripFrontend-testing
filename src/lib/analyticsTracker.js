/**
 * MyGroupTrip — Client Analytics, Device & Attribution Tracking Engine
 */

import { api } from "./api";
import { hasAnalyticsConsent } from "./consentManager";

export const EVENTS = {
  PAGE_VIEW: "page_view",
  LANDING_PAGE_VIEW: "landing_page_view",
  SIGNUP_STARTED: "signup_started",
  SIGNUP_COMPLETED: "signup_completed",
  LOGIN_COMPLETED: "login_completed",
  TRIP_CREATE_STARTED: "trip_create_started",
  TRIP_CREATED: "trip_created",
  TRIP_JOINED: "trip_joined",
  TRIP_INVITE_SENT: "trip_invite_sent",
  TRIP_INVITE_ACCEPTED: "trip_invite_accepted",
  EVENT_VIEWED: "event_viewed",
  EVENT_CREATE_STARTED: "event_create_started",
  EVENT_CREATED: "event_created",
  EVENT_BOOKING_STARTED: "event_booking_started",
  EVENT_BOOKING_COMPLETED: "event_booking_completed",
  PAYMENT_STARTED: "payment_started",
  PAYMENT_SUCCESS: "payment_success",
  PAYMENT_FAILED: "payment_failed",
  STORY_CREATED: "story_created",
  STORY_VIEWED: "story_viewed",
  STORY_LIKED: "story_liked",
  STORY_COMMENTED: "story_commented",
  STORY_SHARED: "story_shared",
};

// -----------------------------------------------------------------------------
// Device & Browser Detection Helpers
// -----------------------------------------------------------------------------

export function getDeviceType() {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk)/i.test(ua);
  if (isTablet) return "tablet";
  const isMobile = /mobile|iphone|ipod|android|blackberry|opera mini|opera mobi|skyfire|maemo|windows phone|palm|iemobile|symbian|symbianos|fennec/i.test(ua);
  if (isMobile) return "mobile";
  if (window.innerWidth <= 768) return "mobile";
  if (window.innerWidth <= 1024) return "tablet";
  return "desktop";
}

export function getBrowser() {
  if (typeof window === "undefined") return "Unknown";
  const ua = navigator.userAgent || "";
  if (/edg/i.test(ua)) return "Edge";
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Browser";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) return "Safari";
  if (/msie|trident/i.test(ua)) return "Internet Explorer";
  return "Other";
}

export function getOS() {
  if (typeof window === "undefined") return "Unknown";
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/macintosh|mac os x/i.test(ua)) return "macOS";
  if (/windows/i.test(ua)) return "Windows";
  if (/linux/i.test(ua)) return "Linux";
  if (/cros/i.test(ua)) return "Chrome OS";
  return "Other";
}

// -----------------------------------------------------------------------------
// Anonymous ID & Session ID Management
// -----------------------------------------------------------------------------

function generateId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function getAnonymousId() {
  if (typeof window === "undefined") return "anon_server";
  if (!hasAnalyticsConsent()) return "anon_unconsented";
  let id = localStorage.getItem("mgt_anonymous_id");
  if (!id) {
    id = generateId("anon");
    localStorage.setItem("mgt_anonymous_id", id);
  }
  return id;
}

export function getSessionId() {
  if (typeof window === "undefined") return "sess_server";
  let id = sessionStorage.getItem("mgt_session_id");
  const lastActive = sessionStorage.getItem("mgt_session_last_active");
  const now = Date.now();
  // 30 min session timeout
  if (!id || (lastActive && now - parseInt(lastActive, 10) > 30 * 60 * 1000)) {
    id = generateId("sess");
    sessionStorage.setItem("mgt_session_id", id);
  }
  sessionStorage.setItem("mgt_session_last_active", String(now));
  return id;
}

// -----------------------------------------------------------------------------
// Attribution & UTM Parameter Extraction
// -----------------------------------------------------------------------------

export function extractAttribution() {
  if (typeof window === "undefined") return {};
  const urlParams = new URLSearchParams(window.location.search);
  const ref = document.referrer || "";
  let refDomain = "";
  if (ref) {
    try {
      refDomain = new URL(ref).hostname;
    } catch {
      refDomain = "";
    }
  }

  // Derive source / medium
  let source = urlParams.get("utm_source");
  let medium = urlParams.get("utm_medium");
  const campaign = urlParams.get("utm_campaign") || undefined;
  const term = urlParams.get("utm_term") || undefined;
  const content = urlParams.get("utm_content") || undefined;

  const currentHost = window.location.hostname;
  const isInternalReferrer = !refDomain || refDomain === currentHost || refDomain === "localhost" || refDomain === "127.0.0.1" || refDomain === "0.0.0.0";

  if (!source) {
    if (refDomain && !isInternalReferrer) {
      if (/google\./i.test(refDomain)) {
        source = "google";
        medium = "organic";
      } else if (/instagram\./i.test(refDomain)) {
        source = "instagram";
        medium = "social";
      } else if (/facebook\.|fb\./i.test(refDomain)) {
        source = "facebook";
        medium = "social";
      } else if (/twitter\.|x\.com/i.test(refDomain)) {
        source = "twitter";
        medium = "social";
      } else if (/youtube\./i.test(refDomain)) {
        source = "youtube";
        medium = "video";
      } else if (/linkedin\./i.test(refDomain)) {
        source = "linkedin";
        medium = "social";
      } else if (/whatsapp\./i.test(refDomain)) {
        source = "whatsapp";
        medium = "messaging";
      } else {
        source = refDomain;
        medium = "referral";
      }
    } else {
      source = "direct";
      medium = "none";
    }
  }

  const attribution = {
    source,
    medium: medium || "none",
    campaign,
    term,
    content,
    referrer: ref || undefined,
    referrer_domain: refDomain || undefined,
    landing_page: window.location.pathname + window.location.search,
    landing_page_title: document.title || undefined,
    device_type: getDeviceType(),
    browser: getBrowser(),
    os: getOS(),
    platform: "web",
  };

  // Persist attribution only if user has granted optional analytics consent
  if (hasAnalyticsConsent()) {
    if (!localStorage.getItem("mgt_first_touch")) {
      localStorage.setItem("mgt_first_touch", JSON.stringify(attribution));
    }
    localStorage.setItem("mgt_last_touch", JSON.stringify(attribution));
  }

  return attribution;
}

// -----------------------------------------------------------------------------
// Combined Client Metadata Helper (for Signup / Login / API Requests)
// -----------------------------------------------------------------------------

export function getAttributionMetadata() {
  if (typeof window === "undefined") return { platform: "web" };
  const currentAttr = extractAttribution();
  const firstTouch = (() => {
    try {
      return JSON.parse(localStorage.getItem("mgt_first_touch") || "{}");
    } catch {
      return {};
    }
  })();

  return {
    platform: "web",
    device_type: getDeviceType(),
    browser: getBrowser(),
    os: getOS(),
    user_agent: navigator.userAgent || undefined,
    session_id: getSessionId(),
    anonymous_id: getAnonymousId(),
    source: currentAttr.source,
    medium: currentAttr.medium,
    campaign: currentAttr.campaign,
    term: currentAttr.term,
    content: currentAttr.content,
    landing_page: currentAttr.landing_page,
    referrer: currentAttr.referrer,
    first_source: firstTouch.source || currentAttr.source,
    first_medium: firstTouch.medium || currentAttr.medium,
    first_campaign: firstTouch.campaign || currentAttr.campaign,
    first_referrer: firstTouch.referrer || currentAttr.referrer,
    first_landing_page: firstTouch.landing_page || currentAttr.landing_page,
    first_device: firstTouch.device_type || currentAttr.device_type,
    first_os: firstTouch.os || currentAttr.os,
    first_browser: firstTouch.browser || currentAttr.browser,
  };
}

// -----------------------------------------------------------------------------
// Public Tracking Functions
// -----------------------------------------------------------------------------

export async function trackPageView(path, title) {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  const currentPath = path || window.location.pathname + window.location.search;
  const pageTitle = title || document.title;
  const attr = extractAttribution();

  const payload = {
    session_id: getSessionId(),
    anonymous_id: getAnonymousId(),
    event_name: EVENTS.PAGE_VIEW,
    path: currentPath,
    landing_page: attr.landing_page,
    landing_page_title: pageTitle,
    source: attr.source,
    medium: attr.medium,
    campaign: attr.campaign,
    term: attr.term,
    content: attr.content,
    referrer: attr.referrer,
    referrer_domain: attr.referrer_domain,
    device_type: attr.device_type,
    browser: attr.browser,
    os: attr.os,
  };

  try {
    await api.post("/analytics/track", payload);
  } catch {
    // Non-blocking fire and forget
  }
}

export async function trackEvent(eventName, properties = {}) {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;
  const attr = extractAttribution();

  const payload = {
    session_id: getSessionId(),
    anonymous_id: getAnonymousId(),
    event_name: eventName,
    path: window.location.pathname,
    source: attr.source,
    medium: attr.medium,
    campaign: attr.campaign,
    device_type: attr.device_type,
    browser: attr.browser,
    os: attr.os,
    properties,
  };

  try {
    await api.post("/analytics/track", payload);
  } catch {
    // Non-blocking fire and forget
  }
}
