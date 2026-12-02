import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Trash2, Check, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * @param {Object} props
 * @param {Array<{ url: string; caption?: string; uploaded_by_name?: string }>} props.images
 * @param {number} props.index
 * @param {(index: number) => void} props.onIndexChange
 * @param {() => void} props.onClose
 * @param {((image: any) => void)} [props.onDelete]
 * @param {((image: any, caption: string) => void)} [props.onCaptionSave]
 * @param {boolean} [props.canManage]
 */
export default function PhotoViewer({
  images,
  index,
  onIndexChange,
  onClose,
  onDelete = () => { },
  onCaptionSave = () => { },
  canManage = false,
}) {
  const [zoomed, setZoomed] = useState(false);
  const [editingCaption, setEditingCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState("");
  const touchStartX = useRef(null);
  const image = images[index];

  useEffect(() => {
    setZoomed(false);
    setEditingCaption(false);
    setCaptionDraft(image?.caption || "");
  }, [index, image?.caption]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, images.length]);

  const go = (dir) => {
    const next = index + dir;
    if (next < 0 || next >= images.length) return;
    onIndexChange(next);
  };

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) go(dx > 0 ? -1 : 1);
    touchStartX.current = null;
  };

  if (!image) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] bg-black/95 flex flex-col" data-testid="photo-viewer">
      <div className="flex items-center justify-between px-4 py-3 text-white shrink-0">
        <div className="text-sm text-white/70">
          {index + 1} / {images.length}
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setZoomed((z) => !z)} data-testid="viewer-zoom-btn">
            {zoomed ? <ZoomOut className="w-5 h-5" /> : <ZoomIn className="w-5 h-5" />}
          </Button>
          {canManage && (
            <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setEditingCaption((v) => !v)} data-testid="viewer-edit-caption-btn">
              <Pencil className="w-4.5 h-4.5" />
            </Button>
          )}
          {canManage && (
            <Button size="icon" variant="ghost" className="text-white hover:bg-red-500/30" onClick={() => onDelete?.(image)} data-testid="viewer-delete-btn">
              <Trash2 className="w-4.5 h-4.5" />
            </Button>
          )}
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/10" onClick={onClose} data-testid="viewer-close-btn">
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <div
        className="flex-1 relative flex items-center justify-center overflow-hidden select-none"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {index > 0 && (
          <button
            type="button"
            onClick={() => go(-1)}
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-white z-10"
            aria-label="Previous"
            data-testid="viewer-prev-btn"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        <img
          src={image.url}
          alt={image.caption || "Trip memory"}
          onClick={() => setZoomed((z) => !z)}
          className={`max-h-full max-w-full object-contain transition-transform duration-200 cursor-zoom-in ${zoomed ? "scale-[1.8] cursor-zoom-out" : "scale-100"
            }`}
        />
        {index < images.length - 1 && (
          <button
            type="button"
            onClick={() => go(1)}
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-white z-10"
            aria-label="Next"
            data-testid="viewer-next-btn"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      <div className="px-4 py-3 shrink-0">
        {editingCaption ? (
          <div className="flex items-center gap-2 max-w-lg mx-auto">
            <Input
              value={captionDraft}
              onChange={(e) => setCaptionDraft(e.target.value)}
              placeholder="Add a caption"
              maxLength={280}
              className="h-10 bg-white/10 border-white/20 text-white placeholder:text-white/50"
              data-testid="viewer-caption-input"
            />
            <Button
              size="icon"
              className="h-10 w-10 bg-primary text-primary-foreground"
              onClick={() => {
                onCaptionSave?.(image, captionDraft);
                setEditingCaption(false);
              }}
              data-testid="viewer-caption-save-btn"
            >
              <Check className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          image.caption && (
            <p className="text-center text-white/90 text-sm max-w-lg mx-auto truncate">{image.caption}</p>
          )
        )}
        {image.uploaded_by_name && (
          <p className="text-center text-white/40 text-xs mt-1">by {image.uploaded_by_name}</p>
        )}
      </div>
    </div>,
    document.body
  );
}
