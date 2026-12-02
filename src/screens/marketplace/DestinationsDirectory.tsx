import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { AppLink as Link } from "@/components/AppRouter";
import { ListingHeader, ListingSearch } from "@/components/listing/ListingKit";
import SEOHead from "@/components/SEOHead";
import { destinationsService } from "@/services/marketplace/destinations.service";
import { DestinationCard } from "@/components/marketplace/destinations/DestinationCard";

/**
 * `withSEO={false}` is used by the converted App Router route
 * (`src/app/destinations/page.tsx`), which emits the head itself via
 * `generateMetadata` + JSON-LD in the server component. Leaving `<SEOHead>` on
 * would make react-helmet-async write a second, competing set of tags after
 * hydration. The in-app route at `/user/destinations` keeps the default.
 */
export const DestinationsDirectory: React.FC<{ withSEO?: boolean }> = ({ withSEO = true }) => {
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const allDestinations = destinationsService.getAllDestinations();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("All");

  const regions = [
    "All",
    "Coastal",
    "Himalayas",
    "South India",
    "Deserts & Heritage",
    "North East",
    "Spiritual & Cultural",
  ];

  const filteredDestinations = allDestinations.filter((d) => {
    if (selectedRegion !== "All" && d.region !== selectedRegion) {
      return false;
    }
    if (
      searchQuery &&
      !d.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !d.state.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !d.tagline.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !d.touristSpots?.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {withSEO && (
        <SEOHead
          title="Destinations Directory — Top Group Trip Circuits | MyGroupTrip"
          description="Explore top travel destinations and group circuits across India. From Goa beaches to Ladakh passes and Spiti expeditions, find trips on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/destinations"
          noindex={Boolean(searchQuery)}
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/destinations#webpage",
                url: "https://www.mygrouptrip.in/destinations",
                name: "Destinations Directory — Top Group Trip Circuits | MyGroupTrip",
                description: "Explore top travel destinations and group circuits across India. From Goa beaches to Ladakh passes and Spiti expeditions, find trips on MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/destinations#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Top Travel Destinations & Group Circuits in India", item: "https://www.mygrouptrip.in/destinations" }
                ]
              }
            ]
          }}
        />
      )}

      <ListingHeader
        crumbs={[{ label: "Home", to: "/" }, { label: "Destinations" }]}
        title="Destinations"
        subtitle="Popular group-trip destinations across India. See the best season, top spots and the trips going there."
      >
        <ListingSearch value={searchQuery} onChange={setSearchQuery} placeholder="Search a city, state or attraction (e.g. Manali, Goa, Pichola)" />
        <div role="group" aria-label="Region" className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {regions.map((reg) => (
            <button
              key={reg}
              type="button"
              aria-pressed={selectedRegion === reg}
              onClick={() => setSelectedRegion(reg)}
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${selectedRegion === reg ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}
            >
              {reg === "All" ? "All regions" : reg}
            </button>
          ))}
        </div>
      </ListingHeader>

      <main className="mx-auto w-full max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold text-slate-600" aria-live="polite"><strong className="text-slate-900">{filteredDestinations.length}</strong> {filteredDestinations.length === 1 ? "destination" : "destinations"}</p>
        {filteredDestinations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 p-12 text-center">
            <p className="text-lg font-extrabold text-slate-900">No destinations match “{searchQuery}”</p>
            <button type="button" onClick={() => { setSearchQuery(""); setSelectedRegion("All"); }} className="mt-3 rounded-xl bg-[#FF5A2C] px-4 py-2.5 text-sm font-extrabold text-white">Show all destinations</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDestinations.map((dest) => <DestinationCard key={dest.slug} destination={dest} />)}
          </div>
        )}

        <section className="rounded-3xl border border-slate-200 bg-[#F3F6FB] p-6">
          <h2 className="text-lg font-extrabold text-slate-900">Explore trips by travel style</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[["Group tours", "/group-tours"], ["Weekend trips", "/weekend-trips"], ["Trekking trips", "/trekking-trips"], ["Adventure trips", "/adventure-trips"], ["Road trips", "/road-trips"], ["Holiday packages", "/holiday-packages"]].map(([label, to]) => (
              <Link key={to} to={to} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-[#FF5A2C] hover:text-[#E8481C]">{label}</Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default DestinationsDirectory;
