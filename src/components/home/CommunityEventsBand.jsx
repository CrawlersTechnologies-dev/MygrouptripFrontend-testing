import React from "react";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { getFallbackTripImage } from "@/services/marketplace/trips.service";
import { getPublicTripUrl, formatDisplayDate } from "@/lib/utils";
import { imagesOf } from "@/components/home/HomeTripCard";
import { unsplash, PHOTO } from "@/components/home/homeData";

/*
 * Option B "Community + events" band: community trips as list rows on the left,
 * events as a 2-column card grid on the right (stacked on smaller screens).
 * Live data only; each side has its own empty state.
 */

function CommunityRow({ trip, nearLabel }) {
  const title = trip.title || trip.name || "Community trip";
  const where = trip.destination || trip.location || trip.start_location || "India";
  const img = imagesOf(trip, getFallbackTripImage(where, title))[0];
  const host = trip.host_name || trip.leader_name || trip.host_person_name || "Community host";
  const rawDate = trip.travel_date || trip.start_date || trip.departure_date;
  const date = rawDate && !String(rawDate).toLowerCase().includes("upcoming") ? formatDisplayDate(rawDate) : "";
  const capacity = getSeatCapacity(trip);
  const seatsLeft = getSeatsLeft(trip);
  const joined = Number(trip.member_count ?? (capacity && seatsLeft != null ? capacity - seatsLeft : 0)) || 0;
  const pct = capacity ? Math.min(100, Math.round((joined / capacity) * 100)) : 0;

  return (
    <Link
      to={getPublicTripUrl(trip)}
      className="group flex items-center gap-4 rounded-[18px] border border-slate-200 bg-white p-2.5 text-slate-900 transition-shadow hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
    >
      <span className="relative h-[104px] w-[120px] shrink-0 overflow-hidden rounded-[14px] bg-slate-700 sm:w-[150px]">
        <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {nearLabel && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-slate-800">{nearLabel}</span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-xs font-bold text-slate-500">
          Hosted by {host}
          {date && ` · ${date}`}
        </span>
        <span className="line-clamp-2 text-base font-extrabold leading-snug sm:text-lg">{title}</span>
        {capacity ? (
          <span className="flex items-center gap-2.5">
            <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-indigo-100 sm:w-[120px]">
              <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
            </span>
            <span className="text-xs font-bold text-indigo-700">
              {joined}/{capacity} joined
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-1 truncate text-xs font-semibold text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
            {where}
          </span>
        )}
      </span>
      <span className="hidden shrink-0 flex-col items-end gap-2 pr-2 sm:flex">
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700">Free to join</span>
        <span className="text-sm font-extrabold text-indigo-700">Request →</span>
      </span>
    </Link>
  );
}

function EventTile({ evt, formatEventDate }) {
  const d = evt.start_date ? new Date(evt.start_date) : null;
  const validDate = d && !Number.isNaN(d.getTime());
  const price = evt.price_label || (evt.event_type === "paid" ? "Paid" : "Free");
  const place = [evt.venue_name, evt.city].filter(Boolean).join(", ") || "Online";
  const host = evt.host_name || evt.organizer_name || evt.organiser_name || "";

  return (
    <Link
      to={`/events/${evt.event_id}`}
      className="group flex flex-col overflow-hidden rounded-[18px] border border-slate-200 bg-white text-slate-900 transition-shadow hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
    >
      <span className="relative block h-[110px] bg-amber-100">
        {evt.cover_thumbnail && (
          <img src={evt.cover_thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
        {validDate && (
          <span className="absolute left-2.5 top-2.5 rounded-[10px] bg-white px-2 py-1 text-center leading-tight">
            <span className="block text-[10px] font-extrabold uppercase text-amber-700">{d.toLocaleString("en-IN", { month: "short" })}</span>
            <span className="block text-lg font-extrabold">{d.getDate()}</span>
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 text-[15px] font-extrabold leading-tight">{evt.title}</span>
        <span className="flex items-center gap-1 truncate text-xs font-semibold text-slate-600">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          {formatEventDate(evt.start_date, evt.start_time, evt.end_date)}
        </span>
        <span className="truncate text-xs font-semibold text-slate-600">
          {place} · {price}
        </span>
        {host && (
          <span className="mt-auto flex items-center gap-1 truncate pt-1 text-xs font-bold text-slate-500">
            <UserRound className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            Hosted by {host}
          </span>
        )}
      </span>
    </Link>
  );
}

function RowSkeleton() {
  return <div className="h-[126px] animate-pulse rounded-[18px] bg-white" />;
}

export default function CommunityEventsBand({ loading, community, nearLabel, eventsLoading, events, planTrip, formatEventDate, SectionHead }) {
  return (
    <section className="mt-16 bg-slate-50 sm:mt-20">
      <div className="mx-auto flex max-w-7xl flex-wrap gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:gap-7 lg:px-8">
        <div className="min-w-0 flex-[1_1_560px]">
          <SectionHead
            title="Open community trips"
            sub="Free to join. Request a spot and the host approves the group."
            action={<Link to="/community-trips" className="text-sm font-extrabold text-indigo-700 hover:text-indigo-900">See all →</Link>}
          />
          {loading ? (
            <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <RowSkeleton key={i} />)}</div>
          ) : community.length === 0 ? (
            <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white sm:flex-row">
              <div className="flex flex-1 flex-col justify-center p-7">
                <span className="self-start rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#E8481C]">Free to join</span>
                <p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Start the next community trip</p>
                <p className="mt-2 text-slate-600">No open groups right now. Plan a trip, set the dates and let travellers who like the same things join you, free.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={planTrip} className="h-11 rounded-xl bg-[#FF5A2C] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#E8481C]">+ Plan a trip</button>
                  <Link to="/community-trips" className="flex h-11 items-center rounded-xl border-[1.5px] border-slate-200 px-5 text-sm font-extrabold text-slate-800 hover:border-slate-300">Browse community trips</Link>
                </div>
              </div>
              <img src={unsplash(PHOTO.ladakh, 700)} alt="" loading="lazy" className="hidden w-[38%] object-cover sm:block" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {community.map((t) => (
                <CommunityRow key={t.trip_id || t.id || t.slug} trip={t} nearLabel={nearLabel(t)} />
              ))}
            </div>
          )}
        </div>

        <div id="events" className="min-w-0 flex-[1_1_400px]">
          <SectionHead
            title="Events near you"
            sub="Festivals, concerts and meetups, with hosts and prices up front."
            action={<Link to="/events" className="text-sm font-extrabold text-amber-700 hover:text-amber-900">All events →</Link>}
          />
          {eventsLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[220px] animate-pulse rounded-[18px] bg-white" />)}</div>
          ) : events.length === 0 ? (
            <Link to="/events" className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl bg-slate-700 p-7 text-white">
              <img src={unsplash(PHOTO.varanasi, 1000)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent" aria-hidden="true" />
              <span className="relative text-2xl font-extrabold">No events near you yet</span>
              <span className="relative mt-1 text-sm text-slate-200">New festivals, concerts and meetups are added every week.</span>
              <span className="relative mt-4 self-start rounded-xl bg-[#FF5A2C] px-5 py-2.5 text-sm font-extrabold text-white transition-colors group-hover:bg-[#E8481C]">Browse all events →</span>
            </Link>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {events.map((evt) => (
                <EventTile key={evt.event_id} evt={evt} formatEventDate={formatEventDate} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
