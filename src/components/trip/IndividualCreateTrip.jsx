import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowDownUp, Calendar as CalendarIcon, Clock,
  Car, Bike, Bus, Truck, Loader2, Route,
  Lock, Globe, Sparkles, UserCheck, Upload, Image as ImageIcon, X,
  Share2, MapPin, ArrowRight, Check, Eye, Users, ChevronLeft, ChevronRight, Users2,
  CheckCircle2,
} from "lucide-react";
import TripShareDialog from "@/components/TripShareDialog";
import PlaceAutocomplete from "@/components/PlaceAutocomplete";
import { routePreview, getCurrentLocation } from "@/lib/geocode";
import { useAuth } from "@/contexts/AuthContext";

import { validateTripName, MAX_NAME_LEN, MAX_DESC_LEN } from "@/lib/validation";

const VEHICLES = [
  { v: "Car", icon: Car },
  { v: "Bike", icon: Bike },
  { v: "Van", icon: Truck },
  { v: "Bus", icon: Bus },
];

const STEPS = [
  { id: 1, label: "Details", icon: MapPin },
  { id: 2, label: "Photos & Rules", icon: ImageIcon },
  { id: 3, label: "Preview & Publish", icon: Eye },
];

function formatDateLabel(d) {
  if (!d) return "Pick a date";
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const target = new Date(d); target.setHours(0, 0, 0, 0);
  const diff = Math.round((target - now) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

const VehicleIcon = ({ type, className }) => {
  const match = VEHICLES.find((item) => item.v === type);
  const I = match?.icon || Car;
  return <I className={className} />;
};

// Downscale + re-encode a photo to a bounded WebP data URL. 4 phone photos at
// ~5MB raw decode to ~26MB+ of base64 JSON, which exceeds the backend 25MB
// bodyLimit and makes publish fail with 413. The backend re-encodes to WebP
// ≤1600px anyway, so compressing here is lossless vs. the stored result.
const MAX_IMAGE_EDGE = 1600;
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unsupported"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      let out = canvas.toDataURL("image/webp", 0.82);
      if (out.length > 1.5 * 1024 * 1024 || !out.startsWith("data:image/webp")) {
        out = canvas.toDataURL("image/jpeg", 0.82);
      }
      resolve(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

export default function IndividualCreateTrip({ trip_id, isEdit }) {
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    description: "",
    vehicle_type: "Car",
    visibility: "private",
    join_mode: "auto",
    max_members: "",
  });
  const [nameTouched, setNameTouched] = useState(false);
  const nameValidation = useMemo(() => {
    return validateTripName(form.name);
  }, [form.name]);

  const isOverLimit = form.name.length > MAX_NAME_LEN;
  const showNameError = (nameTouched && !nameValidation.isValid) || isOverLimit;

  const [start, setStart] = useState(null);
  const [dest, setDest] = useState(null);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [createdTrip, setCreatedTrip] = useState(null);
  const [openShareDialog, setOpenShareDialog] = useState(false);
  const [loadingTrip, setLoadingTrip] = useState(false);

  const [date, setDate] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });

  const [images, setImages] = useState([]);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);
  const [publishedTrip, setPublishedTrip] = useState(null);
  const isSubmittingRef = useRef(false);

  // Keep active index always strictly in range
  const activePreviewIdx = images.length > 0
    ? ((previewSlideIdx % images.length) + images.length) % images.length
    : 0;

  const prevPreviewSlide = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (images.length <= 1) return;
    setPreviewSlideIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextPreviewSlide = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (images.length <= 1) return;
    setPreviewSlideIdx((prev) => (prev + 1) % images.length);
  };

  // Re-order an image to index 0 (set as main cover)
  const setAsCover = (index) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const target = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [target, ...rest];
    });
    setPreviewSlideIdx(0);
    toast.success("Cover photo updated!");
  };

  // Touch swipe support for mobile & trackpads
  const [touchStartX, setTouchStartX] = useState(null);
  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      setTouchStartX(e.touches[0].clientX);
    }
  };
  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    if (e.changedTouches && e.changedTouches.length > 0) {
      const diffX = e.changedTouches[0].clientX - touchStartX;
      if (diffX > 40) {
        prevPreviewSlide();
      } else if (diffX < -40) {
        nextPreviewSlide();
      }
    }
    setTouchStartX(null);
  };

  const handleCreateAnotherTrip = () => {
    setPublishedTrip(null);
    setCreatedTrip(null);
    setImages([]);
    setPreviewSlideIdx(0);
    setForm({
      name: "",
      description: "",
      vehicle_type: "Car",
      visibility: "private",
      join_mode: "auto",
      max_members: "",
    });
    setNameTouched(false);
    setStep(1);
  };

  const startLabel = (start?.label || start?.display_name || start?.name || "").trim();
  const destLabel = (dest?.label || dest?.display_name || dest?.name || "").trim();

  const step1Complete = useMemo(() => {
    return (
      nameValidation.isValid &&
      !!start &&
      !!dest &&
      !!startLabel &&
      !!destLabel &&
      date &&
      !!time
    );
  }, [nameValidation, start, dest, startLabel, destLabel, date, time]);

  const getImageUrl = (item) => {
    if (!item) return "";
    if (typeof item === "string") return item;
    return item.base64 || item.previewUrl || "";
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = 4 - images.length;
    if (files.length > remainingSlots) {
      toast.error(`You can only upload up to 4 images total (${remainingSlots} slot${remainingSlots > 1 ? "s" : ""} left)`);
    }

    const filesToProcess = files.slice(0, remainingSlots);

    filesToProcess.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`File ${file.name} exceeds 5MB limit.`);
        return;
      }
      compressImageFile(file)
        .then((dataUrl) => {
          setImages((prev) => {
            if (prev.length >= 4) return prev;
            return [...prev, { file, base64: dataUrl, previewUrl: dataUrl }];
          });
        })
        .catch(() => toast.error(`Could not process ${file.name}. Please try a different photo.`));
    });

    // Reset input so re-selecting the same file fires onChange
    e.target.value = "";
  };

  const removeImage = (indexToRemove) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const hasCoords = (p) => p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && (Number(p.lat) !== 0 || Number(p.lng) !== 0);
  const routeKey = hasCoords(start) && hasCoords(dest) ? `${start.lat},${start.lng}|${dest.lat},${dest.lng}` : null;

  // Keyed on coordinates so a label-only change doesn't refetch; the old preview
  // stays visible until the new one arrives.
  useEffect(() => {
    if (!routeKey) { setPreview(null); return; }
    const [from, to] = routeKey.split("|").map((pair) => pair.split(",").map(Number));
    let cancelled = false;
    (async () => {
      const info = await routePreview(from, to);
      if (!cancelled) setPreview(info);
    })();
    return () => { cancelled = true; };
  }, [routeKey]);

  const { location: smartLoc } = useSmartLocation();

  useEffect(() => {
    (async () => {
      try {
        const location = await getCurrentLocation();
        setCurrentLocation(location);
      } catch (e) { console.log(e); }
    })();
  }, []);

  // Prefill the start once; if the user clears it they're about to type their own.
  const startPrefilled = useRef(false);
  useEffect(() => {
    if (start) startPrefilled.current = true;
    if (!isEdit && !start && smartLoc?.city && !startPrefilled.current) {
      startPrefilled.current = true;
      const locationName = `${smartLoc.city}${smartLoc.state ? `, ${smartLoc.state}` : ""}`;
      setStart({
        label: locationName,
        display_name: locationName,
        lat: smartLoc.latitude,
        lng: smartLoc.longitude,
      });
    }
  }, [isEdit, smartLoc, start]);

  const [swapTurns, setSwapTurns] = useState(0);
  const swap = () => {
    if (typeof document !== "undefined") document.activeElement?.blur?.();
    setStart(dest);
    setDest(start);
    setSwapTurns((n) => n + 1);
  };

  const durationLabel = useMemo(() => {
    if (!preview) return null;
    const h = Math.floor(preview.duration_min / 60);
    const m = preview.duration_min % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
  }, [preview]);

  const onSubmit = async (e) => {
    e.preventDefault();

    // Guard: If trip was already published, navigate directly to trip workspace!
    if (publishedTrip?.trip_id) {
      router.push(`/user/trips/${publishedTrip.trip_id}`);
      return;
    }

    // Guard against simultaneous or double clicks
    if (isSubmittingRef.current || busy) return;

    setNameTouched(true);
    const nameValidation = validateTripName(form.name);
    if (!nameValidation.isValid) {
      toast.error(nameValidation.error);
      setStep(1);
      return;
    }
    if (!start || !dest || !startLabel || !destLabel) { toast.error("Pick start & destination locations"); setStep(1); return; }
    if (!date || !time) { toast.error("Pick date & time"); setStep(1); return; }

    isSubmittingRef.current = true;
    setBusy(true);
    try {
      const travel_date = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const allImagesPayload = images.map((img) => (typeof img === "string" ? img : img.base64));

      const payload = {
        ...form,
        name: nameValidation.cleaned,
        description: form.description ? form.description.trim() : "",
        max_members: form.max_members ? parseInt(form.max_members, 10) : null,
        start_location: startLabel,
        start_lat: Number(start?.lat) || 0,
        start_lng: Number(start?.lng) || 0,
        destination: destLabel,
        dest_lat: Number(dest?.lat) || 0,
        dest_lng: Number(dest?.lng) || 0,
        travel_time: time,
        travel_date: travel_date,
        cover_url: allImagesPayload[0] || null,
        images: allImagesPayload,
        creator_type: "INDIVIDUAL",
      };

      let data;
      if (isEdit) {
        const res = await api.put(`/trips/${trip_id}`, {
          ...payload,
          updated_at: new Date()
        });
        data = res.data;
        toast.success("Trip updated!");
      } else {
        const res = await api.post("/trips", payload);
        data = res.data;
        toast.success("Trip published!");
      }
      setPublishedTrip(data);
      setCreatedTrip(data);

    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setBusy(false);
      isSubmittingRef.current = false;
    }
  };

  useEffect(() => {
    if (!trip_id) return;
    const loadTrip = async () => {
      try {
        setLoadingTrip(true);
        const { data } = await api.get(`/trips/${trip_id}`);

        setForm({
          name: data.name || "",
          description: data.description || "",
          vehicle_type: data.vehicle_type || "Car",
          visibility: data.visibility || "private",
          join_mode: data.join_mode || "auto",
          max_members: data.max_members != null ? String(data.max_members) : "",
        });

        setStart({
          label: data.start_location,
          lat: data.start_lat,
          lng: data.start_lng,
        });

        setDest({
          label: data.destination,
          lat: data.dest_lat,
          lng: data.dest_lng,
        });

        setDate(new Date(data.travel_date));
        setTime(data.travel_time);

        const cover = data.cover_url || data.image_url || data.picture;
        const loadedImages = Array.isArray(data.images) && data.images.length > 0 ? data.images : (cover ? [cover] : []);
        setImages(loadedImages.slice(0, 4));

      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || err.message);
      } finally {
        setLoadingTrip(false);
      }
    };
    loadTrip();
  }, [trip_id]);

  if (loadingTrip) {
    return (
      <Card className="p-10 border-neutral-200/80 shadow-md rounded-2xl flex flex-col items-center justify-center text-center space-y-4 bg-card">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading trip details...</p>
      </Card>
    );
  }

  const goNext = () => {
    if (step === 1 && !step1Complete) {
      setNameTouched(true);
      toast.error("Complete trip name, route, date & time to continue.");
      return;
    }
    setStep((s) => Math.min(s + 1, 3));
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 1));

  const summaryRows = [
    { label: "Route", value: startLabel && destLabel ? `${startLabel.split(",")[0]}  ${destLabel.split(",")[0]}` : "", jump: 1, icon: Route },
    { label: "Departure", value: date ? `${formatDateLabel(date)}${time ? ` · ${time}` : ""}` : "", jump: 1, icon: CalendarIcon },
    { label: "Vehicle", value: form.vehicle_type, jump: 2, icon: () => <VehicleIcon type={form.vehicle_type} className="w-4 h-4" /> },
    { label: "Visibility", value: form.visibility === "public" ? "Public — listed on Explore" : "Private — invite only", jump: 2, icon: form.visibility === "public" ? Globe : Lock },
    { label: "Joining", value: form.join_mode === "auto" ? "Instant join" : "Leader approval required", jump: 2, icon: form.join_mode === "auto" ? Sparkles : UserCheck },
    { label: "Members", value: form.max_members ? `${form.max_members} max` : "No limit", jump: 2, icon: Users },
    { label: "Photos", value: `${images.length} photo${images.length === 1 ? "" : "s"}`, jump: 2, icon: ImageIcon },
  ].filter((r) => r.value);

  const stepTransition = {
    initial: { opacity: 0, x: 28 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -28 },
    transition: { duration: 0.22, ease: "easeOut" },
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[36px]">
          {isEdit ? "Edit your trip" : "Plan a trip"}
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Plan a group trip with friends, or open it up so other travellers can join for free.
        </p>
      </div>

      {!isEdit && (
        <ol className="flex items-center gap-1 sm:gap-2">
          {STEPS.map(({ id, label, icon: I }, idx) => {
            const state = step === id ? "current" : step > id ? "done" : "todo";
            return (
              <li key={id} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => state === "done" && setStep(id)}
                  disabled={state === "todo"}
                  className={`flex items-center gap-2 min-w-0 ${state === "todo" ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
                >
                  <span
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${state === "done"
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : state === "current"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-muted text-muted-foreground"
                      }`}
                  >
                    {state === "done" ? <Check className="w-4 h-4" /> : <I className="w-4 h-4" />}
                  </span>
                  <span className={`hidden sm:block text-xs font-bold truncate ${state === "current" ? "text-foreground" : "text-muted-foreground"}`}>
                    {label}
                  </span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 sm:mx-2 rounded-full ${step > id ? "bg-emerald-500/60" : "bg-border"}`} />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <Card className="overflow-hidden border-border bg-card shadow-sm rounded-2xl">
        <form onSubmit={onSubmit} className="p-5 sm:p-6 md:p-8 space-y-6">
          <AnimatePresence mode="wait" initial={false}>
            {step === 1 && (
              <motion.div key="step1" {...stepTransition} className="space-y-6">
                {/* Trip name */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="trip-name" className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      Trip Name <span className="text-destructive">*</span>
                    </Label>
                    <span className={`text-[10px] tabular-nums transition-colors ${isOverLimit ? "text-destructive font-bold" : "text-muted-foreground"
                      }`}>
                      {form.name.length}/{MAX_NAME_LEN}
                    </span>
                  </div>
                  <Input
                    id="trip-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    onBlur={() => setNameTouched(true)}
                    maxLength={MAX_NAME_LEN + 20}
                    className={`h-12 mt-1.5 font-medium transition-colors ${showNameError
                      ? "border-destructive focus-visible:ring-destructive/30"
                      : ""
                      }`}
                    placeholder="e.g. Bangalore to Goa Weekend Drive"
                    data-testid="trip-name-input"
                  />
                  {showNameError && (
                    <p className="text-xs text-destructive font-medium mt-1.5 animate-in fade-in slide-in-from-top-1">
                      {nameValidation.error}
                    </p>
                  )}
                </div>

                {/* Locations */}
                <div className="space-y-2 relative">
                  <PlaceAutocomplete
                    label="Start Location"
                    value={start}
                    onPick={setStart}
                    testId="trip-start"
                    placeholder="Search area, landmark or city"
                    biasLat={currentLocation?.lat}
                    biasLng={currentLocation?.lng}
                    autoDetect
                  />
                  <div className="flex justify-center relative z-10 -my-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={swap}
                      disabled={!start && !dest}
                      title="Swap start & destination"
                      aria-label="Swap start and destination"
                      data-testid="trip-swap"
                      className="rounded-full h-9 w-9 shadow-sm bg-background hover:bg-muted border-border active:scale-95 transition-transform"
                    >
                      <ArrowDownUp
                        className="w-3.5 h-3.5 transition-transform duration-300 ease-out"
                        style={{ transform: `rotate(${swapTurns * 180}deg)` }}
                      />
                    </Button>
                  </div>
                  <PlaceAutocomplete
                    label="Destination"
                    value={dest}
                    onPick={setDest}
                    testId="trip-dest"
                    placeholder="e.g. Baga Beach, Goa"
                    biasLat={hasCoords(start) ? Number(start.lat) : currentLocation?.lat}
                    biasLng={hasCoords(start) ? Number(start.lng) : currentLocation?.lng}
                  />
                </div>

                {/* Route Preview */}
                {preview && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                      <Route className="w-4 h-4 text-primary" />
                      <div className="text-xs font-bold uppercase tracking-wider text-primary">Route preview</div>
                    </div>
                    <div className="mt-3 flex items-baseline gap-6 sm:gap-8">
                      <div>
                        <span className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground tabular-nums">
                          {preview.distance_km}
                        </span>
                        <span className="text-xs text-muted-foreground ml-1 font-semibold">km</span>
                      </div>
                      <div>
                        <span className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground tabular-nums">
                          {durationLabel}
                        </span>
                        <span className="text-xs text-muted-foreground ml-1 font-semibold">drive</span>
                      </div>
                      <div className="ml-auto hidden sm:flex items-center gap-1 text-xs text-muted-foreground font-medium">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        {preview.distance_km} km round trip
                      </div>
                    </div>
                  </div>
                )}

                {/* Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Departure Date</Label>
                    <Popover open={dateOpen} onOpenChange={setDateOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-12 mt-1.5 w-full justify-start font-normal"
                          data-testid="trip-date-btn"
                        >
                          <CalendarIcon className="w-4 h-4 mr-2 shrink-0 text-primary" />
                          <span className={date ? "font-medium text-foreground" : "text-muted-foreground"}>
                            {formatDateLabel(date)}
                          </span>
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={(d) => { setDate(d); setDateOpen(false); }}
                          initialFocus
                          disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Departure Time</Label>
                    <div className="relative mt-1.5">
                      <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                      <Input
                        type="time"
                        required
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="h-12 w-full min-w-0 pl-9 pr-2 font-medium"
                        data-testid="trip-time-input"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => router.back()}
                    className="rounded-xl text-xs font-bold gap-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronLeft className="w-4 h-4" /> Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={goNext}
                    disabled={!step1Complete}
                    className="h-11 rounded-xl font-bold text-sm gap-2 px-6"
                  >
                    Next: Photos & Rules <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
                {!step1Complete && (
                  <p className="text-[11px] text-muted-foreground -mt-2 text-right">
                    Fill in the required fields to continue.
                  </p>
                )}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step2" {...stepTransition} className="space-y-6">
                {/* Vehicle */}
                <div>
                  <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Vehicle Mode</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {VEHICLES.map(({ v, icon: I }) => {
                      const active = form.vehicle_type === v;
                      return (
                        <button
                          type="button"
                          key={v}
                          onClick={() => setForm({ ...form, vehicle_type: v })}
                          className={`h-16 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-all ${active
                            ? "border-primary bg-primary/5 text-primary shadow-xs"
                            : "border-border text-muted-foreground hover:border-foreground/40"
                            }`}
                        >
                          <I className="w-5 h-5" /> {v}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Privacy & Join Mode */}
                <div className="space-y-4 pt-2 border-t border-border/60">
                  <div>
                    <Label className="font-bold text-sm text-foreground">Trip Privacy & Visibility</Label>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, visibility: "private" })}
                        className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${form.visibility === "private"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border hover:bg-muted"
                          }`}
                      >
                        <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-sm">Private Trip</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Joined via invite link or code only</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setForm({ ...form, visibility: "public" })}
                        className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${form.visibility === "public"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border hover:bg-muted"
                          }`}
                      >
                        <Globe className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-sm">Public Trip</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Listed on Explore Trips immediately</div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label className="font-bold text-sm text-foreground">Join Approval Mode</Label>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, join_mode: "auto" })}
                        className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${form.join_mode === "auto"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border hover:bg-muted"
                          }`}
                      >
                        <Sparkles className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-sm">Instant Join</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Members join automatically</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setForm({ ...form, join_mode: "approval" })}
                        className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${form.join_mode === "approval"
                          ? "border-primary bg-primary/5 text-foreground ring-2 ring-primary/20"
                          : "border-border hover:bg-muted"
                          }`}
                      >
                        <UserCheck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <div className="font-bold text-sm">Approval Required</div>
                          <div className="text-xs text-muted-foreground mt-0.5">Trip Leader approves each request</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Max members */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="trip-max-members" className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      Max Members <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                  </div>
                  <div className="relative mt-1.5">
                    <Users className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input
                      id="trip-max-members"
                      type="number"
                      min={2}
                      max={99}
                      value={form.max_members}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = parseInt(val, 10);
                        if (val !== "" && (Number.isNaN(num) || num < 1)) {
                          setForm({ ...form, max_members: "" });
                          return;
                        }
                        if (num > 99) return;
                        setForm({ ...form, max_members: val });
                      }}
                      className="h-12 w-full pl-9 font-medium"
                      placeholder="e.g. 12 — leave empty for no limit"
                      data-testid="trip-max-members-input"
                    />
                  </div>
                </div>

                {/* Cover Photos */}
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="font-bold text-sm flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-primary" /> Trip Photos <span className="text-muted-foreground font-normal">(Max 4)</span>
                      </Label>
                      <div className="text-xs text-muted-foreground mt-0.5">First image will be your main cover photo.</div>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground tabular-nums">{images.length}/4</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((item, idx) => {
                      const imgUrl = getImageUrl(item);
                      const isMainCover = idx === 0;
                      return (
                        <div key={idx} className="relative group rounded-xl overflow-hidden aspect-video sm:aspect-square bg-muted border border-border shadow-xs">
                          <img src={imgUrl} alt={`Trip cover ${idx + 1}`} className="w-full h-full object-cover" />
                          {isMainCover ? (
                            <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md shadow-xs z-10">
                              COVER
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAsCover(idx)}
                              className="absolute top-2 left-2 bg-black/70 hover:bg-primary text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-md shadow-xs z-10 transition-colors cursor-pointer"
                              title="Set as main cover photo"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-destructive text-white transition-colors z-10 cursor-pointer"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}

                    {images.length < 4 && (
                      <label className="border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 rounded-xl aspect-video sm:aspect-square flex flex-col items-center justify-center p-3 cursor-pointer transition-all text-center group">
                        <input
                          type="file"
                          accept="image/*"
                          multiple={4 - images.length > 1}
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                          <Upload className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-foreground">Upload Image</span>
                        <span className="text-[10px] text-muted-foreground mt-0.5">PNG, JPG up to 5MB</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="trip-desc" className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                      Description <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {form.description.length}/{MAX_DESC_LEN}
                    </span>
                  </div>
                  <Textarea
                    id="trip-desc"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    maxLength={MAX_DESC_LEN}
                    rows={3}
                    className="mt-1.5"
                    placeholder="What's the plan? Meetup location, pit stops, or details for the crew..."
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goBack}
                    className="h-11 rounded-xl font-bold text-sm gap-1.5 px-5"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back
                  </Button>
                  <Button
                    type="button"
                    onClick={goNext}
                    className="h-11 rounded-xl font-bold text-sm gap-2 px-6"
                  >
                    Review Preview <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step3" {...stepTransition} className="space-y-6">
                {publishedTrip && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-800 dark:text-emerald-300 shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-bold text-sm">Trip Published Successfully!</div>
                        <div className="text-xs text-muted-foreground mt-0.5">Your trip &quot;{publishedTrip.name}&quot; is active and ready to share.</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setCreatedTrip(publishedTrip)}
                        variant="outline"
                        className="font-bold text-xs"
                      >
                        <Share2 className="w-3.5 h-3.5 mr-1" /> Share
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => router.push(`/user/trips/${publishedTrip.trip_id}`)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                      >
                        Open Workspace <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Label className="font-bold text-sm text-foreground flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-primary" /> Live Preview
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      This is how your trip card will look {form.visibility === "public" ? "on the Explore page" : "when you share it"}.
                    </p>
                  </div>
                  <Badge
                    className={`${form.visibility === "public"
                      ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                      } text-[10px] font-bold`}
                  >
                    {form.visibility === "public" ? "GOES LIVE ON PUBLISH" : "PRIVATE"}
                  </Badge>
                </div>

                {/* Two-column: summary LEFT (horizontal chips), card RIGHT */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* LEFT: Trip summary — horizontal chips */}
                  <div className="order-2 lg:order-1 rounded-2xl border border-border bg-muted/30 p-4 space-y-3">
                    <Label className="font-bold text-sm text-foreground">Trip Summary</Label>
                    <div className="flex flex-col gap-2">
                      {summaryRows.map(({ label, value, jump, icon: I }) => (
                        <div key={label} className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-xs w-full">
                          <I className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
                            <div className="text-xs font-semibold text-foreground truncate">{value}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(jump)}
                            className="text-[11px] font-bold text-primary hover:underline shrink-0 self-center"
                          >
                            Edit
                          </button>
                        </div>
                      ))}
                      <div className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-xs w-full">
                        <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Creator</div>
                          <div className="text-xs font-semibold text-foreground truncate">
                            {user?.name?.split(" ")[0] ? `${user.name.split(" ")[0]} · TRIBE` : "You"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: Live card — pixel-matched to MarketplaceTripCard */}
                  <div className="order-1 lg:order-2">
                    <div className="w-full max-w-sm mx-auto">
                      <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs flex flex-col h-full">
                        {/* 1. Image Banner (same as listing: h-52) */}
                        <div
                          className="relative h-52 overflow-hidden bg-muted shrink-0 group/img select-none cursor-pointer"
                          onTouchStart={handleTouchStart}
                          onTouchEnd={handleTouchEnd}
                          onClick={(e) => {
                            if (images.length <= 1) return;
                            if (e.target.closest("button")) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickX = e.clientX - rect.left;
                            if (clickX < rect.width * 0.4) {
                              prevPreviewSlide();
                            } else {
                              nextPreviewSlide();
                            }
                          }}
                        >
                          {images.length > 0 && getImageUrl(images[activePreviewIdx]) ? (
                            <img
                              src={getImageUrl(images[activePreviewIdx])}
                              alt={`${form.name} photo ${activePreviewIdx + 1}`}
                              className="w-full h-full object-cover transition-opacity duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-primary/15 via-primary/5 to-muted flex flex-col items-center justify-center text-muted-foreground gap-2">
                              <ImageIcon className="w-9 h-9 opacity-40" />
                              <span className="text-[11px] font-semibold opacity-70">Add photos to set a cover</span>
                            </div>
                          )}

                          {/* Slider Controls (Chevron Left / Right) — Always clearly visible when > 1 image */}
                          {images.length > 1 && (
                            <>
                              <button
                                type="button"
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-md hover:scale-110 active:scale-95 border border-white/20"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  prevPreviewSlide();
                                }}
                                title="Previous photo"
                                aria-label="Previous photo"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-md hover:scale-110 active:scale-95 border border-white/20"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  nextPreviewSlide();
                                }}
                                title="Next photo"
                                aria-label="Next photo"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          {/* Top-left: Category badge (same as community listing) */}
                          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-20 max-w-[calc(100%-60px)] pointer-events-none">
                            <div className="badge-community shadow-xs">
                              <Users2 className="w-3 h-3 shrink-0" />
                              <span>Community</span>
                            </div>
                          </div>

                          {/* Top-right: photo count - interactive button to cycle slide */}
                          <div className="absolute top-3 right-3 z-20">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (images.length > 1) nextPreviewSlide();
                              }}
                              className="h-7 px-2.5 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/20 flex items-center justify-center gap-1 text-white text-[10px] font-bold shadow-md cursor-pointer transition-all hover:scale-105"
                              title={images.length > 1 ? "Click to view next photo" : "Photos count"}
                            >
                              <ImageIcon className="w-3 h-3" />
                              <span>{images.length > 0 ? `${activePreviewIdx + 1}/${images.length}` : 0}</span>
                            </button>
                          </div>

                          {/* Bottom-left: route pill (mirrors location pill) */}
                          {startLabel && destLabel ? (
                            <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm border border-white/15 max-w-[55%] z-20 pointer-events-none">
                              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">{startLabel.split(",")[0]}</span>
                              <ArrowRight className="w-3 h-3 shrink-0" />
                              <span className="truncate">{destLabel.split(",")[0]}</span>
                            </div>
                          ) : (
                            <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm border border-white/15 max-w-[55%] z-20 pointer-events-none">
                              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">Select a route</span>
                            </div>
                          )}

                          {/* Bottom-right: interactive dots with large touch/click targets */}
                          {images.length > 1 && (
                            <div className="absolute bottom-3 right-3 flex items-center gap-0.5 z-20 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-white/10 shadow-md">
                              {images.map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPreviewSlideIdx(idx);
                                  }}
                                  className="p-1 cursor-pointer flex items-center justify-center focus:outline-none"
                                  title={`View photo ${idx + 1}`}
                                  aria-label={`View photo ${idx + 1}`}
                                >
                                  <span
                                    className={`h-2 rounded-full transition-all duration-300 block ${idx === activePreviewIdx
                                      ? "w-4.5 bg-white shadow-xs"
                                      : "w-2 bg-white/50 hover:bg-white/80"
                                      }`}
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 2. Card Content Body (same as listing: p-5) */}
                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-2.5">
                            {/* Duration & Availability Row */}
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-2 font-medium min-w-0">
                                <span className="flex items-center gap-1 shrink-0">
                                  <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                                  {durationLabel || "Flexible"}
                                </span>
                                {date && (
                                  <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200/60 dark:border-slate-700/60 shrink-0">
                                    <CalendarIcon className="w-3 h-3 text-primary shrink-0" />
                                    <span>{formatDateLabel(date)}</span>
                                  </span>
                                )}
                              </div>

                              <span className="flex items-center gap-1 text-community font-semibold shrink-0">
                                <Users2 className="w-3.5 h-3.5 shrink-0" />
                                {form.max_members ? `${form.max_members} spots` : "Open to all"}
                              </span>
                            </div>

                            {/* Trip Title */}
                            <h3 className="heading-h4 text-foreground line-clamp-1">
                              {form.name || "Your trip name appears here"}
                            </h3>

                            {/* Organizer Row */}
                            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-0.5">
                              <div className="relative w-6 h-6 rounded-full overflow-hidden bg-[#002FA7]/15 text-[#002FA7] border border-[#002FA7]/25 flex items-center justify-center shrink-0 shadow-2xs text-[10px] font-bold uppercase select-none">
                                <span>{(user?.name || "Y")[0]}</span>
                              </div>
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {user?.name || "You"} · LEADER
                              </span>
                              {form.visibility === "public" ? (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded leading-none shrink-0">
                                  GOES LIVE
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded leading-none shrink-0">
                                  PRIVATE
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 3. Bottom Pricing & CTA */}
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <span className="text-base sm:text-lg font-black tracking-tight leading-normal text-foreground flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-community">Free to Join</span>
                              </span>
                              <span className="text-[11px] text-muted-foreground font-medium block leading-tight mt-0.5">
                                {form.visibility === "public" ? "Listed on Explore" : "Invite only"}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="btn btn-sm px-3.5 sm:px-4 rounded-xl font-bold shrink-0 shadow-xs btn-community">
                                View Trip
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goBack}
                    className="h-12 rounded-xl font-bold text-sm gap-1.5 px-5"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back
                  </Button>

                  {publishedTrip ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCreateAnotherTrip}
                        className="h-12 px-4 rounded-xl font-bold text-sm"
                      >
                        Create Another
                      </Button>
                      <Button
                        type="button"
                        onClick={() => router.push(`/user/trips/${publishedTrip.trip_id}`)}
                        className="h-12 px-6 sm:px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm gap-2"
                      >
                        <Check className="w-4 h-4" /> View Trip Workspace <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="submit"
                      disabled={busy}
                      className="h-12 px-6 sm:px-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-sm"
                      data-testid="trip-publish-btn"
                    >
                      {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                      {busy ? (isEdit ? "Updating Trip..." : "Publishing Trip...") : (isEdit ? "Update Trip" : form.visibility === "public" ? "Publish Trip" : "Create Trip")}
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </Card>

      {/* Success Dialog Modal */}
      <Dialog
        open={!!createdTrip}
        onOpenChange={(open) => {
          if (!open) {
            const targetId = createdTrip?.trip_id || publishedTrip?.trip_id;
            setCreatedTrip(null);
            if (targetId) {
              router.push(`/user/trips/${targetId}`);
            }
          }
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-lg rounded-3xl p-6 sm:p-7 space-y-4 bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader className="space-y-2 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto sm:mx-0 font-bold text-xl">
              🎉
            </div>
            <DialogTitle className="font-display text-2xl font-black tracking-tight text-foreground">
              {isEdit ? "Trip Updated!" : "Trip Published!"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {isEdit
                ? `Your trip "${createdTrip?.name}" has been updated.`
                : `Your trip "${createdTrip?.name}" is ${createdTrip?.visibility === "public" ? "live on Explore" : "ready to share"}!`}
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-foreground text-sm truncate">{createdTrip?.name}</span>
              <Badge className="bg-amber-500/15 text-amber-600 border border-amber-500/30 text-[10px] font-bold">
                👑 LEADER
              </Badge>
            </div>
            {(createdTrip?.start_location || createdTrip?.destination) && (
              <div className="text-muted-foreground flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{createdTrip?.start_location?.split(",")[0]}</span>
                <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                <span className="font-semibold text-foreground">{createdTrip?.destination?.split(",")[0]}</span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2">
            <Button
              type="button"
              onClick={() => setOpenShareDialog(true)}
              className="w-full h-11 rounded-xl font-bold bg-primary text-primary-foreground flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" /> Share Trip Link
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => { setCreatedTrip(null); router.push("/user/trips"); }}
                className="w-full rounded-xl font-bold text-xs"
              >
                All Trips
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const id = createdTrip?.trip_id || publishedTrip?.trip_id;
                  setCreatedTrip(null);
                  if (id) router.push(`/user/trips/${id}`);
                }}
                className="w-full rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
              >
                Open Workspace <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {createdTrip && (
        <TripShareDialog
          open={openShareDialog}
          onOpenChange={setOpenShareDialog}
          trip={createdTrip}
        />
      )}
    </div>
  );
}