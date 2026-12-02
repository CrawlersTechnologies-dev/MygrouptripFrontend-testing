import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Users2,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { tripsService } from "@/services/marketplace/trips.service";
import TripOrganizerModal from "@/components/modals/TripOrganizerModal";
import MarketplaceTripCard from "@/components/common/MarketplaceTripCard";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import MarketplaceHero from "@/components/landingpage/MarketplaceHero";
import { isActiveCommercialTrip, isActiveCommunityTrip } from "@/lib/tripClassification";
import TripsEmptyState from "@/components/common/TripsEmptyState";

// Phones get a swipeable row with the next card peeking in; md and up keep the grid.
const CARD_ROW =
  "flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pt-1 pb-3 scroll-px-4 " +
  "md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:snap-none md:mx-0 md:px-0 md:pt-0 md:pb-0";
const CARD_SLOT = "w-[95%] shrink-0 snap-start md:w-auto";

function HomeSectionHeader({ id, title, accentClass, href, linkLabel, linkClass = "text-primary" }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <span className={`w-1 h-6 rounded-full ${accentClass}`} aria-hidden="true" />
        <h2 id={id} className="heading-h3 text-foreground">{title}</h2>
      </div>
      <Link
        to={href}
        aria-label={linkLabel}
        className={`inline-flex items-center gap-1 text-sm font-bold hover:underline group ${linkClass}`}
      >
        <span>View all</span>
        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function MarketplaceLanding() {
  // Live Database Trips State
  const [allFetchedTrips, setAllFetchedTrips] = useState([]);
  const [operatorTrips, setOperatorTrips] = useState([]);
  const [communityTrips, setCommunityTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);

  // Operator / Host Profile Popup Modal State
  const [selectedModalOrganizer, setSelectedModalOrganizer] = useState(null);

  // Visual Destinations Grid Section (All 14 Sitemapped Destination Circuits)
  const destinations = [
    {
      slug: "goa",
      name: "Goa",
      state: "West Coast",
      tag: "Beach Camps & Cruises",
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "manali",
      name: "Manali",
      state: "Himachal",
      tag: "Snow Peaks & Alpine Treks",
      image: "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "ladakh",
      name: "Ladakh",
      state: "Himalayas",
      tag: "High Passes & Monasteries",
      image: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "kashmir",
      name: "Kashmir",
      state: "North India",
      tag: "Valleys, Lakes & Shikaras",
      image: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "rishikesh",
      name: "Rishikesh",
      state: "Uttarakhand",
      tag: "River Rafting & Camping",
      image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "jaipur",
      name: "Jaipur",
      state: "Rajasthan",
      tag: "Amber Fort & Pink City",
      image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "udaipur",
      name: "Udaipur",
      state: "Rajasthan",
      tag: "Lake Pichola & Palaces",
      image: "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "jaisalmer",
      name: "Jaisalmer",
      state: "Rajasthan",
      tag: "Thar Desert & Fort",
      image: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "munnar",
      name: "Munnar",
      state: "Kerala",
      tag: "Tea Gardens & Mist",
      image: "https://images.unsplash.com/photo-1637066742971-726bee8d9f56?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "ooty",
      name: "Ooty",
      state: "Tamil Nadu",
      tag: "Nilgiri Mountain Rail",
      image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "pondicherry",
      name: "Pondicherry",
      state: "Coastal",
      tag: "French Quarter & Promenade",
      image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "hampi",
      name: "Hampi",
      state: "Karnataka",
      tag: "UNESCO Boulder Ruins",
      image: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "meghalaya",
      name: "Meghalaya",
      state: "North East",
      tag: "Root Bridges & Waterfalls",
      image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=600&q=80",
    },
    {
      slug: "varanasi",
      name: "Varanasi",
      state: "Uttar Pradesh",
      tag: "Ghats & Evening Aarti",
      image: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=600&q=80",
    },
  ];

  // Fetch only real database trips
  useEffect(() => {
    async function loadTrips() {
      try {
        setLoadingTrips(true);
        const list = await tripsService.fetchExploreTrips();

        if (Array.isArray(list) && list.length > 0) {
          setAllFetchedTrips(list);

          // Operator trips (Professional / Tour Operator / Agency trips)
          const operators = list.filter((t) => isActiveCommercialTrip(t));

          // Community trips (Individual / peer-led trips)
          const community = list.filter((t) => isActiveCommunityTrip(t));

          setOperatorTrips(operators.slice(0, 3));
          setCommunityTrips(community.slice(0, 3));
        } else {
          setAllFetchedTrips([]);
          setOperatorTrips([]);
          setCommunityTrips([]);
        }
      } catch {
        setAllFetchedTrips([]);
        setOperatorTrips([]);
        setCommunityTrips([]);
      } finally {
        setLoadingTrips(false);
      }
    }
    loadTrips();
  }, []);

  return (
    <>
      <div className="space-y-20 sm:space-y-28 pb-24 font-sans bg-white">
        {/* =========================================================================
          1. HERO SECTION (Modular Component with 3-Slide Carousel & Custom Popovers)
          ========================================================================= */}
        <MarketplaceHero />

        {/* =========================================================================
          2. Tour Packages (Using Common MarketplaceTripCard)
          ========================================================================= */}
        <section aria-labelledby="home-tour-packages" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <HomeSectionHeader
            id="home-tour-packages"
            title="Tour packages"
            accentClass="bg-primary"
            href="/trips"
            linkLabel="View all tour packages"
          />

          {loadingTrips ? (
            <div className={CARD_ROW}>
              {[...Array(3)].map((_, i) => (
                <div key={i} className={CARD_SLOT}>
                  <MarketplaceCardSkeleton />
                </div>
              ))}
            </div>
          ) : operatorTrips.length === 0 ? (
            <TripsEmptyState variant="operator" />
          ) : (
            <div className={CARD_ROW}>
              {operatorTrips.map((trip) => (
                <div key={trip.trip_id} className={CARD_SLOT}>
                  <MarketplaceTripCard
                    trip={trip}
                    onOpenOrganizerModal={setSelectedModalOrganizer}
                    variant="operator"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* =========================================================================
          3. COMMUNITY TRIPS (Using Common MarketplaceTripCard)
          ========================================================================= */}
        <section aria-labelledby="home-community-trips" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <HomeSectionHeader
            id="home-community-trips"
            title="Community trips"
            accentClass="bg-[hsl(var(--community))]"
            href="/community-trips"
            linkLabel="View all community trips"
            linkClass="text-[hsl(var(--community))]"
          />

          {loadingTrips ? (
            <div className={CARD_ROW}>
              {[...Array(3)].map((_, i) => (
                <div key={i} className={CARD_SLOT}>
                  <MarketplaceCardSkeleton />
                </div>
              ))}
            </div>
          ) : communityTrips.length === 0 ? (
            <TripsEmptyState variant="community" />
          ) : (
            <div className={CARD_ROW}>
              {communityTrips.map((trip) => (
                <div key={trip.trip_id || trip.id} className={CARD_SLOT}>
                  <MarketplaceTripCard
                    trip={trip}
                    onOpenOrganizerModal={setSelectedModalOrganizer}
                    variant="community"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* =========================================================================
          4. DESTINATIONS
          ========================================================================= */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <div className="caption font-bold uppercase tracking-wider text-primary mb-1">
                DESTINATIONS
              </div>
              <h2 className="heading-h2 dark:text-[#2E2E2E]">Where will you go next?</h2>
              <p className="subtitle mt-1">
                Explore trending regions and iconic trails across India.
              </p>
            </div>
            <Link
              to="/destinations"
              className="hidden md:inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline group"
            >
              <span>Explore All Destinations</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {destinations.map((dest) => (
              <Link
                key={dest.slug}
                to={`/destinations/${dest.slug}`}
                className="group rounded-2xl overflow-hidden border border-border bg-card flex flex-col shadow-xs hover:shadow-md transition-all"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                    <div className="font-bold text-sm leading-tight group-hover:text-primary transition-colors">
                      {dest.name}
                    </div>
                    <div className="text-[10px] text-white/80">{dest.state}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>



          <div className="mt-6 text-center md:hidden">
            <Link to="/destinations" className="btn btn-outline btn-md w-full justify-center dark:text-black">
              Explore All Destinations
            </Link>
          </div>
        </section>

        {/* =========================================================================
          5. ONE PLACE. MORE WAYS TO TRAVEL. (Warm Sand Surface with Pure White Cards)
          ========================================================================= */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl p-8 sm:p-12 bg-[#FAF7F2] dark:bg-card/40 border border-[#EADBCE]/80">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <div className="caption font-bold uppercase tracking-wider text-primary mb-1">
                WHY MYGROUPTRIP
              </div>
              <h2 className="heading-h2">One place. More ways to travel.</h2>
              <p className="subtitle mt-1 text-muted-foreground">
                Authentic departures, verified tour operators, and passionate travelers together.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Point 1: Choose */}
              <div className="p-7 rounded-2xl border border-border bg-white dark:bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] hover:shadow-md transition-all space-y-3 text-center sm:text-left">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto sm:mx-0">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="heading-h3 text-foreground">Choose</h3>
                <p className="body text-muted-foreground leading-relaxed text-sm">
                  Find trips that match your plans.
                </p>
              </div>

              {/* Point 2: Connect */}
              <div className="p-7 rounded-2xl border border-border bg-white dark:bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] hover:shadow-md transition-all space-y-3 text-center sm:text-left">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto sm:mx-0">
                  <Users2 className="w-6 h-6" />
                </div>
                <h3 className="heading-h3 text-foreground">Connect</h3>
                <p className="body text-muted-foreground leading-relaxed text-sm">
                  Travel with people who share your journey.
                </p>
              </div>

              {/* Point 3: Go */}
              <div className="p-7 rounded-2xl border border-border bg-white dark:bg-card shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] hover:shadow-md transition-all space-y-3 text-center sm:text-left">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto sm:mx-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="heading-h3 text-foreground">Go</h3>
                <p className="body text-muted-foreground leading-relaxed text-sm">
                  Book your trip and get ready to travel.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
          6. FINAL CTA
          ========================================================================= */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl p-10 sm:p-16 bg-gradient-to-br from-[#0B1220] via-[#111C30] to-[#0B1220] text-white text-center relative overflow-hidden border border-white/10 shadow-2xl">
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <h2 className="heading-h2 text-white">
                Your next journey is waiting.
              </h2>
              <p className="subtitle text-slate-300">
                Explore trips. Choose your path. Start your journey.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <Link to="/trips" className="btn btn-primary btn-lg btn-pill px-8">
                  Explore Tour Packages
                </Link>
                <Link
                  to="/community-trips"
                  className="btn btn-outline-white btn-lg btn-pill px-8"
                >
                  Create a Community Trip
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* =========================================================================
        OPERATOR & COMMUNITY HOST PROFILE POPUP MODAL
        ========================================================================= */}
      <TripOrganizerModal
        isOpen={Boolean(selectedModalOrganizer)}
        onClose={() => setSelectedModalOrganizer(null)}
        organizer={selectedModalOrganizer}
        allTrips={allFetchedTrips}
      />
    </>
  );
}
