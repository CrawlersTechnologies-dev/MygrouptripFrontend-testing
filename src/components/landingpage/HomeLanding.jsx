import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, MapPin, ShieldCheck, ArrowRight } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { tripsService } from "@/services/marketplace/trips.service";
import { getExploreEvents } from "@/lib/api";
import { isActiveCommercialTrip, isActiveCommunityTrip } from "@/lib/tripClassification";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import { allIndiaDestinations } from "@/data/destinations.data";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import TripOrganizerModal from "@/components/modals/TripOrganizerModal";
import { usePlanTrip } from "@/components/home/HomeHeader";
import HomeTripCard from "@/components/home/HomeTripCard";
import HomeSearch from "@/components/home/HomeSearch";
import AdventureSection from "@/components/home/AdventureSection";
import FeedbackSection from "@/components/home/FeedbackSection";
import CommunityEventsBand from "@/components/home/CommunityEventsBand";
import AutoScrollRow from "@/components/home/AutoScrollRow";
import CategoryTiles from "@/components/home/CategoryTiles";
import {
  unsplash, PHOTO, HERO_SLIDES, TRIP_LENGTHS, MOSAIC, CITIES, ADVENTURE_KEYWORDS,
} from "@/components/home/homeData";

/*
 * Homepage — Option B ("photo-first search"), approved by the client, updated with the
 * Meeting Notes & Change Confirmation document:
 *  - hero slider with 3 images; the four categories shown clearly; search + filters
 *  - location permission / city picker drives "near you" listings (trips and events)
 *  - organiser name and company / individual badges on cards; save, share, offers
 *  - community trips are free to join, with capacity shown
 *  - events show host, exact date, amount and location
 *  - adventure section (immersive, filterable, live adventure trips); partner navigation kept separate
 *  - feedback section: approved traveller feedback + "share your feedback" (2 Dec)
 *  - no app-promotion section; light footer with social links and a currency picker
 * Live data: tripsService.fetchExploreTrips() and getExploreEvents(). No made-up listings.
 */

const lower = (v) => String(v || "").toLowerCase();

function tripDays(trip) {
  const explicit = Number(trip.duration_days || trip.days || trip.duration);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const start = trip.start_date || trip.travel_date;
  const end = trip.end_date;
  if (start && end) {
    const d = Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
    if (Number.isFinite(d) && d > 0) return d;
  }
  return null;
}

function tripTime(trip) {
  const t = new Date(trip.travel_date || trip.start_date || trip.departure_date || "").getTime();
  return Number.isFinite(t) ? t : Number.MAX_SAFE_INTEGER;
}

function tripPrice(trip) {
  return Number(trip.starting_price ?? trip.unit_price ?? trip.price_per_person ?? trip.price ?? 0) || 0;
}

function fillRatio(trip) {
  const cap = getSeatCapacity(trip);
  const left = getSeatsLeft(trip);
  return cap && left != null ? (cap - left) / cap : 0;
}

/** "Sat, 19 Dec 2026 · 5:00 PM" (exact event date, change document item 5). */
function formatEventDate(date, time, end) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "Date to be announced";
  let out = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  if (time && /^\d{1,2}:\d{2}/.test(time)) {
    const [h, m] = time.split(":").map(Number);
    const t = new Date(2000, 0, 1, h, m);
    out += ` · ${t.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
  }
  const e = end ? new Date(end) : null;
  if (e && !Number.isNaN(e.getTime()) && e.toDateString() !== d.toDateString()) {
    out += ` – ${e.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
  }
  return out;
}

/** A trip counts as "near" when its start point or place mentions the user's city or state. */
function isNear(trip, loc) {
  const city = lower(loc?.city);
  const state = lower(loc?.state);
  if (!city && !state) return false;
  const hay = [trip.start_location, trip.pickup_location, trip.location, trip.destination, trip.city, trip.state].map(lower).join(" | ");
  return (city && city !== "nearby" && hay.includes(city)) || (state && hay.includes(state));
}

function SectionHead({ title, sub, action, center = false }) {
  return (
    <div className={`mb-6 flex flex-wrap items-end gap-3 ${center ? "flex-col items-center text-center" : "justify-between"}`}>
      <div>
        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-slate-900 sm:text-[28px]">{title}</h2>
        {sub && <p className="mt-1 text-sm text-slate-500 sm:text-[15px]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Hero slider ---------- */
function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = HERO_SLIDES.length;
  const go = useCallback((n) => setIndex((i) => (i + n + count) % count), [count]);

  // Slides change on their own every 5 seconds; hovering pauses them.
  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => go(1), 5000);
    return () => clearInterval(t);
  }, [paused, go, index]);

  const slide = HERO_SLIDES[index];
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured trips"
      className="relative mx-4 mt-4 h-[330px] overflow-hidden rounded-[22px] bg-slate-800 md:mx-0 md:mt-0 md:h-[540px] md:rounded-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {HERO_SLIDES.map((s, i) => (
        <img
          key={s.id}
          src={unsplash(s.img, 1800)}
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
          fetchPriority={i === 0 ? "high" : "low"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out ${i === index ? "opacity-100 animate-[heroZoom_6s_ease-out_both]" : "opacity-0"}`}
        />
      ))}
      <span className="absolute inset-0 bg-gradient-to-r from-slate-900/80 via-slate-900/40 to-slate-900/5" aria-hidden="true" />
      <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-900/50 to-transparent" aria-hidden="true" />

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-14 text-white sm:px-6 md:justify-center md:pb-28 lg:px-8">
        <span className="hidden items-center gap-2 self-start rounded-full border border-white/30 bg-white/15 px-3.5 py-2 text-[13px] font-medium backdrop-blur md:flex">
          <ShieldCheck className="h-4 w-4 text-[#FF8A5C]" aria-hidden="true" />
          Every operator is verified before they can list
        </span>
        <div key={slide.id} className="animate-[fadeUp_700ms_ease-out]">
          <h1 className="max-w-2xl text-[24px] md:mt-3 font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[42px]">{slide.title}</h1>
          <p className="mt-3 hidden max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base md:block">{slide.text}</p>
          <Link to={slide.cta.to} className="mt-4 inline-flex self-start md:mt-6 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-orange-50">
            {slide.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="absolute bottom-14 right-4 hidden items-center gap-2 md:bottom-32 md:right-8 md:flex">
        <span className="mr-2 hidden text-xs font-semibold text-white/80 sm:inline">{slide.place}, India</span>
        <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-slate-900/30 text-white backdrop-blur hover:bg-slate-900/60">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-slate-900/30 text-white backdrop-blur hover:bg-slate-900/60">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2 md:bottom-[136px]">
        {HERO_SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show slide ${i + 1}: ${s.place}`}
            aria-current={i === index}
            className={`h-2.5 rounded-full transition-all duration-300 ${i === index ? "w-8 bg-white" : "w-2.5 bg-white/55 hover:bg-white/80"}`}
          />
        ))}
      </div>
    </section>
  );
}

/* ---------- Location bar ---------- */
function LocationChip({ location, loading, onDetect, onPick }) {
  const city = location?.city && location.city !== "Nearby" ? location.city : "";
  return (
    <label className="relative flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white pl-3 pr-2 text-[13px] font-medium text-slate-800 hover:border-[#FF5A2C]">
      <MapPin className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />
      <span className="max-w-[110px] truncate">{loading ? "Finding you…" : city || "Your city"}</span>
      <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
      <select
        value=""
        aria-label="Choose your city"
        onChange={(e) => {
          if (e.target.value === "__detect") return onDetect();
          const c = CITIES.find((x) => x.city === e.target.value);
          if (c) onPick(c);
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="" disabled>Trips near…</option>
        <option value="__detect">Use my location</option>
        {CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
      </select>
    </label>
  );
}

/* ---------- Page ---------- */
export default function HomeLanding() {
  const planTrip = usePlanTrip();
  const { location, loading: locLoading, detectCurrentLocation, setManualLocation } = useSmartLocation();

  const [loading, setLoading] = useState(true);
  const [allTrips, setAllTrips] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [lengthFilter, setLengthFilter] = useState("any");
  const [sort, setSort] = useState("soonest");
  const [organizer, setOrganizer] = useState(null);

  useEffect(() => {
    let alive = true;
    tripsService
      .fetchExploreTrips()
      .then((list) => alive && setAllTrips(Array.isArray(list) ? list : []))
      .catch(() => alive && setAllTrips([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Events near the user (the events API sorts by distance when given coordinates).
  const lat = location?.latitude;
  const lng = location?.longitude;
  useEffect(() => {
    let alive = true;
    setEventsLoading(true);
    const params = lat != null && lng != null ? { user_lat: lat, user_lng: lng, sort: "nearest" } : {};
    const toList = (data) => (Array.isArray(data) ? data : data?.events || data?.items || []);
    getExploreEvents(params)
      .then(async (data) => {
        let list = toList(data);
        // Nothing close by: show upcoming events anywhere instead of an empty block.
        if (list.length === 0 && params.user_lat != null) list = toList(await getExploreEvents({}).catch(() => []));
        if (alive) setEvents(list.slice(0, 4));
      })
      .catch(() => alive && setEvents([]))
      .finally(() => alive && setEventsLoading(false));
    return () => {
      alive = false;
    };
  }, [lat, lng]);

  const packages = useMemo(() => {
    const range = TRIP_LENGTHS.find((l) => l.id === lengthFilter) || TRIP_LENGTHS[0];
    let list = allTrips.filter((t) => isActiveCommercialTrip(t));
    if (lengthFilter !== "any") {
      list = list.filter((t) => {
        const d = tripDays(t);
        return d === null || (d >= range.min && d <= range.max);
      });
    }
    const sorters = {
      soonest: (a, b) => tripTime(a) - tripTime(b),
      price: (a, b) => (tripPrice(a) || Infinity) - (tripPrice(b) || Infinity),
      filling: (a, b) => fillRatio(b) - fillRatio(a),
    };
    list = [...list].sort(sorters[sort] || sorters.soonest);
    // Nearby departures first (stable within each group).
    list = [...list.filter((t) => isNear(t, location)), ...list.filter((t) => !isNear(t, location))];
    return list.slice(0, 12);
  }, [allTrips, lengthFilter, sort, location]);

  const community = useMemo(() => {
    const list = allTrips.filter((t) => isActiveCommunityTrip(t)).sort((a, b) => tripTime(a) - tripTime(b));
    return [...list.filter((t) => isNear(t, location)), ...list.filter((t) => !isNear(t, location))].slice(0, 3);
  }, [allTrips, location]);

  const adventureTrips = useMemo(
    () =>
      allTrips.filter((t) => {
        if (!isActiveCommercialTrip(t) && !isActiveCommunityTrip(t)) return false;
        const hay = [t.title, t.category, t.trip_category, t.trip_type, ...(Array.isArray(t.tags) ? t.tags : [])].map(lower).join(" ");
        return ADVENTURE_KEYWORDS.some((k) => hay.includes(k));
      }),
    [allTrips]
  );

  const nearLabel = (t) => (isNear(t, location) && location?.city ? `Near ${location.city}` : "");

  return (
    <div className="bg-white text-slate-900">
      <style>{"@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes popIn{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}@keyframes heroZoom{from{transform:scale(1.08)}to{transform:scale(1)}}"}</style>
      <CategoryTiles />
      <HeroSlider />
      <HomeSearch />
      {/* Tour packages (live) */}
      <section aria-labelledby="home-packages" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-14 lg:px-8">
        <SectionHead
          title={<span id="home-packages">Tour packages departing soon</span>}
          action={<Link to="/trips" className="text-sm font-semibold text-[#E8481C] hover:text-[#B93A14]">View all →</Link>}
        />
        <div className="-mx-4 mb-5 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
          <LocationChip
            location={location}
            loading={locLoading}
            onDetect={() => detectCurrentLocation(false)}
            onPick={(c) => setManualLocation({ ...c, country: "India" })}
          />
          {TRIP_LENGTHS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={lengthFilter === l.id}
              onClick={() => setLengthFilter(l.id)}
              className={`min-h-[36px] whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${lengthFilter === l.id ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-500"}`}
            >
              {l.label}
            </button>
          ))}
          <span className="flex-1" />
          <label className="flex items-center gap-2 text-[13px] text-slate-500">
            <span className="hidden sm:inline">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort packages" className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-[13px] font-medium text-slate-900">
              <option value="soonest">Departing soonest</option>
              <option value="price">Price: low to high</option>
              <option value="filling">Seats filling fast</option>
            </select>
          </label>
        </div>
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <MarketplaceCardSkeleton key={i} />)}</div>
        ) : packages.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center">
            <p className="text-lg font-semibold">No departures match this trip length yet</p>
            <p className="mt-1 text-slate-600">Try another length, or browse all tour packages.</p>
            <Link to="/trips" className="mt-4 inline-flex rounded-xl bg-[#FF5A2C] px-4 py-2.5 text-sm font-semibold text-white">Browse packages</Link>
          </div>
        ) : (
          <AutoScrollRow label="Tour packages departing soon">
            {packages.map((t) => (
              <HomeTripCard key={t.trip_id || t.id || t.slug} trip={t} nearLabel={nearLabel(t)} onOpenOrganizer={setOrganizer} />
            ))}
          </AutoScrollRow>
        )}
      </section>

      {/* Destinations: one compact row */}
      <section aria-labelledby="home-dest" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-16 lg:px-8">
        <SectionHead
          title={<span id="home-dest">Where groups are heading</span>}
          action={<Link to="/destinations" className="text-sm font-semibold text-[#E8481C] hover:text-[#B93A14]">All destinations →</Link>}
        />
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {MOSAIC.map((slug) => {
            const d = allIndiaDestinations[slug];
            if (!d) return null;
            return (
              <Link
                key={slug}
                to={`/destinations/${slug}`}
                className="group relative flex h-[150px] w-[42%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[18px] bg-slate-700 p-3.5 text-white sm:h-[170px] sm:w-auto"
              >
                <img src={unsplash(PHOTO[slug] || PHOTO.ladakh, 600)} alt={d.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" aria-hidden="true" />
                <span className="relative text-base font-semibold">{d.name}</span>
                <span className="relative text-xs text-slate-200">{d.state}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Community trips + events (live) */}
      <CommunityEventsBand
        loading={loading}
        community={community}
        nearLabel={nearLabel}
        eventsLoading={eventsLoading}
        events={events}
        planTrip={planTrip}
        formatEventDate={formatEventDate}
        SectionHead={SectionHead}
      />

      <AdventureSection liveTrips={adventureTrips} onOpenOrganizer={setOrganizer} />

      <FeedbackSection />

      <TripOrganizerModal isOpen={Boolean(organizer)} onClose={() => setOrganizer(null)} organizer={organizer} allTrips={allTrips} />
    </div>
  );
}
