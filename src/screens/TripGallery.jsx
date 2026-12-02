import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowLeft, Upload, Images, Trash2 } from "lucide-react";
import { toast } from "sonner";
import UploadPhotoModal from "@/components/gallery/UploadPhotoModal";
import PhotoViewer from "@/components/gallery/PhotoViewer";

export default function TripGallery() {
  const { tripId } = useParams();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isLeader = trip?.leader_id === user?.user_id;

  const load = useCallback(async () => {
    try {
      const [t, g] = await Promise.all([
        api.get(`/trips/${tripId}`),
        api.get(`/trips/${tripId}/gallery`),
      ]);
      setTrip(t.data);
      setImages(g.data || []);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    load();
  }, [load]);

  const canManage = (img) => isLeader || img.uploaded_by === user?.user_id;

  const handleUploaded = (newImage) => {
    setImages((prev) => [newImage, ...prev]);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/gallery/${deleteTarget.image_id}`);
      setImages((prev) => prev.filter((i) => i.image_id !== deleteTarget.image_id));
      toast.success("Photo deleted");
      setViewerIndex(null);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setDeleteTarget(null);
    }
  };

  const saveCaption = async (image, caption) => {
    try {
      const { data } = await api.patch(`/gallery/${image.image_id}/caption`, { caption });
      setImages((prev) => prev.map((i) => (i.image_id === image.image_id ? data : i)));
      toast.success("Caption updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  return (
    <div className="p-6 md:p-12 max-w-7xl mx-auto" data-testid="trip-gallery-page">
      <Link href="/user/gallery" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="w-4 h-4" /> All memories
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tighter">
            {loading ? "Loading…" : trip?.name || "Trip gallery"}
          </h1>
          <div className="text-sm text-muted-foreground mt-1">
            {loading ? "Loading photos…" : `${images.length} Photo${images.length === 1 ? "" : "s"}`}
          </div>
        </div>
        <Button
          onClick={() => setUploadOpen(true)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 h-11"
          data-testid="open-upload-modal-btn"
        >
          <Upload className="w-4 h-4 mr-2" /> Upload
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {loading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-2xl bg-card border border-border/70 overflow-hidden relative shadow-xs">
              <Skeleton className="w-full h-full rounded-none bg-muted/60" />
            </div>
          ))}

        {!loading && images.length === 0 && (
          <Card className="col-span-full p-12 border-dashed border-2 border-border text-center bg-card">
            <Images className="w-10 h-10 text-muted-foreground mx-auto" />
            <div className="font-display text-2xl font-bold tracking-tight mt-4">No photos yet</div>
            <p className="text-muted-foreground mt-2">Be the first to upload a memory from this trip.</p>
            <Button onClick={() => setUploadOpen(true)} className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90">
              <Upload className="w-4 h-4 mr-2" /> Upload a photo
            </Button>
          </Card>
        )}

        {!loading &&
          images.map((img, i) => (
            <button
              key={img.image_id}
              type="button"
              onClick={() => setViewerIndex(i)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-muted min-h-[44px] min-w-[44px]"
              data-testid={`gallery-image-${img.image_id}`}
            >
              <img
                src={img.thumbnail_url}
                alt={img.caption || "Trip memory"}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {canManage(img) && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(img);
                  }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  aria-label="Delete photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </span>
              )}
              {img.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[11px] px-2 py-1.5 text-left truncate opacity-0 group-hover:opacity-100 transition-opacity">
                  {img.caption}
                </span>
              )}
            </button>
          ))}
      </div>

      <UploadPhotoModal open={uploadOpen} onOpenChange={setUploadOpen} tripId={tripId} onUploaded={handleUploaded} />

      {viewerIndex !== null && (
        <PhotoViewer
          images={images}
          index={viewerIndex}
          onIndexChange={setViewerIndex}
          onClose={() => setViewerIndex(null)}
          onDelete={(img) => setDeleteTarget(img)}
          onCaptionSave={saveCaption}
          canManage={viewerIndex !== null ? canManage(images[viewerIndex]) : false}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription>This can't be undone. The photo will be removed for everyone on the trip.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
