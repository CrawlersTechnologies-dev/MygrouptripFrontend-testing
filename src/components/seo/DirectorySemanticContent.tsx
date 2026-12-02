import React from "react";
import { getAllDestinationsList } from "@/data/destinations.data";

interface DirectorySemanticContentProps {
  title: string;
  headline?: string;
  description: string;
  breadcrumb: string;
  path: string;
  featuredDestinations?: boolean;
  featuredCategories?: boolean;
}

export default function DirectorySemanticContent({
  title,
  headline,
  description,
  breadcrumb,
  path,
  featuredDestinations = true,
  featuredCategories = true,
}: DirectorySemanticContentProps) {
  const destinations = getAllDestinationsList();

  const categories = [
    { name: "Group Tours", path: "/group-tours", desc: "Curated departures by verified travel agencies" },
    { name: "Holiday Packages", path: "/holiday-packages", desc: "Domestic & international vacation circuits" },
    { name: "Weekend Trips", path: "/weekend-trips", desc: "Quick 2-3 day getaways and escapes" },
    { name: "Trekking Trips", path: "/trekking-trips", desc: "Himalayan and mountain hiking expeditions" },
    { name: "Adventure Trips", path: "/adventure-trips", desc: "Rafting, camping, and outdoor thrills" },
    { name: "Road Trips", path: "/road-trips", desc: "Scenic highway circuits and SUV convoys" },
  ];

  return (
    <article
      style={{ display: "none" }}
      id="seo-directory-semantic-content"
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
          <li className="text-foreground font-semibold">{breadcrumb}</li>
        </ol>
      </nav>

      {/* Header / H1 */}
      <header className="space-y-3 border-b border-border pb-6">
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-foreground">
          {headline || title}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
          {description}
        </p>
      </header>

      {/* Crawlable Category Navigation */}
      {featuredCategories && (
        <section aria-label="Trip Categories" className="space-y-4">
          <h2 className="text-lg sm:text-xl font-bold font-display text-foreground">
            Explore Trip Styles & Themes
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat) => (
              <a
                key={cat.path}
                href={cat.path}
                className={`p-3.5 rounded-2xl border text-center transition-colors ${path === cat.path
                  ? "border-primary bg-primary/10 text-primary font-bold"
                  : "border-border bg-card hover:border-primary/50 text-foreground"
                  }`}
              >
                <div className="text-xs font-bold">{cat.name}</div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Crawlable Destinations Grid */}
      {featuredDestinations && (
        <section aria-label="Destinations" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold font-display text-foreground">
              Popular Travel Destinations
            </h2>
            <a href="/destinations" className="text-xs font-semibold text-primary hover:underline">
              View All 14 Destinations
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {destinations.map((dest) => (
              <a
                key={dest.slug}
                href={`/destinations/${dest.slug}`}
                className="p-3 rounded-xl border border-border bg-card hover:bg-muted text-center transition-colors space-y-1 block"
              >
                <div className="text-xs font-bold text-foreground">{dest.name}</div>
                <div className="text-[10px] text-muted-foreground truncate">{dest.state}</div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Internal Navigation Links between Hubs */}
      <section aria-label="Marketplace Navigation" className="pt-6 border-t border-border space-y-3">
        <h3 className="text-base font-bold text-foreground">Discover More on MyGroupTrip</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href="/trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            All Group Trips
          </a>
          <a
            href="/tour-operators"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Verified Tour Operators
          </a>
          <a
            href="/community-trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Community Trips
          </a>
          <a
            href="/events"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Travel Events & Meetups
          </a>
          <a
            href="/destinations"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Destination Guides
          </a>
        </div>
      </section>
    </article>
  );
}
