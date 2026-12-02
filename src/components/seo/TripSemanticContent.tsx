import React from "react";
import { MarketplaceTrip } from "@/types/marketplace";
import { getDurationLabel, isAgencyVerified } from "@/lib/agencyTrip";

interface TripSemanticContentProps {
  trip: MarketplaceTrip;
}

export default function TripSemanticContent({ trip }: TripSemanticContentProps) {
  const currency =
    (trip as any).currency ||
    (trip as any).price_currency ||
    (trip as any).departure?.currency ||
    "INR";
  const currencySymbol = currency === "INR" ? "₹" : `${currency} `;
  const price = trip.price_per_person || trip.price || trip.unit_price || 0;
  const operatorName = (trip as any).operator_name || trip.agency_name || (trip as any).host_name || "Tour Operator";
  const destination = trip.destination || trip.location || "India";
  const destSlug = encodeURIComponent(destination.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const duration = getDurationLabel(trip);
  const departureDate = trip.travel_date || trip.start_date;

  return (
    <article
      id="seo-trip-semantic-content"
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
            <a href="/trips" className="hover:text-foreground hover:underline">
              Trips
            </a>
          </li>
          <li>/</li>
          <li>
            <a href={`/destinations/${destSlug}`} className="hover:text-foreground hover:underline">
              {destination}
            </a>
          </li>
          <li>/</li>
          <li className="text-foreground font-semibold truncate max-w-xs">{trip.title}</li>
        </ol>
      </nav>

      {/* Main Header / H1 */}
      <header className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-primary">
          <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary">
            {trip.is_community ? "Community Trip" : isAgencyVerified(trip) ? "Verified Group Tour" : "Group Tour"}
          </span>
          {duration && (
            <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
              {duration}
            </span>
          )}
          {destination && (
            <a
              href={`/destinations/${destSlug}`}
              className="px-2.5 py-1 rounded-full bg-muted text-foreground hover:underline"
            >
              📍 {destination}
            </a>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-foreground">
          {trip.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {trip.operator_slug ? (
            <div>
              Organized by{" "}
              <a
                href={`/tour-operators/${trip.operator_slug}`}
                className="font-bold text-foreground hover:text-primary hover:underline"
              >
                {operatorName}
              </a>
            </div>
          ) : (
            <div>Hosted by <span className="font-bold text-foreground">{operatorName}</span></div>
          )}

          {Boolean(trip.rating && Number(trip.rating) > 0) && (
            <div className="flex items-center gap-1 text-amber-500 font-semibold">
              ★ {Number(trip.rating)}
              {(trip as any).reviews_count || (trip as any).total_reviews ? (
                <span className="text-muted-foreground font-normal">
                  ({(trip as any).reviews_count || (trip as any).total_reviews} reviews)
                </span>
              ) : null}
            </div>
          )}
        </div>
      </header>

      {/* Primary Key Facts */}
      <section aria-label="Key Trip Details" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Price per traveler</div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-0.5">
            {currencySymbol}
            {price.toLocaleString()}
          </div>
        </div>

        {departureDate && (
          <div className="p-4 rounded-2xl border border-border bg-card">
            <div className="text-xs text-muted-foreground font-medium">Dates</div>
            <div className="text-sm font-bold text-foreground mt-1">{departureDate}</div>
          </div>
        )}

        {trip.start_location && (
          <div className="p-4 rounded-2xl border border-border bg-card">
            <div className="text-xs text-muted-foreground font-medium">Starting Point</div>
            <div className="text-sm font-bold text-foreground mt-1">{trip.start_location}</div>
          </div>
        )}

        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Seats & Group Size</div>
          <div className="text-sm font-bold text-foreground mt-1">
            {trip.total_seats ? `Up to ${trip.total_seats} travelers` : "Small group departure"}
          </div>
        </div>
      </section>

      {/* Trip Description */}
      {trip.description && (
        <section aria-label="About this trip" className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            About {trip.title}
          </h2>
          <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
            {trip.description}
          </div>
        </section>
      )}

      {/* Itinerary Summary */}
      {Array.isArray((trip as any).itinerary) && (trip as any).itinerary.length > 0 && (
        <section aria-label="Itinerary summary" className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            Day-by-Day Itinerary
          </h2>
          <div className="space-y-3">
            {(trip as any).itinerary.map((item: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-border bg-card space-y-1.5"
              >
                <div className="font-bold text-sm text-foreground">
                  Day {item.day || idx + 1}: {item.title || `Day ${item.day || idx + 1} Activities`}
                </div>
                {item.description && (
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Inclusions and Exclusions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.isArray(trip.inclusions) && trip.inclusions.length > 0 && (
          <section aria-label="Inclusions" className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <h2 className="text-lg font-bold text-foreground">What&apos;s Included</h2>
            <ul className="text-xs sm:text-sm text-muted-foreground space-y-1.5 list-disc pl-4">
              {trip.inclusions.map((inc: any, i) => (
                <li key={i}>{typeof inc === "string" ? inc : inc?.title || inc?.name}</li>
              ))}
            </ul>
          </section>
        )}

        {Array.isArray(trip.exclusions) && trip.exclusions.length > 0 && (
          <section aria-label="Exclusions" className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <h2 className="text-lg font-bold text-foreground">What&apos;s Excluded</h2>
            <ul className="text-xs sm:text-sm text-muted-foreground space-y-1.5 list-disc pl-4">
              {trip.exclusions.map((exc: any, i) => (
                <li key={i}>{typeof exc === "string" ? exc : exc?.title || exc?.name}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Crawlable Internal Links & Related Discovery */}
      <section aria-label="Related Links" className="pt-6 border-t border-border space-y-3">
        <h3 className="text-base font-bold text-foreground">Discover More Group Trips</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href={`/destinations/${destSlug}`}
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            All {destination} Trips
          </a>
          {trip.operator_slug && (
            <a
              href={`/tour-operators/${trip.operator_slug}`}
              className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
            >
              More Departures by {operatorName}
            </a>
          )}
          <a
            href="/group-tours"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Group Tours
          </a>
          <a
            href="/holiday-packages"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Holiday Packages
          </a>
          <a
            href="/weekend-trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Weekend Getaways
          </a>
          <a
            href="/trekking-trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Trekking Expeditions
          </a>
        </div>
      </section>
    </article>
  );
}
