// Central Google Maps SDK client. Owns:
//   - Script loading with the required libraries
//   - Nearby search with in-memory cache
//   - Place details lookup (photos, reviews, phone, website, hours)
//   - Directions + Distance Matrix with caching
//   - Deep-link builders for Google / Apple / Waze
//
// Everything is client-side using Google Maps JS SDK — no backend calls needed.
import { GOOGLE_MAPS_API_KEY } from "@/lib/googleMapsConfig";

const REQUIRED_LIBS = "places,geometry,routes";
let scriptPromise = null;

export function loadMapsSdk() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.places && window.google?.maps?.geometry) return Promise.resolve(window.google);
  if (!GOOGLE_MAPS_API_KEY) return Promise.resolve(null);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("google-maps-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", reject);
      return;
    }
    const s = document.createElement("script");
    s.id = "google-maps-script";
    s.async = true;
    s.defer = true;
    s.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=${REQUIRED_LIBS}&loading=async`;
    s.onload = () => resolve(window.google);
    s.onerror = (e) => { scriptPromise = null; reject(e); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

// ------------------ caches ------------------
const nearbyCache = new Map();     // key -> { at, results }
const detailsCache = new Map();    // placeId -> details
const routeCache = new Map();      // key -> route result
const matrixCache = new Map();     // key -> distance matrix element

const CACHE_TTL_MS = 5 * 60 * 1000;

function cacheKey(...parts) {
  return parts.map((p) => (typeof p === "object" ? JSON.stringify(p) : String(p))).join("|");
}

function fresh(entry) {
  return entry && Date.now() - entry.at < CACHE_TTL_MS;
}

// ------------------ nearby search ------------------
export async function nearbySearch({ lat, lng, category, radius = 5000 }) {
  const google = await loadMapsSdk();
  if (!google) return [];
  const type = category.types?.[0];
  const key = cacheKey("nearby", lat.toFixed(3), lng.toFixed(3), category.id, radius);
  const hit = nearbyCache.get(key);
  if (fresh(hit)) return hit.results;

  const svc = new google.maps.places.PlacesService(document.createElement("div"));
  const req = {
    location: new google.maps.LatLng(lat, lng),
    radius,
    type,
  };
  if (category.keyword) req.keyword = category.keyword;

  const results = await new Promise((resolve) => {
    svc.nearbySearch(req, (res, status) => {
      if (
        status === google.maps.places.PlacesServiceStatus.OK ||
        status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS
      ) {
        resolve(res || []);
      } else {
        resolve([]);
      }
    });
  });

  const mapped = results.slice(0, 20).map((p) => ({
    place_id: p.place_id,
    name: p.name,
    lat: p.geometry?.location?.lat?.(),
    lng: p.geometry?.location?.lng?.(),
    rating: p.rating,
    user_ratings_total: p.user_ratings_total,
    vicinity: p.vicinity,
    photo:
      p.photos?.[0]?.getUrl?.({ maxWidth: 320, maxHeight: 180 }) || null,
    open_now: p.opening_hours?.isOpen?.() ?? p.opening_hours?.open_now,
    price_level: p.price_level,
    icon_bg: p.icon_background_color,
    types: p.types,
    distance_m: distanceMeters(lat, lng, p.geometry?.location?.lat?.(), p.geometry?.location?.lng?.()),
  }));

  mapped.sort((a, b) => (a.distance_m ?? 1e9) - (b.distance_m ?? 1e9));
  nearbyCache.set(key, { at: Date.now(), results: mapped });
  return mapped;
}

// ------------------ place details ------------------
export async function placeDetails(placeId) {
  if (!placeId) return null;
  if (detailsCache.has(placeId)) return detailsCache.get(placeId);
  const google = await loadMapsSdk();
  if (!google) return null;
  const svc = new google.maps.places.PlacesService(document.createElement("div"));
  const details = await new Promise((resolve) => {
    svc.getDetails(
      {
        placeId,
        fields: [
          "place_id", "name", "formatted_address", "geometry",
          "international_phone_number", "formatted_phone_number",
          "website", "opening_hours", "photos", "rating", "user_ratings_total",
          "reviews", "url", "types", "price_level",
        ],
      },
      (place, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !place) {
          resolve(null);
          return;
        }
        resolve({
          place_id: place.place_id,
          name: place.name,
          address: place.formatted_address,
          lat: place.geometry?.location?.lat?.(),
          lng: place.geometry?.location?.lng?.(),
          phone: place.formatted_phone_number || place.international_phone_number,
          website: place.website,
          rating: place.rating,
          user_ratings_total: place.user_ratings_total,
          open_now: place.opening_hours?.isOpen?.(),
          weekday_text: place.opening_hours?.weekday_text || [],
          photos: (place.photos || []).slice(0, 6).map((ph) => ph.getUrl({ maxWidth: 800, maxHeight: 480 })),
          reviews: (place.reviews || []).slice(0, 3).map((r) => ({
            author: r.author_name,
            rating: r.rating,
            text: r.text,
            time: r.relative_time_description,
          })),
          google_url: place.url,
          types: place.types,
        });
      }
    );
  });
  if (details) detailsCache.set(placeId, details);
  return details;
}

// ------------------ turn-by-turn steps ------------------
// Returns an array of steps for in-app navigation with distance + duration
// and an HTML instruction. Falls back to a single "head to destination"
// synthetic step if Google Directions is blocked, so the InAppNavigation
// banner never gets stuck on "Loading directions…".
export async function getRouteSteps(from, to, opts = {}) {
  if (!from || !to) return [];
  try {
    const google = await loadMapsSdk();
    if (google) {
      const svc = new google.maps.DirectionsService();
      const res = await Promise.race([
        new Promise((resolve) => svc.route(
          {
            origin: from,
            destination: to,
            travelMode: google.maps.TravelMode[opts.travelMode || "DRIVING"],
            drivingOptions: { departureTime: new Date() },
          },
          (r, s) => resolve(s === "OK" && r?.routes?.[0] ? r : null),
        )),
        new Promise((resolve) => setTimeout(() => resolve(null), 6000)),
      ]);
      if (res) {
        const leg = res.routes[0].legs[0];
        return leg.steps.map((st) => ({
          instruction: st.instructions,
          distance_m: st.distance?.value ?? 0,
          distance_text: st.distance?.text ?? "",
          duration_min: st.duration ? Math.round(st.duration.value / 60) : 0,
          maneuver: st.maneuver || null,
          start: { lat: st.start_location.lat(), lng: st.start_location.lng() },
          end:   { lat: st.end_location.lat(),   lng: st.end_location.lng()   },
          path:  st.path?.map((p) => ({ lat: p.lat(), lng: p.lng() })) || [],
        }));
      }
    }
  } catch { /* fall through */ }

  // Fallback: synthetic single-step "head towards destination" so the
  // InAppNavigation banner still shows distance / ETA + an exit button.
  const dm = distanceMeters(from.lat, from.lng, to.lat, to.lng) || 0;
  return [{
    instruction: "Head towards <b>destination</b>",
    distance_m: dm,
    distance_text: dm < 1000 ? `${Math.round(dm)} m` : `${(dm / 1000).toFixed(1)} km`,
    duration_min: Math.round((dm / 1000 / 45) * 60), // rough 45 km/h avg
    maneuver: "straight",
    start: { lat: from.lat, lng: from.lng },
    end:   { lat: to.lat,   lng: to.lng   },
    path:  [{ lat: from.lat, lng: from.lng }, { lat: to.lat, lng: to.lng }],
  }];
}

// ------------------ directions (with alternatives) ------------------
// Returns up to 3 alternative routes with distance + traffic-aware ETA.
// Falls back to backend /api/maps/route proxy, then straight-line, so the UI
// always renders at least one primary route even when Google API is blocked.
export async function driveRouteAlternatives(from, to, opts = {}) {
  if (!from || !to) return [];
  const key = cacheKey(
    "diralt", from.lat.toFixed(4), from.lng.toFixed(4), to.lat.toFixed(4), to.lng.toFixed(4),
    opts.travelMode || "DRIVING", opts.avoid || {},
  );
  const hit = routeCache.get(key);
  if (fresh(hit)) return hit.route;

  // 1) Google Maps JS SDK (with 6-second timeout so we don't hang forever
  //    if DirectionsService silently drops the callback when the API is blocked)
  try {
    const google = await loadMapsSdk();
    if (google) {
      const svc = new google.maps.DirectionsService();
      const avoid = opts.avoid || {};
      const res = await Promise.race([
        new Promise((resolve) => {
          svc.route(
            {
              origin: from,
              destination: to,
              travelMode: google.maps.TravelMode[opts.travelMode || "DRIVING"],
              drivingOptions: { departureTime: new Date() },
              provideRouteAlternatives: true,
              avoidTolls: !!avoid.tolls,
              avoidHighways: !!avoid.highways,
              avoidFerries: !!avoid.ferries,
            },
            (result, status) => {
              if (status === "OK" && result?.routes?.length) resolve(result);
              else resolve(null);
            }
          );
        }),
        new Promise((resolve) => setTimeout(() => resolve(null), 6000)),
      ]);
      if (res?.routes?.length) {
        const out = res.routes.slice(0, 3).map((route) => {
          const leg = route.legs[0];
          return {
            path: route.overview_path,
            distance_km: leg.distance ? Math.round((leg.distance.value / 1000) * 10) / 10 : null,
            duration_min: leg.duration ? Math.round(leg.duration.value / 60) : null,
            duration_in_traffic_min: leg.duration_in_traffic ? Math.round(leg.duration_in_traffic.value / 60) : null,
            summary: route.summary,
            bounds: route.bounds,
            warnings: route.warnings || [],
            source: "google",
          };
        });
        routeCache.set(key, { at: Date.now(), route: out });
        return out;
      }
    }
  } catch { /* fall through */ }

  // 2) Backend proxy (returns straight-line when Google upstream fails)
  try {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (backendUrl) {
      const url = new URL(`${backendUrl.replace(/\/$/, "")}/api/maps/route`);
      url.searchParams.set("from_lat", String(from.lat));
      url.searchParams.set("from_lng", String(from.lng));
      url.searchParams.set("to_lat",   String(to.lat));
      url.searchParams.set("to_lng",   String(to.lng));
      const resp = await fetch(url.toString(), { credentials: "include" });
      if (resp.ok) {
        const data = await resp.json();
        const out = [{
          path: [{ lat: from.lat, lng: from.lng }, { lat: to.lat, lng: to.lng }],
          distance_km: data.distance_km,
          duration_min: data.duration_min,
          duration_in_traffic_min: data.duration_in_traffic_min,
          summary: data.summary || (data.source === "google" ? "Best route" : "Estimated route"),
          bounds: null,
          warnings: [],
          source: data.source || "backend",
        }];
        routeCache.set(key, { at: Date.now(), route: out });
        return out;
      }
    }
  } catch { /* fall through */ }

  // 3) Pure-JS straight-line fallback so the UI always shows something
  const km = (distanceMeters(from.lat, from.lng, to.lat, to.lng) || 0) / 1000;
  const out = [{
    path: [{ lat: from.lat, lng: from.lng }, { lat: to.lat, lng: to.lng }],
    distance_km: Math.round(km * 10) / 10,
    duration_min: Math.round((km / 45) * 60), // rough 45 km/h avg
    duration_in_traffic_min: null,
    summary: "Straight-line estimate",
    bounds: null,
    warnings: [],
    source: "straight-line",
  }];
  routeCache.set(key, { at: Date.now(), route: out });
  return out;
}

// ------------------ directions ------------------
// Tries backend proxy first (`/api/maps/route`) for caching; falls back to
// the Google Maps JS SDK directly if the proxy is unreachable.
export async function driveRoute(from, to) {
  if (!from || !to) return null;
  const key = cacheKey("dir", from.lat.toFixed(4), from.lng.toFixed(4), to.lat.toFixed(4), to.lng.toFixed(4));
  const hit = routeCache.get(key);
  if (fresh(hit)) return hit.route;

  // 1) Backend proxy (server-side cache, cheaper on quota)
  try {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (backendUrl) {
      const url = new URL(`${backendUrl.replace(/\/$/, "")}/api/maps/route`);
      url.searchParams.set("from_lat", String(from.lat));
      url.searchParams.set("from_lng", String(from.lng));
      url.searchParams.set("to_lat", String(to.lat));
      url.searchParams.set("to_lng", String(to.lng));
      const resp = await fetch(url.toString(), { credentials: "include" });
      if (resp.ok) {
        const data = await resp.json();
        // Decode polyline server sends encoded string; we skip decoding here
        // since map polylines use JS SDK — this proxy is mainly for
        // distance/ETA numbers.
        const out = {
          path: null,
          distance_km: data.distance_km,
          duration_min: data.duration_min,
          duration_in_traffic_min: data.duration_in_traffic_min,
          summary: data.summary,
          bounds: null,
          source: data.source,
        };
        routeCache.set(key, { at: Date.now(), route: out });
        return out;
      }
    }
  } catch (err) {
    // fall through to direct SDK
  }

  // 2) Direct Google Maps JS SDK
  const google = await loadMapsSdk();
  if (!google) return null;
  const svc = new google.maps.DirectionsService();
  const res = await new Promise((resolve) => {
    svc.route(
      {
        origin: from,
        destination: to,
        travelMode: google.maps.TravelMode.DRIVING,
        drivingOptions: { departureTime: new Date() },
        provideRouteAlternatives: false,
      },
      (result, status) => {
        if (status === "OK" && result?.routes?.[0]) resolve(result);
        else resolve(null);
      }
    );
  });
  if (!res) return null;
  const route = res.routes[0];
  const leg = route.legs[0];
  const out = {
    path: route.overview_path,
    distance_km: leg.distance ? Math.round((leg.distance.value / 1000) * 10) / 10 : null,
    duration_min: leg.duration ? Math.round(leg.duration.value / 60) : null,
    duration_in_traffic_min: leg.duration_in_traffic ? Math.round(leg.duration_in_traffic.value / 60) : null,
    summary: route.summary,
    bounds: route.bounds,
  };
  routeCache.set(key, { at: Date.now(), route: out });
  return out;
}

// ------------------ distance matrix (1:N) ------------------
export async function distanceMatrix(origin, destinations) {
  if (!origin || !destinations?.length) return [];
  const google = await loadMapsSdk();
  if (!google) return [];
  const svc = new google.maps.DistanceMatrixService();
  return new Promise((resolve) => {
    svc.getDistanceMatrix(
      {
        origins: [origin],
        destinations,
        travelMode: google.maps.TravelMode.DRIVING,
        drivingOptions: { departureTime: new Date() },
      },
      (res, status) => {
        if (status !== "OK" || !res?.rows?.[0]) {
          resolve([]);
          return;
        }
        const row = res.rows[0].elements.map((el, i) => ({
          index: i,
          distance_m: el.distance?.value ?? null,
          distance_km: el.distance ? Math.round((el.distance.value / 1000) * 10) / 10 : null,
          duration_min: el.duration ? Math.round(el.duration.value / 60) : null,
          duration_in_traffic_min: el.duration_in_traffic ? Math.round(el.duration_in_traffic.value / 60) : null,
          status: el.status,
        }));
        resolve(row);
      }
    );
  });
}

// ------------------ deep links ------------------
export function navigationLinks({ lat, lng, name }) {
  const label = encodeURIComponent(name || "Destination");
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_name=${label}&travelmode=driving`,
    apple: `https://maps.apple.com/?daddr=${lat},${lng}&q=${label}`,
    waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
  };
}

// ------------------ pure math ------------------
export function distanceMeters(aLat, aLng, bLat, bLng) {
  if ([aLat, aLng, bLat, bLng].some((v) => v == null || !Number.isFinite(v))) return null;
  const R = 6371000;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.asin(Math.sqrt(a)));
}

export function centroid(points) {
  const pts = points.filter((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng));
  if (!pts.length) return null;
  const lat = pts.reduce((s, p) => s + p.lat, 0) / pts.length;
  const lng = pts.reduce((s, p) => s + p.lng, 0) / pts.length;
  return { lat, lng };
}

// Classify member motion status from consecutive locations
export function classifyMotion(loc, prevLoc) {
  if (!loc) return "offline";
  const ageMs = Date.now() - new Date(loc.ts).getTime();
  if (ageMs > 5 * 60_000) return "offline";
  const speed = Number(loc.speed || 0);
  if (speed > 1.5) return "moving";
  if (prevLoc) {
    const d = distanceMeters(prevLoc.lat, prevLoc.lng, loc.lat, loc.lng) || 0;
    if (d < 15 && ageMs > 60_000) return "stopped";
  }
  return "online";
}
