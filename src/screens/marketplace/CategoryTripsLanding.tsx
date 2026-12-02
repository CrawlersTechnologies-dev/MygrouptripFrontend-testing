import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { Compass, HelpCircle, ChevronDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import HomeTripCard from "@/components/home/HomeTripCard";
import { ListingHeader, ListingSearch } from "@/components/listing/ListingKit";
import { isCommunityTrip } from "@/lib/tripClassification";
import { AppLink } from "@/components/AppRouter";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import { useMarketplaceTrips } from "@/hooks/marketplace/useMarketplaceTrips";
import { POPULAR_CATEGORIES, generateCategoryMetadata, CategorySEOConfig } from "@/lib/seo/metadataGenerators";
import { isActiveDeparture } from "@/lib/tripLifecycle";
import { MarketplaceTrip } from "@/types/marketplace";

interface Props {
  categorySlug?: string;
  /** Set false by the App Router route that owns this page's head. */
  withSEO?: boolean;
}


/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags the server already emitted in the initial HTML
 * — so the server route has to switch it off. The default keeps the original
 * behaviour for any remaining SPA caller.
 */
export const CategoryTripsLanding: React.FC<Props> = ({ categorySlug: propSlug, withSEO = true }) => {
  const params = useParams<{ categorySlug?: string }>();
  const activeSlug = propSlug || params.categorySlug || "group-tours";

  const categoryConfig: CategorySEOConfig | undefined = POPULAR_CATEGORIES[activeSlug];
  const { trips, loading } = useMarketplaceTrips("operator");

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  if (!categoryConfig) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center space-y-4 my-auto">
          <Compass className="w-12 h-12 text-muted-foreground mx-auto" />
          <h1 className="text-2xl font-bold font-display">Category Not Found</h1>
          <p className="text-sm text-muted-foreground">Explore all departures and group tours on MyGroupTrip.</p>
          <Link to="/trips">
            <Button className="rounded-xl font-bold">Browse All Trips</Button>
          </Link>
        </main>
      </div>
    );
  }

  // Filter trips matching this category
  const filteredTrips = trips.filter((t: MarketplaceTrip) => {
    // Exclude completed / started / past departures - only show active upcoming trips
    if (!isActiveDeparture(t)) {
      return false;
    }

    // Check category/filterType match
    const filterType = categoryConfig.filterType?.toLowerCase();
    const tType = (t.type || t.trip_category || "").toLowerCase();
    const tTitle = (t.title || t.name || "").toLowerCase();
    const tLoc = (t.location || t.destination || "").toLowerCase();

    let matchesCategory = true;
    if (filterType) {
      matchesCategory = tType.includes(filterType) || tTitle.includes(filterType);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return matchesCategory && (tTitle.includes(q) || tLoc.includes(q));
    }

    return matchesCategory;
  });

  // Only real matches: never fill the page with unrelated departures.
  const displayTrips = filteredTrips;

  const seoMeta = generateCategoryMetadata(categoryConfig, displayTrips.length, displayTrips);

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {withSEO && (
        <SEOHead
          title={seoMeta.title}
          description={seoMeta.description}
          canonical={seoMeta.canonical}
          ogType={seoMeta.ogType}
          ogImage={seoMeta.ogImage}
          noindex={seoMeta.noindex}
          schema={seoMeta.schema}
        />
      )}

      <ListingHeader
        crumbs={[{ label: "Home", to: "/" }, { label: "Tour packages", to: "/trips" }, { label: categoryConfig.name }]}
        title={categoryConfig.headline}
        subtitle={categoryConfig.metaDescription}
      >
        <ListingSearch value={searchQuery} onChange={setSearchQuery} placeholder={`Search ${categoryConfig.name.toLowerCase()} by place or trip`} />
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(POPULAR_CATEGORIES).map(([slug, cat]) => (
            <AppLink
              key={slug}
              to={`/${slug}`}
              aria-current={slug === activeSlug ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${slug === activeSlug ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}
            >
              {cat.name}
            </AppLink>
          ))}
        </div>
      </ListingHeader>

      <main className="mx-auto w-full max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:px-8">
        <section aria-labelledby="cat-results">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="cat-results" className="text-[24px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[30px]">Upcoming {categoryConfig.name.toLowerCase()}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-600" aria-live="polite">
                {loading ? "Loading departures…" : `${displayTrips.length} ${displayTrips.length === 1 ? "departure" : "departures"}`}
              </p>
            </div>
            <AppLink to="/trips" className="inline-flex items-center gap-1 text-sm font-extrabold text-[#E8481C] hover:text-[#B93A14]">
              All tour packages <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </AppLink>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => <MarketplaceCardSkeleton key={i} />)}
            </div>
          ) : displayTrips.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-[#FF5A2C]"><Compass className="h-7 w-7" aria-hidden="true" /></span>
              <p className="text-lg font-extrabold text-slate-900">No {categoryConfig.name.toLowerCase()} {searchQuery ? "match your search" : "departing right now"}</p>
              <p className="max-w-md text-slate-600">New departures are added by operators every week. Browse all tour packages in the meantime.</p>
              <AppLink to="/trips" className="mt-1 rounded-xl bg-[#FF5A2C] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#E8481C]">Browse all tour packages</AppLink>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {displayTrips.map((trip: MarketplaceTrip) => (
                <HomeTripCard key={trip.trip_id || trip.id} trip={trip} isCommunity={isCommunityTrip(trip)} />
              ))}
            </div>
          )}
        </section>

        {categoryConfig.faqs && categoryConfig.faqs.length > 0 && (
          <section aria-labelledby="cat-faq" className="max-w-3xl">
            <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#E8481C]"><HelpCircle className="h-4 w-4" aria-hidden="true" /> Questions travellers ask</p>
            <h2 id="cat-faq" className="mt-1 text-[24px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[30px]">About {categoryConfig.name.toLowerCase()}</h2>
            <div className="mt-5 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
              {categoryConfig.faqs.map((faq, idx) => {
                const open = openFaqIndex === idx;
                return (
                  <div key={idx}>
                    <button type="button" aria-expanded={open} onClick={() => toggleFaq(idx)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                      <span className="text-[15px] font-bold text-slate-900">{faq.question}</span>
                      <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>
                    {open && <p className="px-5 pb-5 text-[15px] leading-relaxed text-slate-600">{faq.answer}</p>}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default CategoryTripsLanding;
