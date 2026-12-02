import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Images, Search, Camera, ArrowRight, X, ArrowUpDown, Sparkles, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import GalleryCardSkeleton from "@/components/gallery/GalleryCardSkeleton";

const fmtDate = (iso) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return null;
  }
};

export default function Gallery() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all"); // 'all' | 'has_photos' | 'empty'
  const [sortBy, setSortBy] = useState("latest"); // 'latest' | 'most' | 'name'

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/gallery/summary");
        setTrips(data || []);
      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalPhotos = useMemo(
    () => trips.reduce((sum, t) => sum + (t.photo_count || 0), 0),
    [trips]
  );

  const withPhotosCount = useMemo(
    () => trips.filter((t) => (t.photo_count || 0) > 0).length,
    [trips]
  );

  const emptyCount = useMemo(
    () => trips.filter((t) => (t.photo_count || 0) === 0).length,
    [trips]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...trips];

    // 1. Search filter
    if (q) {
      list = list.filter(
        (t) =>
          (t.name || "").toLowerCase().includes(q) ||
          (t.destination || "").toLowerCase().includes(q)
      );
    }

    // 2. Status filter
    if (selectedFilter === "has_photos") {
      list = list.filter((t) => (t.photo_count || 0) > 0);
    } else if (selectedFilter === "empty") {
      list = list.filter((t) => (t.photo_count || 0) === 0);
    }

    // 3. Sort
    list.sort((a, b) => {
      if (sortBy === "latest") {
        const dateA = a.latest_upload_at ? new Date(a.latest_upload_at).getTime() : 0;
        const dateB = b.latest_upload_at ? new Date(b.latest_upload_at).getTime() : 0;
        return dateB - dateA;
      }
      if (sortBy === "most") {
        return (b.photo_count || 0) - (a.photo_count || 0);
      }
      if (sortBy === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }
      return 0;
    });

    return list;
  }, [trips, query, selectedFilter, sortBy]);

  const clearFilters = () => {
    setQuery("");
    setSelectedFilter("all");
    setSortBy("latest");
  };

  return (
    <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-6" data-testid="gallery-home-page">
      {/* Hero */}
      <div className="rounded-2xl bg-card border border-border text-foreground p-8 sm:p-10 flex flex-wrap items-center justify-between gap-6 shadow-xs">
        <div>
          <div className="uppercase-label text-primary font-bold text-xs tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Shared Memories
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tighter mt-1">Memories</h1>
          <p className="text-muted-foreground mt-2 max-w-lg text-sm sm:text-base">
            Relive your global adventures with your favorite people through every shared snapshot.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-muted/40 border border-border rounded-2xl px-6 py-4">
          <div className="text-center">
            <div className="font-display text-2xl font-black text-foreground">{trips.length}</div>
            <div className="text-xs font-semibold text-muted-foreground uppercase">Albums</div>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="text-center">
            <div className="font-display text-2xl font-black text-primary">{totalPhotos}</div>
            <div className="text-xs font-semibold text-muted-foreground uppercase">Photos</div>
          </div>
        </div>
      </div>

      {/* Controls Bar: Search + Sort */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search memories by trip or destination…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 pl-10 pr-9 rounded-xl bg-card border-border shadow-none"
            data-testid="gallery-search-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              data-testid="gallery-search-clear"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 h-11">
          <ArrowUpDown className="w-4 h-4 text-primary shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
            data-testid="gallery-sort-select"
          >
            <option value="latest">Latest Uploads</option>
            <option value="most">Most Photos</option>
            <option value="name">Trip Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2" data-testid="gallery-filter-chips">
        <button
          type="button"
          onClick={() => setSelectedFilter("all")}
          data-testid="gallery-filter-all"
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${selectedFilter === "all"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-card border border-border text-foreground hover:bg-muted"
            }`}
        >
          <Images className="w-3.5 h-3.5" /> All Albums ({trips.length})
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter("has_photos")}
          data-testid="gallery-filter-has-photos"
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${selectedFilter === "has_photos"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-card border border-border text-foreground hover:bg-muted"
            }`}
        >
          <ImageIcon className="w-3.5 h-3.5" /> With Photos ({withPhotosCount})
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter("empty")}
          data-testid="gallery-filter-empty"
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${selectedFilter === "empty"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-card border border-border text-foreground hover:bg-muted"
            }`}
        >
          <Camera className="w-3.5 h-3.5" /> Needs Photos ({emptyCount})
        </button>
      </div>

      {/* Gallery Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
        {loading &&
          Array.from({ length: 6 }).map((_, i) => (
            <GalleryCardSkeleton key={i} />
          ))}

        {!loading && filtered.length === 0 && (
          <Card className="col-span-full p-12 border-dashed border-2 border-border text-center bg-card rounded-2xl">
            <Camera className="w-12 h-12 text-muted-foreground mx-auto" />
            <div className="font-display text-2xl font-bold tracking-tight mt-4">
              {trips.length === 0 ? "No memories yet" : "No albums match your filter"}
            </div>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto text-sm">
              {trips.length === 0
                ? "Photos uploaded during your group trips will automatically appear here."
                : "Try adjusting your search term, sort order, or filter chips."}
            </p>
            {(query || selectedFilter !== "all" || sortBy !== "latest") && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold px-4 py-2 text-xs"
                data-testid="gallery-clear-filters-btn"
              >
                Reset Filters
              </button>
            )}
          </Card>
        )}

        {!loading &&
          filtered.map((t) => (
            <Link
              href={`/user/gallery/${t.trip_id}`}
              key={t.trip_id}
              data-testid={`gallery-trip-card-${t.trip_id}`}
              className="h-full"
            >
              <Card className="overflow-hidden border-border h-full hover:border-primary/60 transition-all group rounded-2xl bg-card shadow-xs hover:shadow-md flex flex-col">
                <div className="relative h-44 bg-muted overflow-hidden shrink-0">
                  {t.cover_url ? (
                    <img
                      src={t.cover_url}
                      alt={t.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-muted/40 gap-2">
                      <Camera className="w-8 h-8 text-muted-foreground/60" />
                      <span className="text-[11px] font-semibold text-muted-foreground">No photos yet</span>
                    </div>
                  )}
                  {t.destination && (
                    <span className="absolute top-3 left-3 rounded-full bg-background/80 backdrop-blur-md text-foreground border border-border/50 text-xs font-semibold px-3 py-1 truncate max-w-[70%] shadow-sm">
                      {t.destination}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 backdrop-blur-md text-foreground border border-border/50 text-xs font-bold px-3 py-1 shadow-sm">
                    <Images className="w-3.5 h-3.5 text-primary" /> {t.photo_count || 0}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight truncate group-hover:text-primary transition-colors">
                      {t.name}
                    </h3>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {t.latest_upload_at ? `Updated ${fmtDate(t.latest_upload_at)}` : "Waiting for photos"}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs font-bold text-primary">
                    <span>View album</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
      </div>
    </div>
  );
}
