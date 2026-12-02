/**
 * LiveMap — picks the best implementation at runtime.
 *
 *  - If NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is configured  Google Maps (full features).
 *  - Otherwise                                  Leaflet/OSM fallback (no key required).
 *
 * Both implementations share the same prop signature, so swapping is transparent
 * to callers (TripDetail, etc.).
 */
import { isGoogleMapsConfigured } from "@/lib/googleMapsConfig";
import GoogleLiveMap from "@/components/GoogleLiveMap";
import LeafletLiveMap from "@/components/LeafletLiveMap";

export default function LiveMap(props) {
  if (isGoogleMapsConfigured()) {
    return <GoogleLiveMap {...props} />;
  }
  return <LeafletLiveMap {...props} />;
}
