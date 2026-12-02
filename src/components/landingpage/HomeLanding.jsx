import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, LocateFixed, ShieldCheck, BadgeCheck, UserRound, Lock, MessageCircle, RotateCcw, CalendarDays, ArrowRight, Check } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { tripsService } from "@/services/marketplace/trips.service";
import { getExploreEvents } from "@/lib/api";
import { isActiveCommercialTrip, isActiveCommunityTrip } from "@/lib/tripClassification";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import { allIndiaDestinations } from "@/data/destinations.data";
import { partnerBaseUrl } from "@/lib/partnerGateway";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import TripOrganizerModal from "@/components/modals/TripOrganizerModal";
import { usePlanTrip } from "@/components/home/HomeHeader";
import HomeTripCard from "@/components/home/HomeTripCard";
import HomeSearch from "@/components/home/HomeSearch";
import AdventureSection from "@/components/home/AdventureSection";
import FeedbackSection from "@/components/home/FeedbackSection";
import CommunityEventsBand from "@/components/home/CommunityEventsBand";
import AutoScrollRow from "@/components/home/AutoScrollRow";
import {
  unsplash, PHOTO, HERO_SLIDES, TRIP_LENGTHS, MOSAIC, PARTNER_TYPES, CITIES, ADVENTURE_KEYWORDS,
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
        <h2 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[36px]">{title}</h2>
        {sub && <p className="mt-1.5 text-base text-slate-600">{sub}</p>}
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
      className="relative h-[440px] overflow-hidden bg-slate-800 sm:h-[540px]"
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

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-4 pb-24 text-white sm:px-6 sm:pb-28 lg:px-8">
        <span className="flex items-center gap-2 self-start rounded-full border border-white/30 bg-white/15 px-3.5 py-2 text-[13px] font-bold backdrop-blur">
          <ShieldCheck className="h-4 w-4 text-[#FF8A5C]" aria-hidden="true" />
          Every operator is verified before they can list
        </span>
        <div key={slide.id} className="animate-[fadeUp_700ms_ease-out]">
          <h1 className="mt-4 max-w-3xl text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[56px]">{slide.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">{slide.text}</p>
          <Link to={slide.cta.to} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 hover:bg-orange-50">
            {slide.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="absolute bottom-24 right-4 flex items-center gap-2 sm:bottom-32 sm:right-8">
        <span className="mr-2 hidden text-xs font-semibold text-white/80 sm:inline">{slide.place}, India</span>
        <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-slate-900/30 text-white backdrop-blur hover:bg-slate-900/60">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-slate-900/30 text-white backdrop-blur hover:bg-slate-900/60">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="absolute bottom-[104px] left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-[136px]">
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
function LocationBar({ location, loading, permissionDenied, onDetect, onPick }) {
  const city = location?.city && location.city !== "Nearby" ? location.city : "";
  return (
    <div className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center gap-3 px-4 sm:px-6 lg:px-8">
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <MapPin className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />
        {city ? <>Showing trips and events near <strong className="text-slate-900">{city}{location?.state ? `, ${location.state}` : ""}</strong></> : "Choose your city to see trips and events near you"}
      </span>
      <button
        type="button"
        onClick={onDetect}
        disabled={loading}
        className="flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:border-[#FF5A2C] disabled:opacity-60"
      >
        <LocateFixed className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />
        {loading ? "Finding you…" : "Use my location"}
      </button>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
        <span className="sr-only">Pick a city</span>
        <select
          value=""
          onChange={(e) => {
            const c = CITIES.find((x) => x.city === e.target.value);
            if (c) onPick(c);
          }}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800"
        >
          <option value="" disabled>Change city</option>
          {CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
        </select>
      </label>
      {permissionDenied && <span className="text-xs font-semibold text-amber-700">Location is blocked in your browser. Pick your city instead.</span>}
    </div>
  );
}

/* ---------- Page ---------- */
export default function HomeLanding() {
  const planTrip = usePlanTrip();
  const { location, loading: locLoading, permissionDenied, detectCurrentLocation, setManualLocation } = useSmartLocation();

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
  const partnerUrl = partnerBaseUrl();

  return (
    <div className="bg-white text-slate-900">
      <style>{"@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes popIn{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}@keyframes heroZoom{from{transform:scale(1.08)}to{transform:scale(1)}}"}</style>
      <HeroSlider />
      <HomeSearch />
      <LocationBar
        location={location}
        loading={locLoading}
        permissionDenied={permissionDenied}
        onDetect={() => detectCurrentLocation(false)}
        onPick={(c) => setManualLocation({ ...c, country: "India" })}
      />

      {/* Destinations mosaic */}
      <section aria-labelledby="home-dest" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-16 lg:px-8">
        <SectionHead
          title={<span id="home-dest">Where groups are heading</span>}
          sub="Popular this season."
          action={<Link to="/destinations" className="text-[15px] font-extrabold text-[#E8481C] hover:text-[#B93A14]">All destinations →</Link>}
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[220px_220px]">
          {MOSAIC.map((slug, i) => {
            const d = allIndiaDestinations[slug];
            if (!d) return null;
            const big = i === 0;
            return (
              <Link
                key={slug}
                to={`/destinations/${slug}`}
                className={`group relative flex flex-col justify-end overflow-hidden rounded-[22px] bg-slate-700 p-4 text-white sm:p-5 ${big ? "col-span-2 h-[260px] lg:row-span-2 lg:h-auto" : "h-[180px] lg:h-auto"}`}
              >
                <img src={unsplash(PHOTO[slug] || PHOTO.ladakh, big ? 1400 : 800)} alt={d.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/10 to-transparent" aria-hidden="true" />
                <span className={`relative font-extrabold tracking-[-0.02em] ${big ? "text-3xl sm:text-4xl" : "text-xl"}`}>{d.name}</span>
                <span className="relative text-[13px] font-semibold text-slate-200">{d.state}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Two ways */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <SectionHead center title="Two ways to go on a group trip" sub="Not sure which one fits? Here's the difference." />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-[26px] border border-orange-100 bg-orange-50/60 sm:flex-row">
            <div className="relative h-48 shrink-0 bg-slate-700 sm:h-auto sm:w-[42%]">
              <img src={unsplash(PHOTO.udaipur, 800)} alt="Lake palace in Udaipur" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="flex flex-col gap-3.5 p-6 sm:p-7">
              <span className="self-start rounded-lg bg-orange-100 px-2.5 py-1.5 text-xs font-extrabold text-[#C2410C]">TOUR PACKAGE</span>
              <h3 className="text-2xl font-extrabold tracking-[-0.01em]">Everything planned by a verified operator</h3>
              <ul className="flex flex-col gap-2.5 text-[15px] font-semibold text-slate-700">
                {["Stays, transport, meals and guide included", "Fixed departure dates and a clear price", "Pay securely, cancel per a clear policy"].map((t) => (
                  <li key={t} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5A2C]" aria-hidden="true" />{t}</li>
                ))}
              </ul>
              <Link to="/trips" className="mt-auto self-start rounded-xl bg-[#FF5A2C] px-[18px] py-3 text-sm font-extrabold text-white hover:bg-[#E8481C]">Browse packages →</Link>
            </div>
          </div>
          <div className="flex flex-col overflow-hidden rounded-[26px] border border-indigo-100 bg-indigo-50/50 sm:flex-row">
            <div className="relative h-48 shrink-0 bg-slate-700 sm:h-auto sm:w-[42%]">
              <img src={unsplash(PHOTO.lake, 800)} alt="Mountain lake camp site" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="flex flex-col gap-3.5 p-6 sm:p-7">
              <span className="self-start rounded-lg bg-indigo-100 px-2.5 py-1.5 text-xs font-extrabold text-indigo-700">COMMUNITY TRIP · FREE TO JOIN</span>
              <h3 className="text-2xl font-extrabold tracking-[-0.01em]">Planned by a traveller, shared with a group</h3>
              <ul className="flex flex-col gap-2.5 text-[15px] font-semibold text-slate-700">
                {["Join someone's trip for free, or host your own", "Chat with the group before you go", "Live location sharing during the trip"].map((t) => (
                  <li key={t} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />{t}</li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2.5">
                <Link to="/community-trips" className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-indigo-700">Find a group →</Link>
                <button type="button" onClick={planTrip} className="rounded-xl border-[1.5px] border-indigo-600 px-4 py-3 text-sm font-extrabold text-indigo-700 hover:bg-indigo-50">+ Plan a trip</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tour packages (live) */}
      <section aria-labelledby="home-packages" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <SectionHead
          title={<span id="home-packages">Tour packages departing soon</span>}
          sub="Compare dates, length, organiser and price side by side."
          action={<Link to="/trips" className="text-[15px] font-extrabold text-[#E8481C] hover:text-[#B93A14]">View all packages →</Link>}
        />
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {TRIP_LENGTHS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={lengthFilter === l.id}
              onClick={() => setLengthFilter(l.id)}
              className={`min-h-[40px] rounded-full px-4 text-sm font-bold transition-colors ${lengthFilter === l.id ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-500"}`}
            >
              {l.label}
            </button>
          ))}
          <span className="flex-1" />
          <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-900">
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
            <p className="text-lg font-extrabold">No departures match this trip length yet</p>
            <p className="mt-1 text-slate-600">Try another length, or browse all tour packages.</p>
            <Link to="/trips" className="mt-4 inline-flex rounded-xl bg-[#FF5A2C] px-4 py-2.5 text-sm font-extrabold text-white">Browse packages</Link>
          </div>
        ) : (
          <AutoScrollRow label="Tour packages departing soon">
            {packages.map((t) => (
              <HomeTripCard key={t.trip_id || t.id || t.slug} trip={t} nearLabel={nearLabel(t)} onOpenOrganizer={setOrganizer} />
            ))}
          </AutoScrollRow>
        )}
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

      {/* Partners */}
      <section aria-labelledby="home-partners" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <SectionHead
          title={<span id="home-partners">List with MyGroupTrip</span>}
          sub="One partner portal for every kind of organiser. Pick what you run."
          action={<a href={`${partnerUrl}/login`} className="text-[15px] font-extrabold text-[#E8481C] hover:text-[#B93A14]">Partner login →</a>}
        />
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
          {PARTNER_TYPES.map((p) => (
            <a key={p.id} href={`${partnerUrl}/login?register=true`} className="group flex flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white text-slate-900 transition-shadow hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
              <span className="relative block h-40 bg-slate-700">
                <img src={unsplash(p.img, 800)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </span>
              <span className="flex flex-1 flex-col gap-2.5 p-5">
                <span className="text-xl font-extrabold">{p.title}</span>
                <span className="text-sm leading-relaxed text-slate-600">{p.desc}</span>
                <span className="mt-auto self-start rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-extrabold text-white">{p.cta} →</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Trust + badges */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid overflow-hidden rounded-[22px] border border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: BadgeCheck, color: "text-sky-700 bg-sky-50", title: "Verified company badge", text: "Shown on organisers whose company documents (PAN, GST) we have checked." },
            { icon: UserRound, color: "text-indigo-700 bg-indigo-50", title: "Individual organiser badge", text: "Shown on individual and social-media organisers, so you know who you're travelling with." },
            { icon: Lock, color: "text-emerald-700 bg-emerald-50", title: "Secure payments", text: "Pay through a trusted gateway. Refunds go back to your account." },
            { icon: RotateCcw, color: "text-amber-700 bg-amber-50", title: "Clear cancellation", text: "See the cancellation policy and what you get back before you book." },
          ].map(({ icon: Icon, color, title, text }) => (
            <div key={title} className="flex gap-3.5 border-b border-slate-200 p-6 last:border-b-0 sm:border-r lg:border-b-0">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="flex flex-col gap-1">
                <span className="text-base font-extrabold">{title}</span>
                <span className="text-[13px] leading-relaxed text-slate-600">{text}</span>
              </span>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm font-semibold text-slate-600">
          <MessageCircle className="h-4 w-4 text-[#FF5A2C]" aria-hidden="true" />
          Every trip comes with a group chat and live location sharing for your group.
        </p>
      </section>

      <TripOrganizerModal isOpen={Boolean(organizer)} onClose={() => setOrganizer(null)} organizer={organizer} allTrips={allTrips} />
    </div>
  );
}
