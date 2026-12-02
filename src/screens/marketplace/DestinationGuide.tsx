import React, { useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import { AppLink as Link } from "@/components/AppRouter";
import HomeTripCard from "@/components/home/HomeTripCard";
import { isCommunityTrip } from "@/lib/tripClassification";
import { getAllDestinationsList } from "@/data/destinations.data";
import SEOHead from "@/components/SEOHead";
import { Sun, Mountain, MapPin, Compass, ChevronRight, ChevronDown, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDestinationGuide } from "@/hooks/marketplace/useDestinationGuide";
import { generateDestinationMetadata } from "@/lib/seo/metadataGenerators";

/**
 * `slug` is passed by the converted App Router route
 * (`src/app/destinations/[destination]/destination-detail-content.tsx`). A server
 * route has no react-router match to read, so the screen cannot rely on
 * `useParams` alone there. The in-app route at `/user/destinations/:destination`
 * omits it and keeps using `useParams`.
 *
 * `withSEO={false}` is the same hand-off `DestinationsDirectory` uses: the
 * server route emits the head via `generateMetadata` + JSON-LD, and leaving
 * `<SEOHead>` on would make react-helmet-async write a second, competing set of
 * tags after hydration.
 */
export const DestinationGuide: React.FC<{ slug?: string; withSEO?: boolean }> = ({
  slug: slugProp,
  withSEO = true,
}) => {
  const params = useParams<{ destination: string }>();
  const destination = slugProp ?? params.destination;
  const location = useLocation();
  const isInsideApp = location.pathname.startsWith("/app");
  const { destination: destInfo, linkedTrips, loading } = useDestinationGuide(destination);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
        <div className="py-20 text-center text-sm text-muted-foreground">
          Loading destination guide...
        </div>
      </div>
    );
  }

  if (!destInfo) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
        <main className="flex-1 max-w-7xl mx-auto px-4 py-20 text-center space-y-4 my-auto">
          <Compass className="w-12 h-12 text-muted-foreground mx-auto" />
          <h1 className="text-2xl font-bold font-display text-foreground">Destination Not Found</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            We don't have a guide for this destination yet. Browse our curated travel circuits.
          </p>
          <Link to={isInsideApp ? "/user/destinations" : "/destinations"}>
            <Button className="rounded-xl text-xs font-semibold bg-primary text-primary-foreground">
              View All Destinations
            </Button>
          </Link>
        </main>
      </div>
    );
  }

  const destMeta = generateDestinationMetadata(destInfo, linkedTrips?.length || 0);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {withSEO && (
        <SEOHead
          title={destMeta.title}
          description={destMeta.description}
          canonical={destMeta.canonical}
          ogType={destMeta.ogType}
          ogImage={destMeta.ogImage}
          noindex={destMeta.noindex}
          schema={destMeta.schema}
        />
      )}

      {/* Photo header */}
      <section className="relative h-[380px] overflow-hidden bg-slate-800 sm:h-[480px]">
        <img src={destInfo.cover} alt={destInfo.name} className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/30 to-slate-900/20" aria-hidden="true" />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pb-24 pt-5 text-white sm:px-6 sm:pb-28 sm:pt-8 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] font-semibold text-slate-200">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link to="/destinations" className="hover:text-white">Destinations</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-white" aria-current="page">{destInfo.name}</span>
          </nav>
          <div>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">{destInfo.region} · {destInfo.state}</span>
            <h1 className="mt-3 text-[40px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[60px]">{destInfo.name}</h1>
            <p className="mt-2 max-w-2xl text-base text-slate-200 sm:text-lg">{destInfo.tagline}</p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:px-8">
        {/* Quick facts */}
        <div className="-mt-16 grid grid-cols-1 gap-3 sm:-mt-20 sm:grid-cols-3">
          {[
            { icon: Sun, color: "bg-amber-50 text-amber-600", label: "Best season", value: destInfo.bestSeason },
            { icon: Mountain, color: "bg-emerald-50 text-emerald-600", label: "Altitude & climate", value: destInfo.altitude },
            { icon: MapPin, color: "bg-orange-50 text-[#FF5A2C]", label: "How to reach", value: destInfo.transport },
          ].filter((f) => f.value).map(({ icon: Icon, color, label, value }) => (
            <div key={label} className="relative flex gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.10)]">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span><span className="mt-0.5 block text-sm font-bold text-slate-900">{value}</span></span>
            </div>
          ))}
        </div>

        {/* About + spots */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <h2 className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[32px]">About {destInfo.name}</h2>
            <p className="mt-3 text-base leading-relaxed text-slate-700">{destInfo.overview}</p>
          </div>
          {Array.isArray(destInfo.touristSpots) && destInfo.touristSpots.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-[#F3F6FB] p-6">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Sparkles className="h-5 w-5 text-[#FF5A2C]" aria-hidden="true" /> Top spots</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {destInfo.touristSpots.map((spot: string) => (
                  <li key={spot} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-slate-800"><MapPin className="h-4 w-4 shrink-0 text-[#FF5A2C]" aria-hidden="true" />{spot}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Trips going there */}
        <section aria-labelledby="dest-trips">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="dest-trips" className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[32px]">Trips to {destInfo.name}</h2>
              <p className="mt-1 text-sm text-slate-600">Tour packages and community trips departing soon.</p>
            </div>
            <Link to={`/trips?destination=${encodeURIComponent(destInfo.name)}`} className="inline-flex items-center gap-1 text-sm font-extrabold text-[#E8481C] hover:text-[#B93A14]">All {destInfo.name} departures <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          {linkedTrips.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Compass className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="text-lg font-extrabold text-slate-900">No departures to {destInfo.name} right now</p>
              <p className="max-w-md text-slate-600">Operators add new departures every week. You can also plan your own trip and invite people.</p>
              <Link to="/trips" className="mt-2 rounded-xl bg-[#FF5A2C] px-4 py-2.5 text-sm font-extrabold text-white">Browse all trips</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {linkedTrips.slice(0, 6).map((trip: any) => <HomeTripCard key={trip.trip_id} trip={trip} isCommunity={isCommunityTrip(trip)} />)}
            </div>
          )}
        </section>

        {/* FAQs */}
        {Array.isArray(destInfo.faqs) && destInfo.faqs.length > 0 && (
          <section aria-labelledby="dest-faq" className="max-w-3xl">
            <h2 id="dest-faq" className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[32px]">Good to know</h2>
            <div className="mt-4 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
              {destInfo.faqs.map((f: { q: string; a: string }, i: number) => (
                <div key={f.q}>
                  <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                    <span className="text-[15px] font-bold text-slate-900">{f.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {openFaq === i && <p className="px-5 pb-5 text-[15px] leading-relaxed text-slate-600">{f.a}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Other destinations */}
        <section aria-labelledby="dest-more">
          <h2 id="dest-more" className="text-[26px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[32px]">More destinations</h2>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2 no-scrollbar">
            {getAllDestinationsList().filter((d) => d.slug !== destInfo.slug).map((d) => (
              <Link key={d.slug} to={`/destinations/${d.slug}`} className="group relative block h-40 w-36 shrink-0 overflow-hidden rounded-2xl bg-slate-700 sm:w-44">
                <img src={d.cover} alt={d.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" aria-hidden="true" />
                <span className="absolute bottom-3 left-3 right-3 text-white"><span className="block text-base font-extrabold">{d.name}</span><span className="block truncate text-[11px] font-semibold text-slate-200">{d.state}</span></span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default DestinationGuide;
