import React, { useMemo, useState } from "react";
import { MapPin, CalendarDays, Gauge, Waves, Wind, Mountain, Snowflake, Sparkles, ArrowRight } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { partnerBaseUrl } from "@/lib/partnerGateway";
import HomeTripCard from "./HomeTripCard";
import { isActiveCommunityTrip as isCommunityTrip } from "@/lib/tripClassification";
import { unsplash, PHOTO, ADVENTURES, ADVENTURE_TYPES } from "./homeData";

/*
 * Adventure activities (client: "make it more attractive"). Immersive dark band with
 * activity-type filters, large photo tiles (location, season, level), and any live
 * adventure trips that can already be booked.
 */

const TYPE_ICON = { All: Sparkles, Water: Waves, Air: Wind, Land: Mountain, Snow: Snowflake };

export default function AdventureSection({ liveTrips = [], onOpenOrganizer }) {
  const [type, setType] = useState("All");
  const list = useMemo(() => (type === "All" ? ADVENTURES : ADVENTURES.filter((a) => a.type === type)), [type]);
  const partnerUrl = partnerBaseUrl();

  return (
    <section aria-labelledby="home-adv" className="relative mt-16 overflow-hidden bg-[#051B24] text-white sm:mt-20">
      <img src={unsplash(PHOTO.river, 1800)} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <span className="absolute inset-0 bg-gradient-to-b from-[#051B24]/70 via-[#051B24]/85 to-[#051B24]" aria-hidden="true" />
      <span className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.28)_0%,rgba(34,211,238,0)_70%)]" aria-hidden="true" />
      <span className="pointer-events-none absolute -left-40 bottom-0 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,90,44,0.22)_0%,rgba(255,90,44,0)_70%)]" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" aria-hidden="true" /> Adventure activities · launching soon
            </span>
            <h2 id="home-adv" className="mt-4 text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[32px]">
              Your next <span className="bg-gradient-to-r from-[#FF8A5C] to-[#FFD166] bg-clip-text text-transparent">adrenaline rush</span> starts here
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              Rafting, paragliding, scuba, snow treks and more, with licensed local organisers. See the location, season and level before you book.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/adventure-trips" className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-orange-50">
              Explore adventure trips <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a href={`${partnerUrl}/login?register=true`} className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
              List your activity
            </a>
          </div>
        </div>

        <div role="group" aria-label="Filter activities" className="mt-8 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {ADVENTURE_TYPES.map((t) => {
            const Icon = TYPE_ICON[t];
            const on = type === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setType(t)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-300 ${on ? "bg-white text-slate-900 shadow-[0_8px_20px_rgba(0,0,0,0.25)]" : "border border-white/20 text-slate-200 hover:border-white/50 hover:bg-white/5"}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {t === "All" ? "All activities" : t}
              </button>
            );
          })}
        </div>

        <div className="-mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:auto-rows-[220px] sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:auto-rows-[240px] lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {list.map((a, i) => {
            const big = i === 0 && list.length > 2;
            // Keep rows full: a lone last tile (6 items) or a pair spans the width.
            const wide = (list.length === 6 && i === 5) ? "sm:col-span-2 lg:col-span-4" : list.length <= 2 ? "lg:col-span-2" : "";
            const Icon = TYPE_ICON[a.type] || Sparkles;
            return (
              <Link
                key={a.id}
                to="/adventure-trips"
                className={`group relative flex h-[220px] w-[78%] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[22px] bg-slate-800 p-5 sm:h-auto sm:w-auto ring-1 ring-white/10 transition-transform duration-500 hover:-translate-y-1 animate-[fadeUp_500ms_ease-out_both] ${big ? "sm:col-span-2 lg:row-span-2" : wide}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <img src={unsplash(a.img, big ? 1400 : 800)} alt={`${a.title} in ${a.place}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                <span className="absolute inset-0 bg-gradient-to-t from-[#051B24] via-[#051B24]/40 to-transparent" aria-hidden="true" />
                <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur-md">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {a.type}
                </span>
                <span className="absolute right-4 top-4 rounded-full bg-[#FF5A2C] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide">Soon</span>
                <span className="relative flex flex-col gap-2">
                  <span className={`font-semibold leading-tight tracking-[-0.02em] ${big ? "text-2xl sm:text-[28px]" : "text-lg"}`}>{a.title}</span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-200"><MapPin className="h-4 w-4 text-[#FF8A5C]" aria-hidden="true" />{a.place}</span>
                  <span className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-medium">
                    <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{a.season}</span>
                    <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur"><Gauge className="h-3.5 w-3.5" aria-hidden="true" />{a.level}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        {liveTrips.length > 0 && (
          <div className="mt-12">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-lg font-semibold sm:text-xl">Adventure trips you can book now</h3>
              <Link to="/adventure-trips" className="text-sm font-semibold text-cyan-200 hover:text-white">See all →</Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {liveTrips.slice(0, 3).map((t) => (
                <HomeTripCard key={t.trip_id || t.id || t.slug} trip={t} isCommunity={isCommunityTrip(t)} onOpenOrganizer={onOpenOrganizer} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
