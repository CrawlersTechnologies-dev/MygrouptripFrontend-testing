import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, Image as ImageIcon, X, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024;

export default function UploadPhotoModal({ open, onOpenChange, tripId, onUploaded }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const inputRef = useRef(null);

  const reset = () => {
    setFile(null);
    setPreview(null);
    setCaption("");
    setProgress(0);
    setStatus("idle");
    setErrorMsg("");
  };

  const close = () => {
    onOpenChange(false);
    setTimeout(reset, 200); // let the dialog close-animation finish first
  };

  const validate = (f) => {
    if (!ALLOWED_TYPES.includes(f.type)) return "Only JPG, PNG, or WebP images are allowed";
    if (f.size > MAX_SIZE) return "Image must be 10MB or smaller";
    return null;
  };

  const pickFile = (f) => {
    if (!f) return;
    const err = validate(f);
    if (err) {
      setStatus("error");
      setErrorMsg(err);
      return;
    }
    setStatus("idle");
    setErrorMsg("");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    pickFile(f);
  };

  const upload = async () => {
    if (!file) return;
    setStatus("uploading");
    setProgress(0);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("caption", caption);
      const { data } = await api.post(`/trips/${tripId}/gallery/upload`, formData, {
        // Let the browser set the multipart boundary itself.
        headers: { "Content-Type": undefined },
        onUploadProgress: (evt) => {
          if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      setStatus("success");
      toast.success("Photo added to gallery");
      onUploaded?.(data);
      setTimeout(close, 900);
    } catch (err) {
      setStatus("error");
      setErrorMsg(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md rounded-2xl" data-testid="upload-photo-modal">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight">Add a memory</DialogTitle>
        </DialogHeader>

        {!preview ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/40 hover:bg-muted/60"
            }`}
            data-testid="upload-dropzone"
          >
            <UploadCloud className="w-9 h-9 mx-auto text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">
              <span className="hidden sm:inline">Drag & drop a photo here, or </span>
              <span className="text-primary underline">browse files</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">JPG, PNG or WebP · up to 10MB</p>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
              data-testid="upload-file-input"
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden bg-muted aspect-[4/3]">
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              {status === "idle" && (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                  }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"
                  aria-label="Remove photo"
                  data-testid="upload-remove-preview-btn"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {status === "success" && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <CheckCircle2 className="w-12 h-12 text-white" />
                </div>
              )}
            </div>

            <Input
              placeholder="Add a caption (optional)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={status === "uploading" || status === "success"}
              maxLength={280}
              className="h-11"
              data-testid="upload-caption-input"
            />

            {status === "uploading" && (
              <div className="space-y-1">
                <Progress value={progress} />
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Uploading… {progress}%
                </div>
              </div>
            )}

            {status === "error" && errorMsg && (
              <div className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {errorMsg}
              </div>
            )}

            <div className="flex gap-2 justify-end pt-1">
              <Button variant="outline" onClick={close} disabled={status === "uploading"}>
                Cancel
              </Button>
              <Button
                onClick={upload}
                disabled={status === "uploading" || status === "success"}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                data-testid="upload-submit-btn"
              >
                {status === "uploading" ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading…
                  </>
                ) : status === "success" ? (
                  "Uploaded!"
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4 mr-2" /> Upload
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {status === "error" && !preview && errorMsg && (
          <div className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errorMsg}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
