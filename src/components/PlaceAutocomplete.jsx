import { useState, useEffect, useRef, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LocateFixed, MapPin, Navigation, X } from "lucide-react";
import { geocode, hasRealBias, reverseGeocodePhoton } from "@/lib/geocode";
import { isGoogleMapsConfigured } from "@/lib/googleMapsConfig";
import {
  googleAutocomplete,
  resolvePlace,
  reverseGeocode,
} from "@/lib/googlePlaces";

const MIN_QUERY_LENGTH = 1;
const SEARCH_DEBOUNCE_MS = 120;

const labelOf = (value) => (value?.label || value?.display_name || value?.name || "").trim();

/**
 * Reusable fast autocomplete input. Browser autofill killed via random name + autoComplete off.
 * Keyboard: ↑↓ to navigate, Enter to select, Esc to close.
 * Uses Google Places Autocomplete when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set,
 * otherwise falls back to Photon (Komoot).
 *
 * Location props — all controlled by the parent (typically via the
 * `useCurrentLocation` hook, src/hooks/useCurrentLocation.js):
 *   - biasLat / biasLng: current coordinates, used both to bias typed
 *     search relevance and to resolve into an address for "Use current
 *     location".
 *   - biasLoading: true while the parent is still resolving GPS. Only
 *     affects the silent autoDetect load — never blocks manual typing on
 *     fields that aren't using autoDetect.
 *   - autoDetect: silently fills the field with the reverse-geocoded
 *     biasLat/biasLng the moment they're available, if no value is set yet.
 *   - onRequestLocation: called if the user clicks "Use current location"
 *     before biasLat/biasLng are ready — the parent should call its
 *     location hook's refresh() in response.
 */
export default function PlaceAutocomplete({
  label,
  value,
  onPick,
  testId,
  placeholder,
  icon: Icon = MapPin,
  biasLat,
  biasLng,
  biasLoading = false,
  autoDetect = false,
  onRequestLocation,
}) {
  const valueLabel = labelOf(value);
  const [q, setQ] = useState(valueLabel);
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const timer = useRef(null);
  const abortRef = useRef(null);
  const reqId = useRef(0);
  const pendingManualRef = useRef(false);
  const lastAppliedCoordsRef = useRef(null);
  // autoDetect fills an empty field once; a field the user cleared stays empty.
  const autoFilledRef = useRef(false);
  const inputName = useRef(`addr-${Math.random().toString(36).slice(2, 10)}`);
  const useGoogle = isGoogleMapsConfigured();
  const searchBias = hasRealBias(biasLat, biasLng) ? { biasLat, biasLng } : {};
  const qRef = useRef(q);
  qRef.current = q;
  const valueLabelRef = useRef(valueLabel);
  valueLabelRef.current = valueLabel;

  const cancelPendingSearch = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    abortRef.current?.abort();
    reqId.current += 1;
  }, []);

  // The value changed from outside (swap, auto-fill, edit load): show it and
  // drop any in-flight search so a stale dropdown can't pop open over it.
  useEffect(() => {
    if (valueLabel === qRef.current) return;
    cancelPendingSearch();
    setQ(valueLabel);
    setResults([]);
    setOpen(false);
    setBusy(false);
    setActiveIdx(-1);
  }, [valueLabel, cancelPendingSearch]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      abortRef.current?.abort();
    };
  }, []);

  // --- Resolve a lat/lng pair into a real address and commit it ---
  const applyCoordsAsAddress = useCallback(
    async (lat, lng) => {

      setBusy(true);
      let address = null;

      if (useGoogle) {
        try {
          const result = await reverseGeocode(lat, lng);
          if (result?.display_name) address = result.display_name;
        } catch (err) {
          console.error("Google reverse geocode failed:", err);
        }
      }
      if (!address) {
        try {
          const result = await reverseGeocodePhoton(lat, lng);
          if (result?.display_name) address = result.display_name;
        } catch (err) {
          console.error("Photon reverse geocode failed:", err);
        }
      }
      if (!address) address = "Current Location";

      lastAppliedCoordsRef.current = `${lat},${lng}`;
      onPick({ label: address, lat, lng });
      setQ(address);
      setResults([]);
      setOpen(false);
      setBusy(false);
    },
    [useGoogle, onPick,biasLat,biasLng],
  );

  // --- "Use current location" — works whether or not autoDetect is set ---
  const handleUseCurrentLocation = useCallback(() => {
    setOpen(false);
    if (biasLat != null && biasLng != null) {
      applyCoordsAsAddress(biasLat, biasLng);
    } else {
      // Not ready yet — ask the parent to resolve it. The effect below
      // completes this automatically once biasLat/biasLng arrive.
      pendingManualRef.current = true;
      setBusy(true);
      onRequestLocation?.();
    }
  }, [biasLat, biasLng, applyCoordsAsAddress, onRequestLocation]);

  // Auto-fill (autoDetect) or complete a pending manual request the moment
  // real coordinates are available. Never fires with undefined lat/lng,
  // and never re-applies the same coordinate pair twice.
  useEffect(() => {
    if (biasLat == null || biasLng == null) return;
    const coordsKey = `${biasLat},${biasLng}`;
    if (lastAppliedCoordsRef.current === coordsKey) return;

    if (valueLabel) autoFilledRef.current = true;
    const shouldAutoApply = autoDetect && !valueLabel && !autoFilledRef.current;
    const shouldCompleteManual = pendingManualRef.current;

    if (shouldAutoApply || shouldCompleteManual) {
      pendingManualRef.current = false;
      autoFilledRef.current = true;
      applyCoordsAsAddress(biasLat, biasLng);
    }
  }, [biasLat, biasLng, autoDetect, valueLabel, applyCoordsAsAddress]);

  // Only true for the silent, no-value-yet autoDetect load.
  const showDetectingState = autoDetect && biasLoading && !valueLabel;

  const onChange = (text) => {
    setQ(text);
    setActiveIdx(-1);
    if (showDetectingState) return;

    cancelPendingSearch();

    if (!text || text.trim().length < MIN_QUERY_LENGTH) {
      setResults([]);
      setOpen(true);
      setBusy(false);
      onPick?.(null);
      return;
    }

    setBusy(true);
    const myReq = ++reqId.current;
    const controller = new AbortController();
    abortRef.current = controller;

    timer.current = setTimeout(async () => {
      let r;
      if (useGoogle) {
        r = await googleAutocomplete(text, MIN_QUERY_LENGTH, searchBias);
        if (!r.length) {
          r = await geocode(text, { ...searchBias, signal: controller.signal }).catch(() => []);
        }
      } else {
        r = await geocode(text, { ...searchBias, signal: controller.signal }).catch(() => []);
      }
      if (myReq !== reqId.current) return; // superseded by a newer keystroke
      setResults(r);
      setOpen(true);
      setBusy(false);
    }, SEARCH_DEBOUNCE_MS);
  };

  const pick = async (r) => {
    cancelPendingSearch();
    let lat = r.lat,
      lng = r.lng,
      label = r.display_name;
    if ((lat == null || lng == null) && r.place_id) {
      const detail = await resolvePlace(r.place_id);
      if (detail) {
        lat = detail.lat;
        lng = detail.lng;
        label = detail.display_name || r.display_name;
      }
    }
    if (lat == null || lng == null) return;
    lastAppliedCoordsRef.current = `${lat},${lng}`;
    onPick({ label, lat, lng });
    setQ(label);
    setOpen(false);
    setResults([]);
    setActiveIdx(-1);
  };

  const showCurrentLocationRow = q.trim().length < MIN_QUERY_LENGTH;
  const listCount = (showCurrentLocationRow ? 1 : 0) + results.length;

  const onKeyDown = (e) => {
    if (!open || listCount === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(listCount - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const idx = activeIdx >= 0 ? activeIdx : 0;
      if (showCurrentLocationRow && idx === 0) {
        handleUseCurrentLocation();
        return;
      }
      const resultIdx = showCurrentLocationRow ? idx - 1 : idx;
      if (results[resultIdx]) pick(results[resultIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIdx(-1);
    }
  };

  return (
    <div className="relative">
      {label && (
        <Label className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-[#002FA7]" /> {label}
        </Label>
      )}

      <div className="relative mt-1">
     <LocationActionButton
  q={q}
  busy={busy}
  showDetectingState={showDetectingState}
  handleUseCurrentLocation={handleUseCurrentLocation}
  onClear={() => {
    setQ("");
    setResults([]);
    setOpen(true); // show current location row
    setActiveIdx(-1);
    onPick?.(null);
  }}
/>
        <Input
          value={q}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() =>
            !showDetectingState &&
            (results.length || showCurrentLocationRow) &&
            setOpen(true)
          }
          onBlur={() =>
            setTimeout(() => {
              setOpen(false);
              setActiveIdx(-1);
              // Typed but never picked: show the place that is actually selected.
              const selected = valueLabelRef.current;
              if (selected && qRef.current.trim() && qRef.current !== selected) {
                cancelPendingSearch();
                setBusy(false);
                setQ(selected);
              }
            }, 200)
          }
          className="h-12 pr-10"
          placeholder={
            showDetectingState ? "Detecting your location…" : placeholder
          }
          disabled={showDetectingState}
          data-testid={`${testId}-input`}
          name={inputName.current}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-activedescendant={
            activeIdx >= 0 ? `${testId}-opt-${activeIdx}` : undefined
          }
        />
      
      </div>
      {open && !showDetectingState && !busy && results.length === 0 && q.trim().length >= 2 && q !== valueLabel && (
        <div
          className="absolute z-30 mt-1 w-full bg-popover border border-border rounded-md shadow-lg px-4 py-3 text-xs text-muted-foreground"
          data-testid={`${testId}-no-results`}
        >
          No places found. Try a nearby area, landmark or city.
        </div>
      )}
      {open && !showDetectingState && listCount > 0 && q && (
        <div
          className="absolute z-30 mt-1 w-full bg-popover border border-border rounded-md shadow-lg max-h-72 overflow-auto scroll-thin"
          role="listbox"
        >
        
          {results.map((r, i) => {
            const idx = showCurrentLocationRow ? i + 1 : i;
            return (
              <button
                type="button"
                key={r.place_id}
                id={`${testId}-opt-${idx}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => pick(r)}
                role="option"
                aria-selected={activeIdx === idx}
                className={`w-full text-left px-4 py-2.5 text-sm border-b last:border-b-0 border-neutral-100 ${activeIdx === idx ? "bg-[#002FA7]/8 text-[#002FA7]" : "hover:bg-neutral-100"}`}
                data-testid={`${testId}-option-${r.place_id}`}
              >
                <div className="font-medium truncate">{r.primary}</div>
                {r.secondary && (
                  <div
                    className={`text-xs truncate ${activeIdx === idx ? "text-[#002FA7]/80" : "text-muted-foreground"}`}
                  >
                    {r.secondary}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}




export  function LocationActionButton({
  q,
  busy,
  showDetectingState,
  handleUseCurrentLocation,
  onClear,
}) {
  // Loading
  if (busy || showDetectingState) {
    return (
    <Loader2 className="absolute right-3 top-3.5 w-5 h-5 animate-spin text-[#002FA7]" />
    );
  }

  // Empty input
  if (!q) {
    return (
      <button
        type="button"
        onClick={handleUseCurrentLocation}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#002FA7]/10 transition"
        title="Use current location"
      >
        <LocateFixed className="w-5 h-5 text-[#002FA7]" />
      </button>
    );
  }

  // Input has value
  return (
    <button
      type="button"
      onClick={onClear}
      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100 transition"
      title="Clear"
    >
      <X className="w-5 h-5 text-gray-500" />
    </button>
  );
}