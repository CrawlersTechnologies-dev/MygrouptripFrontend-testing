import React, { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { HardDrive, RefreshCw, Trash2, Loader2, ImageOff, CheckCircle2, Clock, Link2, Lock } from "lucide-react";

const PAGE_SIZE = 48;
const DELETE_BATCH = 500;

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function StatCard({ icon: Icon, label, value, tone = "text-foreground" }) {
  return (
    <Card className="p-4 border-border bg-card shadow-xs">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      <div className={`mt-1 text-2xl font-black font-display ${tone}`}>{value}</div>
    </Card>
  );
}

export default function AdminStorage() {
  const [folders, setFolders] = useState([]);
  const [folder, setFolder] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [report, setReport] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [visible, setVisible] = useState(PAGE_SIZE);

  const images = report?.images || [];
  const shown = useMemo(() => images.slice(0, visible), [images, visible]);
  const selectedBytes = useMemo(
    () => images.filter((i) => selected.has(i.key)).reduce((sum, i) => sum + i.size, 0),
    [images, selected],
  );
  const activeFolder = folders.find((f) => f.id === folder);

  useEffect(() => {
    api
      .get("/admin/storage/folders")
      .then((res) => {
        const list = res.data?.folders || [];
        setFolders(list);
        setFolder((current) => current || list.find((f) => f.available)?.id || "");
      })
      .catch((err) => toast.error(formatApiError(err)));
  }, []);

  const fetchReport = async (target = folder) => {
    if (!target) return;
    setLoading(true);
    setReport(null);
    setSelected(new Set());
    setVisible(PAGE_SIZE);
    try {
      const res = await api.get("/admin/storage/unlinked", { params: { folder: target } });
      setReport(res.data);
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(folder);
  }, [folder]);

  const toggle = (key) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allSelected = images.length > 0 && selected.size === images.length;
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(images.map((i) => i.key)));

  const handleDelete = async () => {
    const keys = [...selected];
    if (keys.length === 0) return;
    if (!window.confirm(`Permanently delete ${keys.length} unlinked image(s) (${formatBytes(selectedBytes)}) from "${activeFolder?.label || folder}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      let deleted = 0;
      let skipped = 0;
      for (let i = 0; i < keys.length; i += DELETE_BATCH) {
        const res = await api.post("/admin/storage/unlinked/delete", { folder, keys: keys.slice(i, i + DELETE_BATCH) });
        deleted += res.data?.deleted?.length || 0;
        skipped += res.data?.skipped?.length || 0;
      }
      toast.success(`Deleted ${deleted} image(s)${skipped ? `, skipped ${skipped} that are linked again or changed` : ""}.`);
      await fetchReport();
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground flex items-center gap-2">
            <HardDrive className="w-6 h-6 text-primary" /> Storage Cleanup
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Images in storage that nothing in the database links to anymore. Uploads from the last 24 hours are never listed.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchReport()} disabled={!folder || loading || deleting} className="rounded-xl text-xs gap-1 font-bold">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Rescan
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={selected.size === 0 || deleting}
            className="rounded-xl text-xs gap-1 font-bold"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete selected ({selected.size})
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Storage folder">
        {folders.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={folder === f.id}
            disabled={!f.available || deleting}
            onClick={() => setFolder(f.id)}
            title={f.available ? `${f.id}/` : "Storage for this folder is not configured"}
            className={`text-xs px-3 py-1.5 rounded-xl border font-bold transition-all flex items-center gap-1 disabled:opacity-40 ${folder === f.id
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-background border-border text-muted-foreground hover:bg-muted"
              }`}
          >
            {f.private && <Lock className="w-3 h-3" />}
            {f.label}
          </button>
        ))}
      </div>

      {report && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard icon={HardDrive} label="Images in folder" value={report.total_images} />
          <StatCard icon={Link2} label="Linked" value={report.linked} tone="text-emerald-600 dark:text-emerald-400" />
          <StatCard icon={ImageOff} label="Unlinked" value={`${report.unlinked_count} · ${formatBytes(report.unlinked_bytes)}`} tone="text-destructive" />
          <StatCard icon={Clock} label="Recent (skipped)" value={report.recent_skipped} tone="text-amber-600 dark:text-amber-400" />
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          <p>Scanning {activeFolder?.label || "folder"}…</p>
        </div>
      ) : report && !report.available ? (
        <Card className="p-8 text-center text-xs text-muted-foreground border-dashed">
          <p className="font-bold text-foreground">Storage for this folder is not configured on this server.</p>
        </Card>
      ) : report && images.length === 0 ? (
        <Card className="p-8 text-center text-xs text-muted-foreground space-y-2 border-dashed">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="font-bold text-foreground">No unlinked images</p>
          <p className="text-[11px]">Every image in {activeFolder?.label || "this folder"} is still in use.</p>
        </Card>
      ) : report ? (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer w-fit">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="w-4 h-4 accent-primary" />
            Select all {images.length}
            {selected.size > 0 && <span className="text-muted-foreground font-medium">· {formatBytes(selectedBytes)} selected</span>}
          </label>
          {report.truncated && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Showing the newest {images.length} of {report.unlinked_count}. Delete these, then rescan to see the rest.
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {shown.map((img) => {
              const isSelected = selected.has(img.key);
              return (
                <button
                  key={img.key}
                  type="button"
                  onClick={() => toggle(img.key)}
                  title={img.key}
                  className={`text-left rounded-2xl border overflow-hidden bg-card transition-all ${isSelected ? "border-destructive ring-2 ring-destructive/40" : "border-border hover:border-primary/50"}`}
                >
                  <div className="relative aspect-square bg-muted">
                    <img src={img.url} alt="" loading="lazy" className="w-full h-full object-cover" />
                    <input
                      type="checkbox"
                      readOnly
                      checked={isSelected}
                      className="absolute top-2 left-2 w-4 h-4 accent-destructive pointer-events-none"
                    />
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="text-[10px] font-mono text-foreground truncate">{img.key.split("/").pop()}</div>
                    <div className="text-[10px] text-muted-foreground truncate">Owner: {img.owner_id}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {formatBytes(img.size)}
                      {img.last_modified ? ` · ${new Date(img.last_modified).toLocaleDateString()}` : ""}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {visible < images.length && (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)} className="rounded-xl text-xs font-bold">
                Show more ({images.length - visible} left)
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
