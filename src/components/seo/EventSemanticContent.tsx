import React from "react";

interface EventSemanticContentProps {
  event: any;
}

export default function EventSemanticContent({ event }: EventSemanticContentProps) {
  const title = event.title || event.name || "Group Travel Event";
  const dateStr = event.date || event.start_date || "Upcoming Event";
  const venue = event.venue || event.location || "India";
  const price = event.ticket_price ?? event.price ?? 0;
  const currency = event.currency || event.price_currency || "INR";
  const sym = currency === "INR" ? "₹" : `${currency} `;
  const hostName = event.host_name || event.organizer_name || "MyGroupTrip Host";

  return (
    <article
      id="seo-event-semantic-content"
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
            <a href="/events" className="hover:text-foreground hover:underline">
              Events
            </a>
          </li>
          <li>/</li>
          <li className="text-foreground font-semibold truncate max-w-xs">{title}</li>
        </ol>
      </nav>

      {/* Header / H1 */}
      <header className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary">
            Travel Event & Gathering
          </span>
          <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
            📅 {dateStr}
          </span>
          {venue && (
            <span className="px-2.5 py-1 rounded-full bg-muted text-foreground">
              📍 {venue}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-foreground">
          {title}
        </h1>

        <div className="text-sm text-muted-foreground">
          Hosted by <span className="font-bold text-foreground">{hostName}</span>
        </div>
      </header>

      {/* Key Facts Grid */}
      <section aria-label="Event specifics" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Ticket Price</div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-0.5">
            {price === 0 ? "Free Entry" : `${sym}${price.toLocaleString()}`}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Date</div>
          <div className="text-sm font-bold text-foreground mt-1">{dateStr}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Venue & Location</div>
          <div className="text-sm font-bold text-foreground mt-1 truncate">{venue}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card">
          <div className="text-xs text-muted-foreground font-medium">Status</div>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {event.is_sold_out ? "Sold Out" : "Open for Booking"}
          </div>
        </div>
      </section>

      {/* Description */}
      {event.description && (
        <section aria-label="About the event" className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
            About this Gathering
          </h2>
          <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
            {event.description}
          </div>
        </section>
      )}

      {/* Crawlable Internal Links */}
      <section aria-label="Related events and exploration" className="pt-6 border-t border-border space-y-3">
        <h3 className="text-base font-bold text-foreground">Explore More Gatherings & Trips</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href="/events"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            All Events Directory
          </a>
          <a
            href="/trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Explore Group Trips
          </a>
          <a
            href="/community-trips"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Community Trips
          </a>
          <a
            href="/destinations"
            className="px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground font-semibold transition-colors"
          >
            Travel Destinations
          </a>
        </div>
      </section>
    </article>
  );
}
