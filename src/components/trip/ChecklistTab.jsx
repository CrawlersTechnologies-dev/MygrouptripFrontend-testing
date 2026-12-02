import { useEffect, useState, useCallback, useMemo } from "react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ListChecks, Plus, Trash2, Check, LayoutTemplate, Loader2, Sparkles,
  FileText, Shirt, Utensils, Compass, ShieldAlert, Car, PartyPopper,
  CheckCircle2, Search, ChevronRight, AlertCircle, X, Layers, Lock, History,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORY_META = {
  general: { label: "General", icon: CheckCircle2, bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-700 dark:text-slate-300", border: "border-slate-200 dark:border-slate-700" },
  essentials: { label: "Essentials", icon: Sparkles, bg: "bg-emerald-50 dark:bg-emerald-950/50", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-800" },
  documents: { label: "Documents", icon: FileText, bg: "bg-blue-50 dark:bg-blue-950/50", text: "text-blue-700 dark:text-blue-300", border: "border-blue-200 dark:border-blue-800" },
  clothing: { label: "Clothing", icon: Shirt, bg: "bg-purple-50 dark:bg-purple-950/50", text: "text-purple-700 dark:text-purple-300", border: "border-purple-200 dark:border-purple-800" },
  food: { label: "Food & Snacks", icon: Utensils, bg: "bg-amber-50 dark:bg-amber-950/50", text: "text-amber-700 dark:text-amber-300", border: "border-amber-200 dark:border-amber-800" },
  gear: { label: "Gear & Tech", icon: Compass, bg: "bg-cyan-50 dark:bg-cyan-950/50", text: "text-cyan-700 dark:text-cyan-300", border: "border-cyan-200 dark:border-cyan-800" },
  safety: { label: "Safety & Meds", icon: ShieldAlert, bg: "bg-rose-50 dark:bg-rose-950/50", text: "text-rose-700 dark:text-rose-300", border: "border-rose-200 dark:border-rose-800" },
  vehicle: { label: "Vehicle", icon: Car, bg: "bg-indigo-50 dark:bg-indigo-950/50", text: "text-indigo-700 dark:text-indigo-300", border: "border-indigo-200 dark:border-indigo-800" },
  fun: { label: "Fun & Games", icon: PartyPopper, bg: "bg-pink-50 dark:bg-pink-950/50", text: "text-pink-700 dark:text-pink-300", border: "border-pink-200 dark:border-pink-800" },
};

const CATEGORIES = Object.keys(CATEGORY_META);

const normalizeCat = (c) => (c || "general").toLowerCase().trim();

export default function ChecklistTab({ trip, members, currentUserId: propUserId }) {
  const { user } = useAuth();
  const currentUserId = propUserId || user?.user_id || user?.id || user?._id || null;

  const tripId = trip?.db_trip_id || trip?.trip_id;
  const isLeader = trip?.leader_id === currentUserId || trip?.creator_type === "PROFESSIONAL";

  const rawStatus = (trip?.status || trip?.trip_status || "").trim().toLowerCase();
  const isCompleted = rawStatus === "completed" || trip?.is_completed === true;
  const isArchived = rawStatus === "archived" || rawStatus === "cancelled";
  const isReadOnly = isCompleted || isArchived;

  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all"); // 'all' | categoryKey
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'pending' | 'done'
  const [searchQuery, setSearchQuery] = useState("");
  const [tplOpen, setTplOpen] = useState(false);
  const [templates, setTemplates] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/checklist`, { params: { _t: Date.now() } });
      setItems(data || []);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    } finally {
      setLoadingInitial(false);
    }
  }, [tripId]);

  useEffect(() => {
    if (tripId) refresh();
  }, [tripId, refresh]);

  // Real-time updates via WS events forwarded by useLiveTrackingSocket
  useEffect(() => {
    const handleChecklistEvent = (ev) => {
      const data = ev.detail;
      if (!data) {
        refresh();
        return;
      }
      if (ev.type === "mgt:checklist_created") {
        setItems((prev) => [data, ...prev.filter((it) => it.item_id !== data.item_id)]);
      } else if (ev.type === "mgt:checklist_updated") {
        setItems((prev) => prev.map((it) => (it.item_id === data.item_id ? data : it)));
      } else if (ev.type === "mgt:checklist_deleted") {
        const delId = data.item_id || data;
        setItems((prev) => prev.filter((it) => it.item_id !== delId));
      }
    };

    const evs = ["mgt:checklist_created", "mgt:checklist_updated", "mgt:checklist_deleted"];
    evs.forEach((ev) => window.addEventListener(ev, handleChecklistEvent));
    return () => evs.forEach((ev) => window.removeEventListener(ev, handleChecklistEvent));
  }, [refresh]);

  const [applyingName, setApplyingName] = useState(null);
  const [addError, setAddError] = useState("");

  const handleCategorySelect = (catKey) => {
    if (catKey === "all") {
      setSelectedCategory("all");
    } else {
      // Toggle category selection
      setSelectedCategory((prev) => (prev === catKey ? "all" : catKey));
    }
  };

  const add = async () => {
    if (!title.trim()) {
      setAddError("Please enter an item name");
      return;
    }
    setAddError("");
    setBusy(true);
    const catToSave = selectedCategory !== "all" ? selectedCategory : "general";
    try {
      const { data } = await api.post(`/trips/${tripId}/checklist`, { title: title.trim(), category: catToSave });
      setTitle("");
      toast.success("Item added to checklist");
      if (data && data.item_id) {
        setItems((prev) => [data, ...prev.filter((it) => it.item_id !== data.item_id)]);
      }
    } catch (e) {
      setAddError(formatApiError(e?.response?.data?.detail) || e.message || "Failed to add item");
    } finally {
      setBusy(false);
    }
  };

  const [togglingIds, setTogglingIds] = useState({});
  const [deletingIds, setDeletingIds] = useState({});

  const toggle = async (item, done) => {
    const uid = currentUserId;
    if (!uid) {
      toast.error("Please sign in to pack items");
      return;
    }

    setTogglingIds((prev) => ({ ...prev, [item.item_id]: true }));
    // 0ms instant optimistic toggle
    setItems((prev) =>
      prev.map((it) => {
        if (it.item_id !== item.item_id) return it;
        const currentComps = it.completions || [];
        const nextComps = done
          ? Array.from(new Set([...currentComps, uid]))
          : currentComps.filter((id) => id !== uid);
        return { ...it, completions: nextComps };
      })
    );

    try {
      const { data } = await api.post(`/trips/${tripId}/checklist/toggle/${item.item_id}`, { done });
      if (data && data.item_id) {
        setItems((prev) => prev.map((it) => (it.item_id === item.item_id ? data : it)));
      }
    } catch (e) {
      // Revert on error
      setItems((prev) =>
        prev.map((it) => {
          if (it.item_id !== item.item_id) return it;
          const currentComps = it.completions || [];
          const revertComps = !done
            ? Array.from(new Set([...currentComps, uid]))
            : currentComps.filter((id) => id !== uid);
          return { ...it, completions: revertComps };
        })
      );
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    } finally {
      setTogglingIds((prev) => ({ ...prev, [item.item_id]: false }));
    }
  };

  const remove = async (id) => {
    setDeletingIds((prev) => ({ ...prev, [id]: true }));
    // 0ms instant optimistic delete
    setItems((prev) => prev.filter((it) => it.item_id !== id));
    try {
      await api.delete(`/trips/${tripId}/checklist/${id}`);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
      refresh();
    } finally {
      setDeletingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const loadTemplates = async () => {
    if (!templates) {
      try {
        const { data } = await api.get(`/checklist/templates`);
        setTemplates(data);
      } catch (e) {
        toast.error(formatApiError(e?.response?.data?.detail) || e.message);
      }
    }
    setTplOpen(true);
  };

  const applyTemplate = async (name) => {
    setApplyingName(name);
    try {
      const { data } = await api.post(`/trips/${tripId}/checklist/apply-template`, { template: name });
      setTplOpen(false);
      toast.success(`Applied ${name.replace("_", " ")} template items!`);
      if (Array.isArray(data)) {
        setItems((prev) => {
          const newIds = new Set(data.map((d) => d.item_id));
          return [...data, ...prev.filter((it) => !newIds.has(it.item_id))];
        });
      }
      refresh();
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    } finally {
      setApplyingName(null);
    }
  };

  const memberCount = (members || []).length || 1;
  const myDoneCount = items.filter((it) => (it.completions || []).includes(currentUserId)).length;
  const totalCount = items.length;
  const progressPct = totalCount > 0 ? Math.round((myDoneCount / totalCount) * 100) : 0;

  // Counts per category
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const it of items) {
      const c = normalizeCat(it.category);
      counts[c] = (counts[c] || 0) + 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const isDone = (it.completions || []).includes(currentUserId);
      if (statusFilter === "done" && !isDone) return false;
      if (statusFilter === "pending" && isDone) return false;

      // Filter by category (case-insensitive)
      if (selectedCategory !== "all") {
        if (normalizeCat(it.category) !== normalizeCat(selectedCategory)) return false;
      }

      // Search keyword filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = it.title.toLowerCase().includes(q);
        const matchesCat = (it.category || "").toLowerCase().includes(q);
        return matchesTitle || matchesCat;
      }
      return true;
    });
  }, [items, statusFilter, selectedCategory, searchQuery, currentUserId]);

  return (
    <div className="space-y-4 max-w-4xl mx-auto pb-24" data-testid="checklist-tab">
      {/* ─── 1. Compact Progress & Templates Bar ──────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground font-display">
                {myDoneCount} of {totalCount} completed
              </span>
              <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-0 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {progressPct}% Ready
              </Badge>
            </div>
            <span className="text-muted-foreground text-xs font-medium">
              {totalCount - myDoneCount} pending
            </span>
          </div>

          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {isArchived ? (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-0 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-2xs">
            <History className="w-3.5 h-3.5" /> Historical Record
          </Badge>
        ) : isCompleted ? (
          <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-0 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-2xs">
            <Lock className="w-3.5 h-3.5" /> View Only
          </Badge>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={loadTemplates}
            className="rounded-xl font-bold text-xs h-9 px-3.5 border-border text-foreground hover:bg-secondary flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0 self-end sm:self-auto"
            data-testid="checklist-template-btn"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-primary" />
            <span>Templates</span>
          </Button>
        )}
      </div>

      {/* ─── 2. Interactive Add Item Card (Active) OR Category Filter Bar (View-Only) ── */}
      {!isReadOnly ? (
        <Card className="p-4 sm:p-5 rounded-3xl border border-border/80 bg-card shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <Input
              placeholder={`Add an item to ${selectedCategory !== "all" ? CATEGORY_META[selectedCategory]?.label : "checklist"}... (e.g. ID Proof, Power bank)`}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (addError) setAddError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && add()}
              data-testid="checklist-input"
              className="h-10 rounded-xl text-xs sm:text-sm px-3.5 bg-background border-border flex-1"
            />

            <Button
              onClick={add}
              disabled={busy || !title.trim()}
              className="h-10 px-4 rounded-xl font-bold text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5 shrink-0 cursor-pointer"
              data-testid="checklist-add-btn"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>Add Item</span>
            </Button>
          </div>

          {addError && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive px-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{addError}</span>
            </div>
          )}

          {/* Category Chips: Click to filter items AND select active category for adding */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <button
              type="button"
              onClick={() => handleCategorySelect("all")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${selectedCategory === "all"
                ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                : "bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted"
                }`}
            >
              <Layers className="w-3 h-3" />
              <span>All ({totalCount})</span>
            </button>

            {CATEGORIES.map((catKey) => {
              const meta = CATEGORY_META[catKey];
              const Icon = meta.icon;
              const isSelected = selectedCategory === catKey;
              const count = categoryCounts[catKey] || 0;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => handleCategorySelect(catKey)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${isSelected
                    ? `${meta.bg} ${meta.text} ${meta.border} shadow-2xs ring-2 ring-primary`
                    : "bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted"
                    }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{meta.label}</span>
                  {count > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? "bg-primary/20 text-foreground" : "bg-muted text-muted-foreground"}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      ) : (
        /* View-only Category Filters */
        <div className="flex items-center gap-1.5 flex-wrap p-2.5 rounded-2xl bg-card border border-border/70 shadow-2xs">
          <button
            type="button"
            onClick={() => handleCategorySelect("all")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${selectedCategory === "all"
              ? "bg-primary text-primary-foreground border-primary shadow-2xs"
              : "bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted"
              }`}
          >
            <Layers className="w-3 h-3" />
            <span>All ({totalCount})</span>
          </button>

          {CATEGORIES.map((catKey) => {
            const meta = CATEGORY_META[catKey];
            const Icon = meta.icon;
            const isSelected = selectedCategory === catKey;
            const count = categoryCounts[catKey] || 0;
            return (
              <button
                key={catKey}
                type="button"
                onClick={() => handleCategorySelect(catKey)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${isSelected
                  ? `${meta.bg} ${meta.text} ${meta.border} shadow-2xs ring-2 ring-primary`
                  : "bg-muted/40 text-muted-foreground border-border/60 hover:bg-muted"
                  }`}
              >
                <Icon className="w-3 h-3" />
                <span>{meta.label}</span>
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? "bg-primary/20 text-foreground" : "bg-muted text-muted-foreground"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* ─── 3. Filter Bar & Search ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Segmented Tabs */}
        <div className="inline-flex p-1 bg-muted/70 rounded-2xl border border-border/80 shrink-0">
          {[
            { id: "all", label: `All (${totalCount})` },
            { id: "pending", label: `Pending (${totalCount - myDoneCount})` },
            { id: "done", label: `Completed (${myDoneCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${statusFilter === tab.id
                ? "bg-card text-foreground shadow-2xs border border-border/60"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Spacious Search Bar */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search items by name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-9 pr-8 text-xs rounded-xl bg-card border-border w-full shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ─── 4. Items List Showcase ──────────────────────────────────── */}
      <div className="space-y-2">
        {loadingInitial ? (
          <Card className="p-8 text-center rounded-3xl border border-border bg-card">
            <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
            <p className="text-xs text-muted-foreground font-medium">Loading checklist...</p>
          </Card>
        ) : filteredItems.length === 0 ? (
          <Card className="p-8 sm:p-12 text-center rounded-3xl border border-dashed border-border bg-card/60 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted/80 flex items-center justify-center mx-auto text-muted-foreground">
              <ListChecks className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="font-display font-bold text-sm sm:text-base text-foreground">
                {searchQuery || statusFilter !== "all" || selectedCategory !== "all"
                  ? "No matching checklist items"
                  : "Checklist is empty"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {searchQuery || statusFilter !== "all" || selectedCategory !== "all"
                  ? "Try clicking 'All' or adjusting your search keywords."
                  : "Add custom packing items above or import a ready-made trip template."}
              </p>
            </div>
            {selectedCategory !== "all" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="rounded-xl font-bold text-xs h-9 px-4 gap-1.5"
              >
                <span>View All Categories</span>
              </Button>
            )}
            {items.length === 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={loadTemplates}
                className="rounded-xl font-bold text-xs h-9 px-4 gap-1.5"
              >
                <LayoutTemplate className="w-4 h-4 text-primary" />
                <span>Browse Packing Templates</span>
              </Button>
            )}
          </Card>
        ) : (
          filteredItems.map((it) => {
            const comps = it.completions || [];
            const doneByMe = comps.includes(currentUserId);
            const isToggling = Boolean(togglingIds[it.item_id]);
            const canDelete = !isReadOnly && (it.created_by === currentUserId || isLeader);
            const metaKey = normalizeCat(it.category);
            const meta = CATEGORY_META[metaKey] || CATEGORY_META.general;
            const CategoryIcon = meta.icon;

            return (
              <Card
                key={it.item_id}
                className={`p-3.5 rounded-2xl border transition-all duration-200 flex items-center gap-3.5 group ${doneByMe
                  ? "bg-muted/30 border-border/50 opacity-80"
                  : "bg-card border-border hover:border-primary/30 hover:shadow-2xs"
                  }`}
                data-testid={`checklist-row-${it.item_id}`}
              >
                {/* Custom Checkbox Button */}
                <button
                  type="button"
                  onClick={() => !isReadOnly && toggle(it, !doneByMe)}
                  disabled={isReadOnly || isToggling}
                  aria-label={doneByMe ? "Mark as pending" : "Mark as completed"}
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${isReadOnly
                    ? "cursor-default opacity-85 " + (doneByMe ? "bg-emerald-600 border-emerald-600 text-white" : "border-muted-foreground/30")
                    : isToggling
                      ? "border-primary/60 bg-primary/10 cursor-wait"
                      : doneByMe
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-2xs cursor-pointer ring-4 ring-emerald-500/20"
                        : "border-muted-foreground/40 hover:border-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                    }`}
                  data-testid={`checklist-toggle-${it.item_id}`}
                >
                  {isToggling ? (
                    <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                  ) : doneByMe ? (
                    <Check className="w-3.5 h-3.5 text-white animate-in zoom-in-50 duration-200" strokeWidth={3} />
                  ) : null}
                </button>

                {/* Item Details */}
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-sm font-semibold transition-all ${doneByMe
                      ? "line-through text-muted-foreground font-normal"
                      : "text-foreground"
                      }`}
                  >
                    {it.title}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                    <span>Added by {it.created_by_name || "Member"}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      {comps.length} of {memberCount} packed
                    </span>
                  </div>
                </div>

                {/* Category Badge (Clicking sets category filter) */}
                <button
                  type="button"
                  onClick={() => handleCategorySelect(metaKey)}
                  className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${meta.bg} ${meta.text} ${meta.border} hover:opacity-80 shrink-0`}
                >
                  <CategoryIcon className="w-3 h-3" />
                  <span>{meta.label}</span>
                </button>

                {/* Delete Action (In-place loading indicator) */}
                {canDelete && (
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={Boolean(deletingIds[it.item_id])}
                    onClick={() => remove(it.item_id)}
                    aria-label="Delete item"
                    className="h-8 w-8 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {deletingIds[it.item_id] ? (
                      <Loader2 className="w-3.5 h-3.5 text-destructive animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* ─── 5. Packing Templates Dialog Modal ──────────────────────── */}
      <Dialog open={tplOpen} onOpenChange={setTplOpen}>
        <DialogContent className="bg-card border-border max-w-lg rounded-3xl p-0 overflow-hidden shadow-2xl">
          {applyingName && (
            <div className="w-full h-1.5 bg-primary/20 overflow-hidden">
              <div className="h-full bg-primary animate-pulse w-full" />
            </div>
          )}

          <div className="p-6 space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between text-lg font-black font-display">
                <span>Trip Packing Templates</span>
                {applyingName && (
                  <span className="text-xs font-normal text-muted-foreground flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    Applying items...
                  </span>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Quickly add ready-made essentials and checklists tailored to your trip type.
              </DialogDescription>
            </DialogHeader>

            {!templates ? (
              <div className="py-12 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Loading templates...</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1 scroll-thin">
                {Object.entries(templates).map(([name, list]) => {
                  const isApplyingThis = applyingName === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => applyTemplate(name)}
                      disabled={Boolean(applyingName)}
                      className={`w-full text-left rounded-2xl border p-4 transition-all flex items-center justify-between gap-3 group cursor-pointer ${isApplyingThis
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border hover:border-primary/40 hover:bg-muted/40"
                        } ${applyingName && !isApplyingThis ? "opacity-50 cursor-not-allowed" : ""}`}
                      data-testid={`checklist-template-${name}`}
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="font-bold font-display capitalize text-sm text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                          <span>{name.replace("_", " ")}</span>
                        </div>
                        <div className="text-xs text-muted-foreground font-medium">
                          {list.length} pre-configured items ({list.slice(0, 3).map((l) => l.title || l).join(", ")}...)
                        </div>
                      </div>

                      {isApplyingThis ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                      ) : (
                        <div className="text-xs font-bold text-primary flex items-center gap-1 group-hover:translate-x-0.5 transition-transform shrink-0">
                          <span>Apply</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
