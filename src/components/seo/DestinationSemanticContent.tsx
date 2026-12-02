import React from "react";
import { DestinationInfo } from "@/types/marketplace";
import { getAllDestinationsList } from "@/data/destinations.data";

interface DestinationSemanticContentProps {
  destination: DestinationInfo;
}

export default function DestinationSemanticContent({
  destination,
}: DestinationSemanticContentProps) {
  const allDestinations = getAllDestinationsList().filter((d) => d.slug !== destination.slug);

  return (
    <article
      id="seo-destination-semantic-content"
      className="seo-semantic-body max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans"
    >
      {/* Crawlable Breadcrumbs */}
      <nav aria-label="Breadcrumbs" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5 list-none p-0 m-0">
          <li>
            <a href="/" className="hover:text-foreground hover:underline">
              Home
            </a>
          </li>
          <li>/</li>
          <li>
            <a href="/destinations" className="hover:text-foreground hover:underline">
              Destinations
            </a>
          </li>
          <li>/</li>
          <li className="text-foreground font-semibold truncate max-w-xs">{destination.name}</li>
        </ol>
      </nav>

      {/* Header / H1 */}
      <header className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            {destination.state} • {destination.region}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight text-foreground">
          {destination.name} Group Trips
        </h1>

        {destination.tagline && (
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {destination.tagline}
          </p>
        )}
      </header>

      {/* Quick Facts */}
      <section aria-label="Quick travel facts" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {destination.bestSeason && (
          <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
            <div className="text-xs text-muted-foreground font-medium">Best Season to Visit</div>
            <div className="text-sm font-bold text-foreground">{destination.bestSeason}</div>
          </div>
        )}

        {destination.altitude && (
          <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
            <div className="text-xs text-muted-foreground font-medium">Altitude & Climate</div>
            <div className="text-sm font-bold text-foreground">{destination.altitude}</div>
          </div>
        )}

        {destination.transport && (
          <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
            <div className="text-xs text-muted-foreground font-medium">How to Reach</div>
            <div className="text-xs font-bold text-foreground">{destination.transport}</div>
          </div>
        )}
      </section>

      {/* Destination Overview */}
      {destination.overview && (
        <section aria-label="Destination overview" className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            About {destination.name} Group Travel
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
            {destination.overview}
          </p>
        </section>
      )}

      {/* Tourist Spots */}
      {Array.isArray(destination.touristSpots) && destination.touristSpots.length > 0 && (
        <section aria-label="Top attractions" className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            Top Tourist Places & Attractions in {destination.name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {destination.touristSpots.map((spot, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card"
              >
                <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                  {i + 1}
                </div>
                <span className="text-xs sm:text-sm font-semibold text-foreground">{spot}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      {Array.isArray(destination.faqs) && destination.faqs.length > 0 && (
        <section aria-label="Frequently asked questions" className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            Frequently Asked Questions about {destination.name} Group Trips
          </h2>
          <div className="space-y-3">
            {destination.faqs.map((faq, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-border bg-card space-y-1.5"
              >
                <h3 className="text-sm font-bold text-foreground">{faq.q}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Departures Search Link */}
      <section aria-label="Browse departures" className="p-6 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-foreground">
            Looking for an organized group tour to {destination.name}?
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compare upcoming departures, verified operators, and travel with like-minded explorers.
          </p>
        </div>
        <a
          href={`/trips?destination=${encodeURIComponent(destination.name)}`}
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shrink-0 hover:bg-primary/90 transition-colors"
        >
          View All {destination.name} Departures
        </a>
      </section>

      {/* Internal Crawl Navigation to Other Destinations */}
      <section aria-label="Other Destinations" className="pt-6 border-t border-border space-y-3">
        <h3 className="text-base font-bold text-foreground">
          Explore Other Popular Travel Circuits in India
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          {allDestinations.map((d) => (
            <a
              key={d.slug}
              href={`/destinations/${d.slug}`}
              className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
            >
              {d.name}
            </a>
          ))}
          <a
            href="/destinations"
            className="px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary font-bold transition-colors"
          >
            All 14 Destinations Directory
          </a>
        </div>
      </section>
    </article>
  );
}
