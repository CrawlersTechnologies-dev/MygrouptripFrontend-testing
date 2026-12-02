import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { Building2 } from "lucide-react";
import { ListingHeader, ListingSearch } from "@/components/listing/ListingKit";
import { Button } from "@/components/ui/button";
import { useTourOperators } from "@/hooks/marketplace/useTourOperators";
import { OperatorDirectoryCard } from "@/components/marketplace/operators/OperatorDirectoryCard";
import OperatorCardSkeleton from "@/components/common/OperatorCardSkeleton";

import { generateCollectionSchema } from "@/lib/seo/schemaGenerators";


/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags the server already emitted in the initial HTML
 * — so the server route has to switch it off. The default keeps the original
 * behaviour for any remaining SPA caller.
 */
export const TourOperatorsDirectory: React.FC<{ withSEO?: boolean }> = ({ withSEO = true }) => {
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const { operators, loading } = useTourOperators();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const filteredOperators = operators.filter((op) => {
    const matchSearch =
      !searchQuery ||
      op.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.location?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchLocation =
      selectedLocation === "all" ||
      op.location?.toLowerCase().includes(selectedLocation.toLowerCase());

    return matchSearch && matchLocation && (!verifiedOnly || op.is_verified);
  });

  const directorySchema = generateCollectionSchema({
    title: "Tour Operators & Travel Agencies Directory",
    description: "Browse registered tour operators and travel agencies on MyGroupTrip.",
    canonicalPath: "/tour-operators",
    breadcrumbItems: [
      { name: "Home", url: "/" },
      { name: "Tour Operators", url: "/tour-operators" },
    ],
    items: filteredOperators.slice(0, 20).map((op) => ({
      name: op.name,
      url: `/tour-operators/${op.slug || op.id}`,
    })),
  });

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {withSEO && (
        <SEOHead
          title="Tour Operators & Travel Agencies Directory | MyGroupTrip"
          description="Browse registered tour operators and travel agencies. Explore curated group departures, compare itineraries, and connect directly with organizers on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/tour-operators"
          noindex={Boolean(searchQuery)}
          schema={directorySchema}
        />
      )}

      <ListingHeader
        crumbs={[{ label: "Home", to: "/" }, { label: "Tour operators" }]}
        title="Tour operators"
        subtitle="Travel companies and organisers who run group departures on MyGroupTrip. Verified operators have had their business documents checked."
      >
        <ListingSearch
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by operator name or city"
          extra={
            <button type="button" aria-pressed={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)} className={`h-12 shrink-0 rounded-2xl px-4 text-sm font-bold transition-colors ${verifiedOnly ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}>
              Verified only
            </button>
          }
        />
      </ListingHeader>

      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold text-slate-600" aria-live="polite">{loading ? "Loading operators…" : <><strong className="text-slate-900">{filteredOperators.length}</strong> {filteredOperators.length === 1 ? "operator" : "operators"}</>}</p>
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => <OperatorCardSkeleton key={i} />)}
          </div>
        ) : filteredOperators.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Building2 className="h-9 w-9 text-slate-400" aria-hidden="true" />
            <p className="text-lg font-extrabold text-slate-900">No tour operators found</p>
            <p className="max-w-md text-slate-600">Try another name or city, or clear the filters.</p>
            {(searchQuery || verifiedOnly) && (
              <Button onClick={() => { setSearchQuery(""); setVerifiedOnly(false); }} className="rounded-xl">Clear filters</Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredOperators.map((op) => <OperatorDirectoryCard key={op.id} operator={op} />)}
          </div>
        )}
      </main>
    </div>
  );
};

export default TourOperatorsDirectory;
