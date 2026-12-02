import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Camera, Check, Crop, Loader2, RefreshCw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";

function formFromUser(user) {
  return {
    name: user?.name || "",
    picture: user?.picture || user?.avatar || user?.avatar_url || user?.photo_url || "",
    bio: user?.bio || "",
    location: user?.location || "",
  };
}

/**
 * Edit name, photo, bio and location (PUT /profile), with the photo cropper.
 * `initialPhoto` (a data URL) opens straight into the cropper.
 */
export default function EditProfileDialog({ open, onOpenChange, initialPhoto = null }) {
  const { user, setUser } = useAuth();
  const openEditProfile = open;
  const setOpenEditProfile = onOpenChange;
  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [editForm, setEditForm] = useState(() => formFromUser(user));

  // Image Cropper State
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropRotation, setCropRotation] = useState(0);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [cropDragging, setCropDragging] = useState(false);
  const [cropDragStart, setCropDragStart] = useState({ x: 0, y: 0 });
  const [cropNaturalDim, setCropNaturalDim] = useState({ width: 240, height: 240 });

  const fileInputRef = useRef(null);
  const cropImageRef = useRef(null);
  const cropContainerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setEditForm(formFromUser(user));
    setCropZoom(1);
    setCropRotation(0);
    setCropOffset({ x: 0, y: 0 });
    setCropImageSrc(initialPhoto);
    setCropperOpen(Boolean(initialPhoto));
  }, [open, initialPhoto]);

  // Save Profile Changes
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put("/profile", {
        name: editForm.name.trim(),
        picture: editForm.picture,
        bio: editForm.bio.trim(),
        location: editForm.location.trim(),
      });
      const updatedUser = data?.user || data;
      setUser(updatedUser);
      toast.success("Profile updated successfully!");
      setOpenEditProfile(false);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  // Cropper dimension calculations
  const CROP_VIEW_SIZE = 240;
  const cropBaseScale = Math.max(
    CROP_VIEW_SIZE / (cropNaturalDim.width || CROP_VIEW_SIZE),
    CROP_VIEW_SIZE / (cropNaturalDim.height || CROP_VIEW_SIZE)
  );
  const cropDisplayWidth = (cropNaturalDim.width || CROP_VIEW_SIZE) * cropBaseScale;
  const cropDisplayHeight = (cropNaturalDim.height || CROP_VIEW_SIZE) * cropBaseScale;

  const handleCropImageLoaded = (e) => {
    const img = e.currentTarget;
    if (img && img.naturalWidth && img.naturalHeight) {
      setCropNaturalDim({ width: img.naturalWidth, height: img.naturalHeight });
      setCropZoom(1);
      setCropRotation(0);
      setCropOffset({ x: 0, y: 0 });
    }
  };

  const handleCropMouseDown = (e) => {
    e.preventDefault();
    setCropDragging(true);
    setCropDragStart({
      x: e.clientX - cropOffset.x,
      y: e.clientY - cropOffset.y,
    });
  };

  const handleCropMouseMove = (e) => {
    if (!cropDragging) return;
    setCropOffset({
      x: e.clientX - cropDragStart.x,
      y: e.clientY - cropDragStart.y,
    });
  };

  const handleCropMouseUp = () => setCropDragging(false);

  const handleCropTouchStart = (e) => {
    if (e.touches.length === 1) {
      setCropDragging(true);
      setCropDragStart({
        x: e.touches[0].clientX - cropOffset.x,
        y: e.touches[0].clientY - cropOffset.y,
      });
    }
  };

  const handleCropTouchMove = (e) => {
    if (!cropDragging || e.touches.length !== 1) return;
    setCropOffset({
      x: e.touches[0].clientX - cropDragStart.x,
      y: e.touches[0].clientY - cropDragStart.y,
    });
  };

  const handleCropTouchEnd = () => setCropDragging(false);

  const handleCropWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY * -0.002;
    setCropZoom((prev) => Math.min(3, Math.max(0.5, Number((prev + delta).toFixed(2)))));
  };

  const handleCropRotate = () => setCropRotation((prev) => (prev + 90) % 360);

  const handleCropFit = () => {
    setCropOffset({ x: 0, y: 0 });
    const fitScale = (CROP_VIEW_SIZE * 0.95) / Math.max(cropDisplayWidth, cropDisplayHeight);
    setCropZoom(Number(fitScale.toFixed(2)) || 0.8);
  };

  const handleCropReset = () => {
    setCropZoom(1);
    setCropRotation(0);
    setCropOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = () => {
    if (!cropImageRef.current) return;
    const img = cropImageRef.current;
    const naturalWidth = img.naturalWidth || CROP_VIEW_SIZE;
    const naturalHeight = img.naturalHeight || CROP_VIEW_SIZE;

    const canvas = document.createElement("canvas");
    const outputSize = 600;
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scaleFactor = outputSize / CROP_VIEW_SIZE;
    const currentBaseScale = Math.max(CROP_VIEW_SIZE / naturalWidth, CROP_VIEW_SIZE / naturalHeight);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputSize, outputSize);

    ctx.save();
    ctx.translate(
      outputSize / 2 + cropOffset.x * scaleFactor,
      outputSize / 2 + cropOffset.y * scaleFactor
    );
    ctx.rotate((cropRotation * Math.PI) / 180);
    const totalScale = currentBaseScale * cropZoom * scaleFactor;
    ctx.scale(totalScale, totalScale);
    ctx.drawImage(img, -naturalWidth / 2, -naturalHeight / 2, naturalWidth, naturalHeight);
    ctx.restore();

    try {
      const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      setEditForm((prev) => ({ ...prev, picture: croppedDataUrl }));
      setCropperOpen(false);
      toast.success("Photo cropped! Click 'Save Changes' to update your profile.");
    } catch {
      toast.error("Could not crop photo due to image protection. Please choose a photo from your computer.");
      setCropperOpen(false);
    }
  };

  const handleOpenCropper = async () => {
    const currentPic = editForm.picture || user?.picture || user?.avatar || user?.avatar_url || user?.photo_url;
    if (!currentPic) {
      fileInputRef.current?.click();
      return;
    }

    if (currentPic.startsWith("data:") || currentPic.startsWith("blob:")) {
      setCropImageSrc(currentPic);
      setCropZoom(1);
      setCropRotation(0);
      setCropOffset({ x: 0, y: 0 });
      setCropperOpen(true);
      return;
    }

    try {
      const res = await fetch(currentPic, { mode: "cors" });
      if (res.ok) {
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onload = () => {
          setCropImageSrc(reader.result);
          setCropZoom(1);
          setCropRotation(0);
          setCropOffset({ x: 0, y: 0 });
          setCropperOpen(true);
        };
        reader.readAsDataURL(blob);
        return;
      }
    } catch {
      // Fallback: direct URL
    }

    setCropImageSrc(currentPic);
    setCropZoom(1);
    setCropRotation(0);
    setCropOffset({ x: 0, y: 0 });
    setCropperOpen(true);
  };

  // Profile Avatar Upload Handler - opens interactive cropper
  const onAvatarFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast.error("Image too large (max 10MB)");
      return;
    }
    const r = new FileReader();
    r.onload = (event) => {
      setCropImageSrc(event.target.result);
      setCropZoom(1);
      setCropRotation(0);
      setCropOffset({ x: 0, y: 0 });
      setCropperOpen(true);
      if (!openEditProfile) {
        setOpenEditProfile(true);
      }
    };
    r.readAsDataURL(f);
    e.target.value = "";
  };

  return (
      <Dialog open={openEditProfile} onOpenChange={(val) => {
        if (!val) setCropperOpen(false);
        setOpenEditProfile(val);
      }}>
        <DialogContent className="sm:max-w-lg rounded-3xl p-6" data-testid="edit-profile-dialog">
          {cropperOpen && cropImageSrc ? (
            <div className="space-y-4">
              <DialogHeader className="text-left">
                <DialogTitle className="font-display text-xl font-bold flex items-center gap-2">
                  <Crop className="w-5 h-5 text-primary" /> Crop Profile Photo
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Drag to reposition and use the slider to zoom your photo inside the circular frame.
                </DialogDescription>
              </DialogHeader>

              {/* Cropper Viewport */}
              <div className="py-2 flex flex-col items-center">
                <div
                  ref={cropContainerRef}
                  onMouseDown={handleCropMouseDown}
                  onMouseMove={handleCropMouseMove}
                  onMouseUp={handleCropMouseUp}
                  onMouseLeave={handleCropMouseUp}
                  onTouchStart={handleCropTouchStart}
                  onTouchMove={handleCropTouchMove}
                  onTouchEnd={handleCropTouchEnd}
                  onWheel={handleCropWheel}
                  className="w-[240px] h-[240px] relative overflow-hidden bg-slate-100 dark:bg-neutral-900 border-2 border-primary/50 shadow-inner cursor-grab active:cursor-grabbing select-none rounded-2xl"
                >
                  {/* Image transformed */}
                  <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{
                      transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) rotate(${cropRotation}deg) scale(${cropZoom})`,
                      transformOrigin: "center center",
                      transition: cropDragging ? "none" : "transform 0.08s ease-out",
                    }}
                  >
                    <img
                      ref={cropImageRef}
                      src={cropImageSrc}
                      alt="Crop preview"
                      onLoad={handleCropImageLoaded}
                      className="pointer-events-none select-none"
                      style={{
                        width: `${cropDisplayWidth}px`,
                        height: `${cropDisplayHeight}px`,
                        maxWidth: "none",
                        maxHeight: "none",
                      }}
                      draggable={false}
                    />
                  </div>

                  {/* Circular mask border overlay */}
                  <div className="absolute inset-0 rounded-full border border-primary/40 pointer-events-none shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]" />
                </div>

                {/* Controls Bar */}
                <div className="w-full max-w-[240px] space-y-2.5 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCropZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                      className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <Slider
                      value={[cropZoom]}
                      min={0.5}
                      max={3.0}
                      step={0.02}
                      onValueChange={(val) => setCropZoom(Number(val[0].toFixed(2)))}
                      className="flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setCropZoom((z) => Math.min(3.0, Number((z + 0.1).toFixed(2))))}
                      className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs gap-1 pt-0.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCropFit}
                      className="h-7 px-2 rounded-lg text-[11px] font-medium"
                    >
                      Fit to Frame
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCropRotate}
                      className="h-7 px-2 rounded-lg text-[11px] gap-1 font-medium"
                    >
                      <RotateCw className="w-3 h-3" /> 90°
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleCropReset}
                      className="h-7 px-2 rounded-lg text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> Reset
                    </Button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <DialogFooter className="gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCropperOpen(false)}
                  className="rounded-xl h-9 px-4 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleApplyCrop}
                  className="rounded-xl h-9 px-4 text-xs font-bold bg-primary text-primary-foreground gap-1.5 shadow-xs cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Apply Crop
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl font-bold">Edit Profile</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Update your profile photo, display name, travel bio, and location.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
                {/* Avatar & Photo Change */}
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/40 border border-border/60">
                  <Avatar className="w-16 h-16 border-2 border-primary/20 shrink-0 shadow-sm">
                    <AvatarImage src={editForm.picture || user?.picture || user?.avatar || user?.avatar_url || user?.photo_url} />
                    <AvatarFallback className="bg-primary text-primary-foreground font-bold">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="text-xs font-bold text-foreground">Profile Picture</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer inline-block">
                        <Input ref={fileInputRef} type="file" accept="image/*" onChange={onAvatarFile} className="hidden" />
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border rounded-xl text-xs font-semibold hover:bg-muted bg-card shadow-2xs transition-colors cursor-pointer">
                          <Camera className="w-3.5 h-3.5 text-muted-foreground" /> Choose Photo
                        </span>
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleOpenCropper}
                        className="h-8 px-3 rounded-xl text-xs font-semibold border-primary/40 text-primary hover:bg-primary/10 bg-primary/5 transition-colors cursor-pointer gap-1.5"
                      >
                        <Crop className="w-3.5 h-3.5" /> Crop Photo
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Display Name */}
                <div>
                  <Label className="text-xs font-bold text-foreground block mb-1">Full Name</Label>
                  <Input
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                    className="h-10 rounded-xl bg-muted/30 border-border text-sm"
                    data-testid="edit-profile-name-input"
                  />
                </div>

                {/* Bio / Travel Tagline */}
                <div>
                  <Label className="text-xs font-bold text-foreground block mb-1">Bio / Travel Identity</Label>
                  <Textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, bio: e.target.value }))}
                    rows={3}
                    placeholder="Tell trip members about your travel style..."
                    className="resize-none rounded-xl bg-muted/30 border-border text-sm"
                    data-testid="edit-profile-bio-input"
                  />
                </div>

                {/* Home Location */}
                <div>
                  <Label className="text-xs font-bold text-foreground block mb-1">Location</Label>
                  <Input
                    value={editForm.location}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="City, Country"
                    className="h-10 rounded-xl bg-muted/30 border-border text-sm"
                    data-testid="edit-profile-location-input"
                  />
                </div>

                <DialogFooter className="gap-2 pt-3">
                  <Button type="button" variant="outline" onClick={() => setOpenEditProfile(false)} disabled={savingProfile}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={savingProfile} className="bg-primary text-primary-foreground font-bold">
                    {savingProfile ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Save Changes
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
  );
}
