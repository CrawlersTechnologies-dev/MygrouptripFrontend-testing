// Fast geocoding via Photon (Komoot) — way snappier than Nominatim for autocomplete
// Falls back to Nominatim if Photon fails
import { isGoogleMapsConfigured } from "@/lib/googleMapsConfig";
import { loadGoogleMapsScript } from "@/lib/googlePlaces";

// India bounding box (minLon, minLat, maxLon, maxLat). The centroid is a common
// "no location yet" default, so it must never be used to bias results.
const INDIA_BBOX = "68.1,6.5,97.4,35.7";
const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

export function hasRealBias(lat, lng) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(Math.abs(lat - INDIA_CENTER.lat) < 0.001 && Math.abs(lng - INDIA_CENTER.lng) < 0.001)
  );
}

function dedupePlaces(places) {
  const seen = new Set();
  return places.filter((p) => {
    const key = `${p.primary}|${p.secondary}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function photonFeatureToPlace(f, idx = 0) {
  const p = f?.properties || {};
  const [lng, lat] = f?.geometry?.coordinates || [];
  const primary = p.name || p.street || p.city || p.state || "";
  const secondary = [p.locality || p.district, p.city || p.county, p.state]
    .filter((part, i, arr) => part && part !== primary && arr.indexOf(part) === i)
    .join(", ");
  return {
    place_id: `${p.osm_type || "p"}-${p.osm_id || idx}-${lat}-${lng}`,
    primary,
    secondary,
    display_name: [primary, secondary].filter(Boolean).join(", "),
    lat,
    lng,
  };
}

/**
 * Type-ahead place search limited to India: areas, landmarks, beaches and other
 * POIs as well as cities. Photon first, Nominatim as a fallback.
 */
export async function geocode(q, { biasLat, biasLng, limit = 8, signal } = {}) {
  if (!q || q.trim().length < 2) return [];
  try {
    const params = new URLSearchParams({ q: q.trim(), limit: String(limit), lang: "en", bbox: INDIA_BBOX });
    if (hasRealBias(biasLat, biasLng)) {
      params.set("lat", String(biasLat));
      params.set("lon", String(biasLng));
    }
    const r = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, { signal });
    if (!r.ok) throw new Error("photon down");
    const j = await r.json();
    return dedupePlaces(
      (j.features || [])
        .map(photonFeatureToPlace)
        .filter((x) => x.primary && typeof x.lat === "number" && typeof x.lng === "number"),
    );
  } catch (err) {
    if (err?.name === "AbortError") return [];
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=${limit}&q=${encodeURIComponent(q.trim())}`,
        { headers: { "Accept-Language": "en" }, signal }
      );
      const arr = await r.json();
      return arr.map((x) => {
        const head = x.display_name.split(",")[0];
        return {
          place_id: String(x.place_id),
          primary: head,
          secondary: x.display_name.split(",").slice(1, 4).join(",").trim(),
          display_name: x.display_name,
          lat: parseFloat(x.lat),
          lng: parseFloat(x.lon),
        };
      });
    } catch {
      return [];
    }
  }
}

export async function routePreview(from, to) {
  if (!from || !to) return null;
  // Prefer Google Directions when configured
  if (isGoogleMapsConfigured()) {
    try {
      const google = await loadGoogleMapsScript();
      if (google?.maps) {
        const svc = new google.maps.DirectionsService();
        const result = await new Promise((resolve) => {
          svc.route(
            {
              origin: { lat: from[0], lng: from[1] },
              destination: { lat: to[0], lng: to[1] },
              travelMode: google.maps.TravelMode.DRIVING,
            },
            (res, status) => resolve(status === "OK" ? res : null)
          );
        });
        if (result?.routes?.[0]?.legs?.[0]) {
          const leg = result.routes[0].legs[0];
          return {
            distance_km: (leg.distance.value / 1000).toFixed(1),
            duration_min: Math.round(leg.duration.value / 60),
          };
        }
      }
    } catch {}
  }
  // OSRM fallback
  try {
    const r = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=false`
    );
    const j = await r.json();
    if (j.routes?.length) {
      return {
        distance_km: (j.routes[0].distance / 1000).toFixed(1),
        duration_min: Math.round(j.routes[0].duration / 60),
      };
    }
  } catch {}
  return null;
}

/**
 * Reverse-geocode lat/lng into a real place name via Photon (Komoot), no API key needed.
 * Mirrors the shape of reverseGeocode() in googlePlaces.js: { display_name }.
 */
export async function reverseGeocodePhoton(lat, lng) {
  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const f = data?.features?.[0];
    if (!f) return null;
    const p = f.properties || {};
   
    const parts = [
      p.name,
      p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street,
      p.locality,
      p.city,
      p.state,
      p.postcode,
      p.country,
    ].filter(Boolean);
    const display_name = [...new Set(parts)].join(", ");
    return display_name ? { display_name } : null;
  } catch (err) {
    console.error("Photon reverse geocode failed:", err);
    return null;
  }
}

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}