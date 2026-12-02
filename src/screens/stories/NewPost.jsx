import { useEffect, useRef, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft, Globe, Lock, ImagePlus, X, Loader2, Play, MapPin, Pencil,
  Heart, MessageCircle, Share2,
} from "lucide-react";
import { prependPost, updatePost } from "@/store/slices/storiesSlice";
import StoryMediaCarousel from "@/components/stories/StoryMediaCarousel";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import PlaceAutocomplete from "@/components/PlaceAutocomplete";

const MAX_MEDIA = 10;
const MAX_IMAGE_MB = 12;
const MAX_VIDEO_MB = 100;

// Same responsive card sizing as the feed so preview === published card.
const CARD_SIZE =
  "w-[calc(100vw-32px)] max-w-[380px] md:w-[380px] lg:w-[420px]";
const CARD_HEIGHT = "h-[min(calc(100dvh-220px),640px)]";

/**
 * Trip Stories — two-step new post composer.
 *   Step 1 "edit"     attach + upload media, fill caption/trip/location.
 *   Step 2 "preview"  review the post exactly as it will publish, then publish.
 * Upload API and create API stay separate; no base64 is ever sent.
 */
export default function NewPost() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { postId } = useParams();
  const isEdit = Boolean(postId);
  const [step, setStep] = useState("edit"); // "edit" | "preview"

  const [draft, setDraft] = useState({
    trip_id: null,
    trip_name: "",
    caption: "",
    location: "",
    privacy: "public",
  });

  const [tripId, setTripId] = useState("");
  const [manualTripName, setManualTripName] = useState("");
  const [tripMode, setTripMode] = useState("select"); // "select" | "custom"
  const [media, setMedia] = useState([]); // { tempId, media_id, type, url, thumbnail, uploading }
  const [trips, setTrips] = useState([]);
  const [tripsLoading, setTripsLoading] = useState(false);
  const [loadingPost, setLoadingPost] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setTripsLoading(true);
    api.get("/stories/my-trips")
      .then(({ data }) => {
        if (!cancelled) {
          setTrips(data);
          if (!isEdit) {
            if (Array.isArray(data) && data.length > 0) {
              setTripId(data[0].trip_id);
              setTripMode("select");
            } else {
              setTripMode("custom");
            }
          }
        }
      })
      .catch(() => { })
      .finally(() => { if (!cancelled) setTripsLoading(false); });
    return () => { cancelled = true; };
  }, [isEdit]);

  // Load existing story for editing
  useEffect(() => {
    if (!postId) return;
    let cancelled = false;
    setLoadingPost(true);
    api.get(`/stories/posts/${postId}`)
      .then(({ data }) => {
        if (cancelled) return;
        setDraft({
          trip_id: data.trip_id || null,
          trip_name: data.trip_name || "",
          caption: data.caption || "",
          location: data.location || "",
          privacy: data.privacy || "public",
        });
        if (data.trip_id) {
          setTripId(data.trip_id);
          setTripMode("select");
        } else if (data.trip_name) {
          setManualTripName(data.trip_name);
          setTripMode("custom");
        }

        if (Array.isArray(data.media) && data.media.length > 0) {
          setMedia(
            data.media.map((m, idx) => ({
              tempId: `existing_${m.media_id || idx}`,
              media_id: m.media_id,
              type: m.type || "IMAGE",
              url: m.url,
              thumbnail: m.thumbnail || null,
              uploading: false,
            }))
          );
        } else if (Array.isArray(data.photos) && data.photos.length > 0) {
          setMedia(
            data.photos.map((src, idx) => ({
              tempId: `legacy_${idx}`,
              media_id: null,
              type: "IMAGE",
              url: src,
              thumbnail: null,
              uploading: false,
            }))
          );
        }
      })
      .catch((err) => {
        toast.error(formatApiError(err.response?.data?.detail) || err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingPost(false);
      });
    return () => { cancelled = true; };
  }, [postId]);

  const { location: smartLoc } = useSmartLocation();
  const pickFiles = () => fileRef.current?.click();
  const anyUploading = media.some((m) => m.uploading);
  const chosenTrip = trips.find((t) => t.trip_id === tripId);
  const effectiveTripName = chosenTrip?.name || manualTripName.trim();
  const setDraftField = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  const canPreview =
    media.length > 0 &&
    !anyUploading &&
    !!effectiveTripName &&
    (draft.privacy !== "private" || !!chosenTrip);

  const suggestedLocations = useMemo(() => {
    const list = [];
    if (smartLoc?.city) {
      const cityName = `${smartLoc.city}${smartLoc.state ? `, ${smartLoc.state}` : ""}`;
      list.push(cityName);
      list.push(smartLoc.city);
    }
    if (chosenTrip?.destination && !list.includes(chosenTrip.destination)) {
      list.push(chosenTrip.destination);
    }
    if (chosenTrip?.start_location && !list.includes(chosenTrip.start_location)) {
      list.push(chosenTrip.start_location);
    }
    const defaults = ["Bengaluru, India", "Goa, India", "Mumbai, India", "Delhi, India"];
    for (const d of defaults) {
      if (list.length < 5 && !list.includes(d)) list.push(d);
    }
    return list.slice(0, 5);
  }, [smartLoc, chosenTrip]);

  // ------------------------------------------------------------ UPLOAD (API 1)
  const uploadOne = async (file, tempId) => {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post("/stories/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setMedia((prev) =>
      prev.map((m) =>
        m.tempId === tempId
          ? { media_id: data.media_id, type: data.type, url: data.url, thumbnail: data.thumbnail, uploading: false, tempId }
          : m,
      ),
    );
  };

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (media.length + files.length > MAX_MEDIA) {
      toast.error(`You can attach up to ${MAX_MEDIA} items`);
      return;
    }
    for (const f of files) {
      const isVideo = f.type.startsWith("video/");
      const isImage = f.type.startsWith("image/");
      if (!isVideo && !isImage) { toast.error(`${f.name}: unsupported file type`); continue; }
      const capMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
      if (f.size > capMb * 1024 * 1024) { toast.error(`${f.name} is over ${capMb}MB`); continue; }

      const tempId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const localUrl = URL.createObjectURL(f);
      setMedia((prev) => [
        ...prev,
        { tempId, media_id: null, type: isVideo ? "VIDEO" : "IMAGE", url: localUrl, thumbnail: null, uploading: true },
      ]);
      try {
        await uploadOne(f, tempId);
      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || `Failed to upload ${f.name}`);
        setMedia((prev) => prev.filter((m) => m.tempId !== tempId));
      }
    }
  };

  const removeMedia = (tempId) => setMedia((prev) => prev.filter((m) => m.tempId !== tempId));

  // --------------------------------------------------------------- STEP MOVE
  const goToPreview = () => {
    if (!canPreview) return;
    setDraft((d) => ({
      ...d,
      trip_id: chosenTrip?.trip_id ?? null,
      trip_name: effectiveTripName,
    }));
    setStep("preview");
  };

  // ----------------------------------------------------------- PUBLISH / SAVE
  const publish = async () => {
    const media_ids = media.map((m) => m.media_id).filter(Boolean);
    const legacy_photos = media.filter((m) => !m.media_id && m.url).map((m) => m.url);
    if (media_ids.length === 0 && legacy_photos.length === 0) {
      return toast.error("No media attached");
    }
    setBusy(true);
    try {
      const payload = {
        trip_id: draft.trip_id ?? null,
        trip_name: draft.trip_name,
        caption: draft.caption.trim(),
        media_ids,
        photos: legacy_photos,
        location: draft.location.trim() || null,
        privacy: draft.privacy,
      };

      if (isEdit) {
        const { data } = await api.put(`/stories/posts/${postId}`, payload);
        dispatch(updatePost(data));
        toast.success("Story updated successfully!");
      } else {
        const { data } = await api.post("/stories/posts", payload);
        dispatch(prependPost(data));
        toast.success("Post published");
      }
      router.push("/user/stories");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message || "Failed to save story");
    } finally {
      setBusy(false);
    }
  };

  // ---------------------------------------------------------------- PREVIEW
  if (loadingPost) {
    return (
      <div className="px-4 py-6 sm:p-6 lg:p-12 max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[50vh]">
        <Card className="w-full p-8 text-center flex flex-col items-center justify-center space-y-4 rounded-2xl border-neutral-200 shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground font-medium">Loading story for editing...</p>
        </Card>
      </div>
    );
  }

  if (step === "preview") {
    const previewImages = media.filter((m) => m.type !== "VIDEO");
    const previewVideos = media.filter((m) => m.type === "VIDEO");
    return (
      <div className="px-4 py-6 sm:p-6 lg:p-12 max-w-2xl mx-auto overflow-x-hidden">
        <button
          type="button"
          onClick={() => setStep("edit")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          data-testid="preview-back-btn"
        >
          <ArrowLeft className="w-4 h-4" /> Edit
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tighter mt-3">
          {isEdit ? "Preview changes." : "Preview."}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {isEdit ? "Review your changes before saving." : "This is exactly how your story will appear in Trip Stories."}
        </p>


        {/* Preview card — same size + structure as the feed card */}
        <div className="mt-6 flex justify-center">
          <Card className={`${CARD_SIZE} ${CARD_HEIGHT} overflow-hidden flex flex-col rounded-2xl`}>
            <div className="flex items-center gap-3 p-3 sm:p-4 shrink-0">
              <div className="w-9 h-9 rounded-full bg-[#002FA7] text-white flex items-center justify-center text-sm font-bold shrink-0">
                {(draft.trip_name || "T").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{draft.trip_name}</div>
                {draft.location.trim() && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                    <MapPin className="w-3 h-3 shrink-0" /> {draft.location.trim()}
                  </div>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-muted px-2 py-1 rounded-full shrink-0">
                {draft.privacy === "public" ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {draft.privacy === "public" ? "Public" : "Trip only"}
              </span>
            </div>

            {/* Media — Instagram-style carousel */}
            <div className="flex-1 min-h-0 bg-black">
              <StoryMediaCarousel media={media} />
            </div>

            <div className="px-3 sm:px-4 py-2.5 sm:py-3 shrink-0">
              <div className="flex items-center gap-4 sm:gap-5 text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <Heart className="w-5 h-5" /> 0
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <MessageCircle className="w-5 h-5" /> 0
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <Share2 className="w-5 h-5" /> 0
                </span>
              </div>
              {draft.caption.trim() && (
                <p className="text-sm mt-2 truncate">
                  <span className="font-semibold mr-1.5">{draft.trip_name}</span>
                  {draft.caption.trim()}
                </p>
              )}
            </div>
          </Card>
        </div>

        <div className="flex items-center gap-3 pt-4 max-w-[420px] mx-auto">
          <Button
            variant="outline"
            onClick={() => setStep("edit")}
            disabled={busy}
            className="flex-1 h-11 rounded-xl text-muted-foreground hover:text-foreground"
            data-testid="preview-edit-btn"
          >
            <Pencil className="w-4 h-4 mr-2" /> Edit
          </Button>
          <Button
            onClick={publish}
            disabled={busy}
            className="flex-1 h-11 bg-[#002FA7] hover:bg-[#001f6e] text-white font-bold rounded-xl shadow-xs"
            data-testid="preview-publish-btn"
          >
            {busy ? (isEdit ? "Saving…" : "Publishing…") : (isEdit ? "Save Changes" : "Publish Story")}
          </Button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------- EDIT
  return (
    <div className="px-4 py-6 sm:p-6 lg:p-12 max-w-2xl mx-auto overflow-x-hidden">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        data-testid="new-post-back-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tighter mt-3">
        {isEdit ? "Edit story." : "New story."}
      </h1>
      <p className="text-muted-foreground text-sm mt-1">
        {isEdit ? "Update your story caption, trip, location, or media." : "Share a trip story with the community or with your trip members."}
      </p>


      <Card className="mt-6 p-4 sm:p-6 space-y-5 rounded-2xl">
        {/* Media */}
        <div>
          <Label>Photos &amp; videos (up to {MAX_MEDIA})</Label>
          <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
            {media.map((m) => (
              <div
                key={m.tempId}
                className="relative aspect-square rounded-lg overflow-hidden bg-muted"
              >
                {m.type === "VIDEO" ? (
                  <>
                    {m.thumbnail ? (
                      <img src={m.thumbnail} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <video src={m.url} className="w-full h-full object-cover" muted playsInline />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-8 h-8 rounded-full bg-black/50 flex items-center justify-center">
                        <Play className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  </>
                ) : (
                  <img src={m.url} alt="" className="w-full h-full object-cover" />
                )}
                {m.uploading && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  </div>
                )}
                {!m.uploading && (
                  <button
                    type="button"
                    onClick={() => removeMedia(m.tempId)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                    data-testid={`media-remove-${m.tempId}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            {media.length < MAX_MEDIA && (
              <button
                type="button"
                onClick={pickFiles}
                className="aspect-square rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                data-testid="media-add-btn"
              >
                <ImagePlus className="w-6 h-6" />
                <span className="text-[10px] mt-1">Add</span>
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={onFiles}
            data-testid="media-file-input"
          />
        </div>

        {/* Privacy */}
        <div>
          <Label>Visibility</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {["public", "private"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDraftField("privacy", p)}
                data-testid={`privacy-${p}`}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium ${draft.privacy === p
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-foreground hover:bg-muted"
                  }`}
              >
                {p === "public" ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {p === "public" ? "Public" : "Trip only"}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {draft.privacy === "public"
              ? "Anyone on MyGroupTrip can see, like and comment."
              : "Only members of the selected trip can see it."}
          </p>
        </div>

        {/* Trip Tag Select Header + Segmented Toggle */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="trip" className="text-sm font-semibold">Trip Tag</Label>

            {/* Mini Segmented Toggle Switch */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-muted border border-border text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setTripMode("select");
                  if (trips.length > 0) {
                    setTripId(trips[0].trip_id);
                    setManualTripName("");
                  }
                }}
                className={`px-2.5 py-1 rounded-md transition-all ${tripMode === "select"
                  ? "bg-card text-foreground shadow-xs font-extrabold"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                My Trips
              </button>
              <button
                type="button"
                onClick={() => {
                  setTripMode("custom");
                  setTripId("");
                }}
                className={`px-2.5 py-1 rounded-md transition-all ${tripMode === "custom"
                  ? "bg-card text-foreground shadow-xs font-extrabold"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Custom Name
              </button>
            </div>
          </div>

          {tripMode === "select" && trips.length > 0 ? (
            <Select value={tripId} onValueChange={(val) => { setTripId(val); setManualTripName(""); }}>
              <SelectTrigger id="trip" className="h-11 w-full" data-testid="trip-picker">
                <SelectValue placeholder={tripsLoading ? "Loading trips…" : "Select a trip tag"} />
              </SelectTrigger>
              <SelectContent>
                {trips.map((t) => (
                  <SelectItem key={t.trip_id} value={t.trip_id} data-testid={`trip-option-${t.trip_id}`}>
                    {t.name} <span className="text-muted-foreground">· {t.status}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id="tripName"
              value={manualTripName}
              onChange={(e) => { setManualTripName(e.target.value); setTripId(""); }}
              placeholder="e.g. Goa Road Trip 2026"
              className="h-11 w-full"
              data-testid="trip-name-input"
            />
          )}
        </div>

        <div>
          <Label htmlFor="caption">Caption</Label>
          <Textarea
            id="caption"
            value={draft.caption}
            onChange={(e) => setDraftField("caption", e.target.value)}
            placeholder="Say something…"
            rows={3}
            className="mt-1 w-full"
            data-testid="caption-input"
          />
        </div>

        {/* Location Tagging (Disabled for now) */}
        {/* <div>
          <Label htmlFor="location" className="text-sm font-semibold">Location (optional)</Label>
          <div className="mt-1">
            <PlaceAutocomplete
              value={{ label: draft.location }}
              onPick={(item) => {
                const locName = item.label || item.display_name || item.name || "";
                setDraftField("location", locName);
              }}
              placeholder="Search location (e.g. Indiranagar, Bengaluru)"
              icon={MapPin}
              biasLat={smartLoc?.latitude}
              biasLng={smartLoc?.longitude}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
            {suggestedLocations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setDraftField("location", loc)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${draft.location === loc
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-muted/60 text-foreground border-border/80 hover:bg-muted hover:border-border"
                  }`}
              >
                <MapPin className="w-3 h-3 text-primary shrink-0" />
                <span>{loc}</span>
              </button>
            ))}
            {draft.location && (
              <button
                type="button"
                onClick={() => setDraftField("location", "")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
        </div> */}

        {/* Action Buttons Single Row */}
        <div className="flex items-center gap-3 pt-3">
          <Button
            variant="outline"
            onClick={() => router.back()}
            disabled={busy}
            className="flex-1 h-11 rounded-xl text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
          <Button
            onClick={goToPreview}
            disabled={busy || !canPreview}
            className="flex-1 h-11 bg-[#002FA7] hover:bg-[#001f6e] text-white font-bold rounded-xl shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="new-post-next-btn"
          >
            {anyUploading ? "Uploading…" : "Preview"}
          </Button>
        </div>
      </Card>
    </div>
  );
}