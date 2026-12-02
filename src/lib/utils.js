import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Capitalizes words in a title / trip name, preserving lower-case for minor conjunctions/prepositions.
 * @param {string} text - Title or trip name
 * @param {string} [fallback="Untitled Trip"] - Fallback string if text is empty
 * @returns {string}
 */
export function capitalizeTitle(text, fallback = "Untitled Trip") {
  if (!text || typeof text !== "string" || !text.trim()) return fallback;
  const lowerArticles = new Set(["to", "and", "the", "of", "in", "for", "on", "at", "by", "a", "an"]);
  return text
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && lowerArticles.has(lower)) {
        return lower;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/**
 * Extracts the first city / short location from a comma-separated address or location string.
 * @param {string} locationStr
 * @returns {string}
 */
export function formatShortCity(locationStr) {
  if (!locationStr || typeof locationStr !== "string") return "";
  const parts = locationStr.split(",");
  return parts[0]?.trim() || locationStr.trim();
}

/**
 * Formats a date string into a user-friendly format (e.g. "Mon, Oct 12, 2026").
 * @param {string|Date} dateStr
 * @param {string} [fallback="Flexible Date"]
 * @returns {string}
 */
export function formatDisplayDate(dateStr, fallback = "Flexible Date") {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return String(dateStr);
  }
}

/**
 * Converts a clock value to a 12-hour AM/PM string (e.g. "14:30" -> "2:30 PM").
 * Intended for schedule/departure times, NOT for message timestamps — use
 * `formatTime` or `formatMessageTime` for those.
 * @param {string} timeStr
 * @returns {string}
 */
export function formatClockTime12h(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return "";
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return timeStr;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampmInput = match[3];
  if (ampmInput) return `${hours}:${minutes} ${ampmInput.toUpperCase()}`;

  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${ampm}`;
}

/**
 * Formats a timestamp or Date to a 2-digit hour:minute time string.
 * Values that are not parseable dates are passed through untouched, so strings
 * that are already display-ready ("10:30 AM") survive unchanged.
 * @param {string|number|Date|null} [raw]
 * @returns {string}
 */
export function formatTime(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return typeof raw === "string" ? raw : "";
}

/**
 * Chat stamp for a raw timestamp: "10:30 AM" for today, "Mar 3, 10:30 AM" otherwise.
 * @param {string|number|Date|null} [raw]
 * @returns {string}
 */
export function formatChatStamp(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return typeof raw === "string" ? raw : "";
  const isToday = d.toDateString() === new Date().toDateString();
  return isToday
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
}

/**
 * Message-aware wrapper around `formatTime`. Accepts a message-like object and
 * resolves its time field using the precedence the chat UIs have always used:
 * `timestamp` -> `time` -> `created_at`.
 * @param {Object|string|number|Date|null} [msg]
 * @returns {string}
 */
export function formatMessageTime(msg) {
  if (msg === null || msg === undefined) return "";
  if (typeof msg !== "object" || msg instanceof Date) return formatTime(msg);
  return formatTime(msg.timestamp || msg.time || msg.created_at);
}

/**
 * Generates or extracts a clean, SEO-friendly public slug for a tour operator.
 * Replaces all spaces with hyphens (-) and removes special characters.
 * Example: "GRM Travels" -> "grm-travels"
 * @param {Object} operator
 * @returns {string}
 */
export function getOperatorPublicSlug(operator) {
  if (!operator) return "tour-operator";
  if (operator.slug && typeof operator.slug === "string") {
    return operator.slug
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  const name = (
    operator.display_name ||
    operator.agency_name ||
    operator.legal_business_name ||
    operator.name ||
    ""
  ).toLowerCase().trim();

  const clean = name
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return clean || operator.host_id || operator.agency_id || operator.user_id || "tour-operator";
}

import { isCommunityTrip } from "./tripClassification.js";

/**
 * Returns the canonical SEO public URL for a trip.
 * 
 * Canonical URL Structure:
 * - Community Trips: /community-trips/:slug (or fallback /community-trips/:id)
 * - Tour Operator / Commercial Trips: /:operatorSlug/:tripSlug or /tours/:slug (or fallback /trips/:id)
 *
 * @param {Object} trip
 * @returns {string}
 */
export function getPublicTripUrl(trip) {
  if (!trip) return "/trips";

  const isCommunity = isCommunityTrip(trip);
  const slug = trip.public_trip_id || trip.slug;
  const id = trip.trip_id || trip.id;

  if (isCommunity) {
    if (slug) return `/community-trips/${slug}`;
    if (id) return `/community-trips/${id}`;
    return "/community-trips";
  }

  // Commercial / Tour Operator Trip
  const opSlug =
    trip.operator_slug ||
    trip.host_profile?.slug ||
    (trip.agency_name ? getOperatorPublicSlug({ name: trip.agency_name }) : null);

  const tripIdentifier = slug || id;

  if (opSlug && tripIdentifier) {
    return `/${opSlug}/${tripIdentifier}`;
  }

  if (slug) {
    return `/tours/${slug}`;
  }

  return id ? `/trips/${id}` : "/tours";
}

export const getTripPublicUrl = getPublicTripUrl;

export {
  validateTripName,
  cleanTripName,
  MAX_NAME_LEN,
  MAX_DESC_LEN,
  MAX_AGENCY_DESC_LEN,
} from "./validation.js";
