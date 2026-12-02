/**
 * Google Places (geocoding + autocomplete) helpers.
 * Returns the same shape as /lib/geocode.js for drop-in use.
 *
 * Requires NEXT_PUBLIC_GOOGLE_MAPS_API_KEY. When the key is missing, callers should
 * fall back to /lib/geocode.js (Photon).
 */
import { GOOGLE_MAPS_API_KEY } from "@/lib/googleMapsConfig";

let scriptPromise = null;

/**
 * Loads the Google Maps JS SDK (only `places` library required for autocomplete).
 * Multiple calls return the same in-flight promise.
 */
export function loadGoogleMapsScript() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.places) return Promise.resolve(window.google);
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
    s.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
    s.onload = () => resolve(window.google);
    s.onerror = (e) => { scriptPromise = null; reject(e); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Autocomplete predictions for a query string.
 * Returns array of { place_id, primary, secondary, display_name }.
 * Resolve to lat/lng later via {@link resolvePlace}.
 */
let googleRejected = false;

export async function googleAutocomplete(q,length, { biasLat, biasLng } = {}) {
  if (googleRejected || !q || q.trim().length < length) return [];
  const google = await loadGoogleMapsScript().catch(() => null);
  if (!google) return [];
  return new Promise((resolve) => {
    const svc = new google.maps.places.AutocompleteService();
    const req = { input: q };
    if (biasLat != null && biasLng != null && google.maps.LatLng) {
      req.locationBias = {
        radius: 50000,
        center: new google.maps.LatLng(biasLat, biasLng),
      };
    }
    svc.getPlacePredictions(req, (predictions, status) => {
      if (status === google.maps.places.PlacesServiceStatus.REQUEST_DENIED) googleRejected = true;
      if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
        resolve([]);
        return;
      }
      resolve(predictions.map((p) => ({
        place_id: p.place_id,
        primary: p.structured_formatting?.main_text || p.description,
        secondary: p.structured_formatting?.secondary_text || "",
        display_name: p.description,
      })));
    });
  });
}

/**
 * Resolve a Place ID into { lat, lng, display_name }.
 */
export async function resolvePlace(placeId) {
  const google = await loadGoogleMapsScript();
  if (!google || !placeId) return null;
  return new Promise((resolve) => {
    // Use a hidden div for PlacesService (required by API)
    const tmp = document.createElement("div");
    const svc = new google.maps.places.PlacesService(tmp);
    svc.getDetails({ placeId, fields: ["geometry", "formatted_address", "name"] }, (place, status) => {
      if (status !== google.maps.places.PlacesServiceStatus.OK || !place?.geometry?.location) {
        resolve(null);
        return;
      }
      resolve({
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
        display_name: place.formatted_address || place.name || "",
      });
    });
  });
}


export async function reverseGeocode(lat, lng) {
  if (!window.google?.maps?.Geocoder) return null;

  const geocoder = new window.google.maps.Geocoder();

  return new Promise((resolve) => {
    geocoder.geocode(
      {
        location: { lat, lng },
      },
      (results, status) => {
        if (
          status === "OK" &&
          results &&
          results.length
        ) {
          resolve({
            display_name: results[0].formatted_address,
          });
        } else {
          resolve(null);
        }
      }
    );
  });
}