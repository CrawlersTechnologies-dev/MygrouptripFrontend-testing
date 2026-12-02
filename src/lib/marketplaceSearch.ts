import type { MarketplaceTrip } from "@/types/marketplace";
import { isAgencyVerified } from "@/lib/agencyTrip";

/*
 * Apply the homepage search (and listing filters) to departures.
 * Understands:
 *   month       "2026-12" (new search) or "december" (older links)
 *   travellers  a head-count ("4") or the older buckets "1" | "2" | "3-5" | "6+"
 *   duration    "2-3" | "4-6" | "7+"
 *   verified    "1"  → only KYC-verified operators
 *   max_price   number → price per person at or below it
 *   min_price   number → price per person at or above it
 *   women_only  "1"  → trips marked women-only
 */

const BUCKET_MIN: Record<string, number> = { "1": 1, "2": 2, "3-5": 3, "6+": 6 };

export const DURATION_RANGES: Record<string, [number, number]> = {
  "2-3": [1, 3],
  "4-6": [4, 6],
  "7+": [7, Number.POSITIVE_INFINITY],
};

export function tripDurationDays(trip: MarketplaceTrip): number | null {
  const raw = trip as unknown as Record<string, unknown>;
  const explicit = Number(raw.duration_days ?? raw.days);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const start = new Date(String(trip.travel_date || trip.start_date || ""));
  const end = new Date(String(raw.end_date || ""));
  if (Number.isFinite(start.getTime()) && Number.isFinite(end.getTime())) {
    const d = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
    if (d > 0) return d;
  }
  return null;
}

export function tripPricePerPerson(trip: MarketplaceTrip): number {
  const raw = trip as unknown as Record<string, unknown>;
  return Number(raw.starting_price ?? raw.unit_price ?? trip.price_per_person ?? trip.price ?? 0) || 0;
}

export function matchesDepartureSearch(trip: MarketplaceTrip, params: URLSearchParams): boolean {
  const raw = trip as unknown as Record<string, unknown>;

  const month = params.get("month");
  if (month && month !== "any") {
    const date = new Date(String(trip.travel_date || trip.start_date || ""));
    if (!Number.isFinite(date.getTime())) return false;
    if (/^\d{4}-\d{2}$/.test(month)) {
      const ym = date.toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Kolkata" }).slice(0, 7);
      if (ym !== month) return false;
    } else if (date.toLocaleString("en-US", { month: "long", timeZone: "Asia/Kolkata" }).toLowerCase() !== month.toLowerCase()) {
      return false;
    }
  }

  const travellers = params.get("travellers") || "";
  const minimum = BUCKET_MIN[travellers] ?? (/^\d+$/.test(travellers) ? Number(travellers) : 0);
  if (minimum > 0) {
    // Unknown availability must not be represented as enough seats for this group.
    if (trip.available_seats == null || !Number.isFinite(Number(trip.available_seats)) ||
        Number(trip.available_seats) < minimum) return false;
  }

  const duration = params.get("duration");
  if (duration && DURATION_RANGES[duration]) {
    const days = tripDurationDays(trip);
    const [min, max] = DURATION_RANGES[duration];
    if (days == null || days < min || days > max) return false;
  }

  if (params.get("verified") === "1" && !isAgencyVerified(trip)) return false;

  const price = tripPricePerPerson(trip);
  const maxPrice = Number(params.get("max_price"));
  if (Number.isFinite(maxPrice) && maxPrice > 0 && (price <= 0 || price > maxPrice)) return false;
  const minPrice = Number(params.get("min_price"));
  if (Number.isFinite(minPrice) && minPrice > 0 && price < minPrice) return false;

  if (params.get("women_only") === "1") {
    const flag = raw.women_only ?? raw.is_women_only ?? raw.gender_preference;
    const yes = flag === true || String(flag || "").toLowerCase().includes("women") || String(flag || "").toLowerCase() === "female";
    if (!yes) return false;
  }

  return true;
}
