import { useCallback, useMemo, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { FEATURES } from "@/config/tripFeatures";

/**
 * Which trip features this ACCOUNT has hidden from the Features menu.
 *
 * Backed by `user.hidden_features` on the account (PUT /profile/hidden-features),
 * not localStorage — so toggling a feature off is identical on every device
 * you're logged into, the same way theme preference already works. Every
 * consumer (AppLayout's desktop sidebar, TripFeaturePanel's mobile drawer,
 * the Settings page) just reads this hook; none of them touch storage
 * directly, so there's exactly one place this behavior lives.
 */
export default function useFeatureVisibility() {
  const { user, setUser } = useAuth();
  const hidden = useMemo(() => {
    const raw = user?.hidden_features;
    if (Array.isArray(raw)) return new Set(raw);
    if (raw && typeof raw === "object" && Array.isArray(raw.hidden)) return new Set(raw.hidden);
    return new Set();
  }, [user?.hidden_features]);

  // Guards against a rapid double-toggle firing two overlapping PUTs and
  // the earlier response clobbering the later one when it resolves last.
  const savingRef = useRef(false);

  const toggle = useCallback(
    async (id) => {
      if (!user) return;
      const next = new Set(hidden);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      const nextArr = [...next];

      // Optimistic update — feels instant, matches how Profile.jsx already
      // updates `user` locally before/without waiting on a round-trip.
      const prevUser = user;
      setUser({ ...user, hidden_features: nextArr });

      if (savingRef.current) return; // let the in-flight save catch up next tick
      savingRef.current = true;
      try {
        await api.put("/profile/hidden-features", { hidden_features: nextArr });
      } catch (err) {
        // Roll back on failure so the UI doesn't lie about what's saved.
        setUser(prevUser);
        toast.error(formatApiError(err?.response?.data?.detail) || "Couldn't save — try again");
      } finally {
        savingRef.current = false;
      }
    },
    [user, hidden, setUser]
  );

  const isHidden = useCallback((id) => hidden.has(id), [hidden]);

  const visibleFeatures = useMemo(
    () => FEATURES.filter((f) => !hidden.has(f.id)),
    [hidden]
  );

  return { hidden, toggle, isHidden, visibleFeatures, allFeatures: FEATURES };
}