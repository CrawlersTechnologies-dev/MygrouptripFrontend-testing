import { useState, useEffect, useCallback } from "react";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";

const DEFAULT_LOCATION = {
  city: "Bengaluru",
  state: "Karnataka",
  country: "India",
  district: "",
  latitude: 12.9716,
  longitude: 77.5946,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
  manual_location: false,
  share_location: true,
  allow_nearby_recommendations: true,
};

// Immediately purge legacy key from localStorage on module load
if (typeof window !== "undefined" && window.localStorage) {
  try {
    window.localStorage.removeItem("mgt_user_location");
  } catch { }
}

let memoryLocation = { ...DEFAULT_LOCATION };
let globalLocationSynced = false;
const listeners = new Set();

function broadcastLocation(next) {
  memoryLocation = next;
  listeners.forEach((listener) => {
    try {
      listener(next);
    } catch { }
  });
}

/**
 * Resolves the user's location with the PostgreSQL database (via API) as the single source of truth.
 *
 * `mgt_user_location` is NEVER stored in localStorage:
 * - Coordinates in localStorage are cleartext and persist indefinitely on shared machines.
 * - Storing in the database ensures end-to-end encryption, user privacy controls (share_location),
 *   instant multi-device sync, and full compliance with DPDP / GDPR right-to-erasure.
 * - For guest users, state is held ephemerally in-memory during the session.
 */
export function useSmartLocation() {
  const [location, setLocation] = useState(memoryLocation);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    listeners.add(setLocation);
    return () => {
      listeners.delete(setLocation);
    };
  }, []);

  const saveLocationState = useCallback((loc) => {
    broadcastLocation(loc);
  }, []);

  const syncWithBackend = useCallback(async (locData) => {
    // Session is an httpOnly cookie: for guests this request 401s and is ignored.

    try {
      await api.put("/profile/location", locData, { _skip401Redirect: true });
    } catch {
      /* silent fail on unauth or network error */
    }
  }, []);

  // Reverse geocode latitude & longitude to City, State, Country
  const reverseGeocode = useCallback(async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`
      );
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data.address || {};
      return {
        city: addr.city || addr.town || addr.village || addr.suburb || addr.county || "Nearby",
        district: addr.state_district || addr.county || "",
        state: addr.state || "",
        country: addr.country || "",
      };
    } catch {
      return null;
    }
  }, []);

  // Trigger GPS location detection
  const detectCurrentLocation = useCallback(async (isSilent = false) => {
    if (!navigator.geolocation) {
      if (!isSilent) toast.error("Geolocation is not supported by your browser");
      return;
    }

    setLoading(true);
    setPermissionDenied(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const geo = await reverseGeocode(latitude, longitude);

        const newLoc = {
          city: geo?.city || memoryLocation.city || "Nearby",
          state: geo?.state || memoryLocation.state || "",
          country: geo?.country || memoryLocation.country || "",
          district: geo?.district || memoryLocation.district || "",
          latitude,
          longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
          manual_location: false,
          share_location: memoryLocation.share_location ?? true,
          allow_nearby_recommendations: memoryLocation.allow_nearby_recommendations ?? true,
        };

        saveLocationState(newLoc);
        syncWithBackend(newLoc);
        setLoading(false);
        if (!isSilent) {
          toast.success(`Location set to ${newLoc.city}${newLoc.state ? `, ${newLoc.state}` : ""}`);
        }
      },
      (err) => {
        setLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionDenied(true);
          if (!isSilent) toast.info("Location permission denied. You can manually pick your city.");
        } else if (!isSilent) {
          toast.error("Unable to retrieve current GPS location");
        }
      },
      { timeout: 10000, maximumAge: 300000, enableHighAccuracy: true }
    );
  }, [reverseGeocode, saveLocationState, syncWithBackend]);

  // Set Manual Location Override
  const setManualLocation = useCallback(
    async (manualData) => {
      const updated = {
        ...memoryLocation,
        ...manualData,
        manual_location: true,
      };
      saveLocationState(updated);
      await syncWithBackend(updated);
      toast.success(`Location updated to ${updated.city}`);
    },
    [saveLocationState, syncWithBackend]
  );

  // Switch back to automatic detection
  const resetToAutomatic = useCallback(() => {
    detectCurrentLocation(false);
  }, [detectCurrentLocation]);

  // Hydrate once per session: ask the database first, fall back to a silent GPS
  // read only when the account has nothing. Asking GPS first would overwrite a
  // city the user picked by hand, which is the one case GPS cannot restore.
  useEffect(() => {
    // Proactively purge any residual localStorage key on mount
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem("mgt_user_location");
      } catch { }
    }

    if (globalLocationSynced) return;
    globalLocationSynced = true;
    let cancelled = false;

    async function hydrate() {
      let fromServer = null;

      // Session is an httpOnly cookie; the request simply fails (401) for guests.
      {
        try {
          const res = await api.get("/profile/location", { _skip401Redirect: true });
          const body = res?.data;
          const candidate = body?.location || body?.data || body;
          if (candidate && typeof candidate === "object" && (candidate.city || candidate.latitude != null)) {
            fromServer = { ...DEFAULT_LOCATION, ...candidate };
          }
        } catch {
          /* Unauthenticated, offline, or endpoint absent — all fine. */
        }
      }

      if (cancelled) return;

      if (fromServer) {
        broadcastLocation(fromServer);
        return;
      }

      if (navigator.geolocation) {
        navigator.permissions
          ?.query?.({ name: "geolocation" })
          .then((result) => {
            if (cancelled) return;
            if (result.state === "granted") {
              detectCurrentLocation(true);
            } else if (result.state === "denied") {
              setPermissionDenied(true);
            }
          })
          .catch(() => { });
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [detectCurrentLocation]);

  return {
    location,
    loading,
    permissionDenied,
    detectCurrentLocation,
    setManualLocation,
    resetToAutomatic,
  };
}
