/**
 * Google Maps configuration helpers.
 *
 * IMPORTANT: API keys are read from env. Add the following to /user/frontend/.env :
 *   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=<your_google_maps_javascript_api_key>
 *   NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=<your_map_id>   (required for AdvancedMarker)
 *
 * If the key is missing, the app falls back to the existing Leaflet/OSM map and
 * Photon-based autocomplete — the rest of the app keeps working seamlessly.
 */

export const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

// Optional: use a Google Maps Map ID to enable AdvancedMarker (recommended).
// Without a Map ID, AdvancedMarker won't render — we'll fall back to default markers.
export const GOOGLE_MAPS_MAP_ID =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "";

export const isGoogleMapsConfigured = () =>
  Boolean(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_API_KEY.length > 5);
