import React from "react";
import { TourOperatorProfile, MarketplaceTrip } from "@/types/marketplace";

interface OperatorSemanticContentProps {
  operator: TourOperatorProfile;
  trips?: MarketplaceTrip[];
}

export default function OperatorSemanticContent({
  operator,
  trips = [],
}: OperatorSemanticContentProps) {
  const name = operator.display_name || operator.name || "Verified Tour Operator";
  const bio =
    operator.bio ||
    `Verified tour operator offering curated group departures across India on MyGroupTrip.`;

  return (
    <article
      id="seo-operator-semantic-content"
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
            <a href="/tour-operators" className="hover:text-foreground hover:underline">
              Tour Operators
            </a>
          </li>
          <li>/</li>
          <li className="text-foreground font-semibold truncate max-w-xs">{name}</li>
        </ol>
      </nav>

      {/* Header / H1 */}
      <header className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            ✓ Verified Tour Operator
          </span>
          {operator.location && (
            <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
              📍 {operator.location}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-foreground">
          {name}
        </h1>

        <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
          {operator.rating ? (
            <div className="flex items-center gap-1 text-amber-500 font-bold">
              ★ {Number(operator.rating).toFixed(1)}
              {(operator as any).reviews_count || (operator as any).total_reviews ? (
                <span className="text-muted-foreground font-normal">
                  ({(operator as any).reviews_count || (operator as any).total_reviews} reviews)
                </span>
              ) : null}
            </div>
          ) : null}
          {operator.total_trips ? (
            <div>{operator.total_trips} trips hosted</div>
          ) : null}
          {operator.total_travelers ? (
            <div>{operator.total_travelers}+ travelers hosted</div>
          ) : null}
        </div>
      </header>

      {/* Operator Bio */}
      <section aria-label="About the operator" className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
          About {name}
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
          {bio}
        </p>
      </section>

      {/* Trust & Verification Credentials */}
      <section aria-label="Verification and credentials" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Platform Verified
          </div>
          <p className="text-xs text-muted-foreground">
            Identity and business credentials vetted by MyGroupTrip compliance team.
          </p>
        </div>

        {operator.gst_verified && (
          <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
            <div className="text-xs font-bold text-foreground">GST Registered</div>
            <p className="text-xs text-muted-foreground">
              Official Indian business entity registered with tax authorities.
            </p>
          </div>
        )}

        {operator.aadhaar_verified && (
          <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
            <div className="text-xs font-bold text-foreground">Aadhaar Verified</div>
            <p className="text-xs text-muted-foreground">
              Lead organizer identity verified via government identity check.
            </p>
          </div>
        )}
      </section>

      {/* Published Departures with Crawlable Internal Links */}
      <section aria-label="Upcoming departures" className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
          Upcoming Group Tours by {name}
        </h2>

        {trips.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-border text-center text-sm text-muted-foreground">
            No active departures currently scheduled. Browse other verified operators or check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trips.map((t) => {
              const tripSlug = t.slug || t.trip_id || t.id;
              const tripUrl = `/${operator.slug}/${tripSlug}`;
              const price = t.price_per_person || t.price || 0;
              const currency =
                (t as any).currency ||
                (t as any).price_currency ||
                "INR";
              const sym = currency === "INR" ? "₹" : `${currency} `;

              return (
                <div
                  key={t.trip_id}
                  className="p-5 rounded-2xl border border-border bg-card space-y-2.5 hover:border-primary transition-colors"
                >
                  <h3 className="font-bold text-base text-foreground line-clamp-2">
                    <a href={tripUrl} className="hover:text-primary hover:underline">
                      {t.title}
                    </a>
                  </h3>
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-2">
                    <span>📍 {t.destination || "India"}</span>
                    {t.duration_days ? (
                      <>
                        <span>•</span>
                        <span>{t.duration_days} Days</span>
                      </>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="text-sm font-extrabold text-foreground">
                      {sym}
                      {price.toLocaleString()}
                    </div>
                    <a
                      href={tripUrl}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View Details
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Internal Crawl Navigation */}
      <section aria-label="Directory navigation" className="pt-6 border-t border-border space-y-3">
        <h3 className="text-base font-bold text-foreground">Explore Travel Directory</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href="/tour-operators"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            All Tour Operators Directory
          </a>
          <a
            href="/trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Explore All Trips
          </a>
          <a
            href="/destinations"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Popular Travel Destinations
          </a>
          <a
            href="/group-tours"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Group Tours
          </a>
        </div>
      </section>
    </article>
  );
}
