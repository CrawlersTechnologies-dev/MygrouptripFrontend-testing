import React from "react";
import MarketplaceCardSkeleton from "./MarketplaceCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceHeroView } from "@/components/landingpage/MarketplaceHero";

const CARD_ROW =
  "flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pt-1 pb-3 scroll-px-4 " +
  "md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:snap-none md:mx-0 md:px-0 md:pt-0 md:pb-0";
const CARD_SLOT = "w-[95%] shrink-0 snap-start md:w-auto";

export function MarketplaceHomeSkeleton() {
  return (
    <div className="space-y-20 sm:space-y-28 pb-24 font-sans bg-white min-h-screen">
      <MarketplaceHeroView loading />

      {/* 2. TOUR PACKAGES SKELETON */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-6 rounded-full bg-primary" aria-hidden="true" />
            <h2 className="heading-h3 text-foreground">
              Tour packages
            </h2>
          </div>
          <Skeleton className="h-5 w-20 rounded-md" />
        </div>

        <div className={CARD_ROW}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className={CARD_SLOT}>
              <MarketplaceCardSkeleton />
            </div>
          ))}
        </div>
      </section>

      {/* 3. COMMUNITY TRIPS SKELETON */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-6 rounded-full bg-[hsl(var(--community))]" aria-hidden="true" />
            <h2 className="heading-h3 text-foreground">
              Community trips
            </h2>
          </div>
          <Skeleton className="h-5 w-20 rounded-md" />
        </div>

        <div className={CARD_ROW}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className={CARD_SLOT}>
              <MarketplaceCardSkeleton />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default MarketplaceHomeSkeleton;
