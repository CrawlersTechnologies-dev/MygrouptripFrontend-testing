import React from "react";
import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { getFallbackTripImage } from "@/services/marketplace/trips.service";
import { getPublicTripUrl, formatDisplayDate } from "@/lib/utils";
import { imagesOf } from "@/components/home/HomeTripCard";
import { unsplash, COMMUNITY_IDEAS, EVENT_KINDS } from "@/components/home/homeData";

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
          <span className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-800">{nearLabel}</span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-xs font-medium text-slate-500">
          Hosted by {host}
          {date && ` · ${date}`}
        </span>
        <span className="line-clamp-2 text-[15px] font-semibold leading-snug sm:text-base">{title}</span>
        {capacity ? (
          <span className="flex items-center gap-2.5">
            <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-indigo-100 sm:w-[120px]">
              <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
            </span>
            <span className="text-xs font-medium text-indigo-700">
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
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Free to join</span>
        <span className="text-sm font-semibold text-indigo-700">Request →</span>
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
            <span className="block text-[10px] font-semibold uppercase text-amber-700">{d.toLocaleString("en-IN", { month: "short" })}</span>
            <span className="block text-lg font-semibold">{d.getDate()}</span>
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 text-[15px] font-semibold leading-tight">{evt.title}</span>
        <span className="flex items-center gap-1 truncate text-xs font-semibold text-slate-600">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
          {formatEventDate(evt.start_date, evt.start_time, evt.end_date)}
        </span>
        <span className="truncate text-xs font-semibold text-slate-600">
          {place} · {price}
        </span>
        {host && (
          <span className="mt-auto flex items-center gap-1 truncate pt-1 text-xs font-medium text-slate-500">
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
            action={<Link to="/community-trips" className="text-sm font-semibold text-indigo-700 hover:text-indigo-900">See all →</Link>}
          />
          {loading ? (
            <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <RowSkeleton key={i} />)}</div>
          ) : community.length === 0 ? (
            <div className="flex flex-col gap-3">
              <p className="rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-900">
                No open groups right now. Start one of these and travellers can request to join, free.
              </p>
              {COMMUNITY_IDEAS.map((idea) => (
                <button
                  key={idea.id}
                  type="button"
                  onClick={planTrip}
                  className="group flex items-center gap-4 rounded-[18px] border border-slate-200 bg-white p-2.5 text-left text-slate-900 transition-shadow hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
                >
                  <span className="relative h-[104px] w-[120px] shrink-0 overflow-hidden rounded-[14px] bg-slate-700 sm:w-[150px]">
                    <img src={unsplash(idea.img, 400)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="truncate text-xs font-medium text-slate-500">Trip idea · {idea.place} · {idea.length}</span>
                    <span className="line-clamp-2 text-[15px] font-semibold leading-snug sm:text-base">{idea.title}</span>
                    <span className="text-xs font-medium text-indigo-700">Be the first host</span>
                  </span>
                  <span className="hidden shrink-0 flex-col items-end gap-2 pr-2 sm:flex">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Free to join</span>
                    <span className="text-sm font-semibold text-[#E8481C]">Host this →</span>
                  </span>
                </button>
              ))}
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
            action={<Link to="/events" className="text-sm font-semibold text-amber-700 hover:text-amber-900">All events →</Link>}
          />
          {eventsLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[220px] animate-pulse rounded-[18px] bg-white" />)}</div>
          ) : events.length === 0 ? (
            <div className="flex flex-col gap-3">
              <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">
                No dated events near you yet. New ones are added every week.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {EVENT_KINDS.map((k) => (
                  <Link
                    key={k.id}
                    to="/events"
                    className="group flex flex-col overflow-hidden rounded-[18px] border border-slate-200 bg-white text-slate-900 transition-shadow hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
                  >
                    <span className="relative block h-[110px] overflow-hidden bg-amber-100">
                      <img src={unsplash(k.img, 500)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    </span>
                    <span className="flex flex-1 flex-col gap-1 p-3">
                      <span className="text-[15px] font-semibold leading-tight">{k.title}</span>
                      <span className="truncate text-xs font-semibold text-slate-600">{k.note}</span>
                      <span className="mt-auto pt-1 text-xs font-semibold text-amber-700">Browse events →</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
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
