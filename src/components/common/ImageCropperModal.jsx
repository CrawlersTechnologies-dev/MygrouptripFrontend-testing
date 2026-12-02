import React, { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Crop, RotateCw, ZoomIn, ZoomOut, RefreshCw, Check, X } from "lucide-react";

/**
 * Reusable Canvas Image Cropper Modal
 * Crops selected image to a 1:1 square with drag-to-pan, zoom-out/in, and rotation controls.
 */
export default function ImageCropperModal({
  open,
  onOpenChange,
  imageSrc,
  onCropComplete,
  cropShape = "square", // "square" | "round"
  title = "Crop Profile Photo",
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [naturalDim, setNaturalDim] = useState({ width: 240, height: 240 });

  const imageRef = useRef(null);
  const containerRef = useRef(null);

  const VIEW_SIZE = 240;

  // Auto-calculate best initial zoom and store natural dimensions
  const handleImageLoaded = (e) => {
    const img = e.currentTarget;
    if (img && img.naturalWidth && img.naturalHeight) {
      setNaturalDim({ width: img.naturalWidth, height: img.naturalHeight });
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
    }
  };

  // Reset controls when image changes or modal opens
  useEffect(() => {
    if (open) {
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
    }
  }, [open, imageSrc]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch support for mobile devices
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - offset.x,
        y: e.touches[0].clientY - offset.y,
      });
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    setOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Wheel zoom support
  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY * -0.002;
    setZoom((prev) => Math.min(3, Math.max(0.5, Number((prev + delta).toFixed(2)))));
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const baseScale = Math.max(VIEW_SIZE / (naturalDim.width || VIEW_SIZE), VIEW_SIZE / (naturalDim.height || VIEW_SIZE));
  const displayWidth = naturalDim.width * baseScale;
  const displayHeight = naturalDim.height * baseScale;

  const handleFit = () => {
    setOffset({ x: 0, y: 0 });
    const fitScale = (VIEW_SIZE * 0.95) / Math.max(displayWidth, displayHeight);
    setZoom(Number(fitScale.toFixed(2)) || 0.8);
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleSaveCrop = () => {
    if (!imageRef.current) return;

    const img = imageRef.current;
    const naturalWidth = img.naturalWidth || VIEW_SIZE;
    const naturalHeight = img.naturalHeight || VIEW_SIZE;

    const canvas = document.createElement("canvas");
    const outputSize = 600; // High resolution 600x600 square export
    canvas.width = outputSize;
    canvas.height = outputSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scaleFactor = outputSize / VIEW_SIZE;
    const currentBaseScale = Math.max(VIEW_SIZE / naturalWidth, VIEW_SIZE / naturalHeight);

    // Fill background with clean white
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputSize, outputSize);

    ctx.save();
    // 1. Center of canvas + user drag offset (scaled to output canvas)
    ctx.translate(
      outputSize / 2 + offset.x * scaleFactor,
      outputSize / 2 + offset.y * scaleFactor
    );
    // 2. Rotate around offset center
    ctx.rotate((rotation * Math.PI) / 180);
    // 3. Scale by base scale, user zoom, and output scale factor
    const totalScale = currentBaseScale * zoom * scaleFactor;
    ctx.scale(totalScale, totalScale);

    // 4. Draw image centered
    ctx.drawImage(img, -naturalWidth / 2, -naturalHeight / 2, naturalWidth, naturalHeight);
    ctx.restore();

    const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    onCropComplete(croppedDataUrl);
    onOpenChange(false);
  };

  if (!imageSrc) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent overlayClassName="z-[10004]" className="z-[10005] max-w-xs sm:max-w-sm rounded-3xl p-5 bg-card border border-border">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-bold font-display text-foreground flex items-center gap-2">
            <Crop className="w-4 h-4 text-primary" /> {title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {cropShape === "round"
              ? "Scale and drag your photo so it fits cleanly in the circular frame."
              : "Scale and drag your image so it fits cleanly in the square frame."}
          </DialogDescription>
        </DialogHeader>

        {/* Cropper Viewport */}
        <div className="py-2 flex flex-col items-center">
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            className="w-[240px] h-[240px] relative overflow-hidden bg-slate-100 dark:bg-neutral-900 border-2 border-primary/50 shadow-inner cursor-grab active:cursor-grabbing select-none rounded-2xl"
          >
            {/* Image being transformed */}
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${zoom})`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : "transform 0.08s ease-out",
              }}
            >
              <img
                ref={imageRef}
                src={imageSrc}
                alt="Crop preview"
                onLoad={handleImageLoaded}
                className="pointer-events-none select-none"
                style={{
                  width: `${displayWidth}px`,
                  height: `${displayHeight}px`,
                  maxWidth: "none",
                  maxHeight: "none",
                }}
                draggable={false}
              />
            </div>

            {/* Visual Grid Overlay Guide */}
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-25">
              <div className="border-r border-b border-slate-500" />
              <div className="border-r border-b border-slate-500" />
              <div className="border-b border-slate-500" />
              <div className="border-r border-b border-slate-500" />
              <div className="border-r border-b border-slate-500" />
              <div className="border-b border-slate-500" />
              <div className="border-r border-b border-slate-500" />
              <div className="border-r border-b border-slate-500" />
              <div />
            </div>

            {/* Circular mask border indicator if round crop */}
            {cropShape === "round" && (
              <div className="absolute inset-0 rounded-full border border-primary/40 pointer-events-none shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
            )}
          </div>

          {/* Controls Bar */}
          <div className="w-full max-w-[240px] space-y-2.5 pt-3">
            {/* Zoom Slider */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="text-muted-foreground hover:text-foreground p-1"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <Slider
                value={[zoom]}
                min={0.5}
                max={3.0}
                step={0.02}
                onValueChange={(val) => setZoom(Number(val[0].toFixed(2)))}
                className="flex-1 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.0, Number((z + 0.1).toFixed(2))))}
                className="text-muted-foreground hover:text-foreground p-1"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Rotate, Fit & Reset Buttons */}
            <div className="flex items-center justify-between text-xs gap-1 pt-0.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFit}
                className="h-7 px-2 rounded-lg text-[11px] font-medium"
              >
                Fit to Frame
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRotate}
                className="h-7 px-2 rounded-lg text-[11px] gap-1 font-medium"
              >
                <RotateCw className="w-3 h-3" /> 90°
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-7 px-2 rounded-lg text-[11px] gap-1 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="w-2.5 h-2.5" /> Reset
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-1 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl h-9 px-3.5 text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSaveCrop}
            className="rounded-xl h-9 px-4 text-xs font-bold bg-primary text-primary-foreground gap-1.5 shadow-xs cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Apply & Save Crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
