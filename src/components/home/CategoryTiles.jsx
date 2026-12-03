import React from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { Category3D } from "./HomeIcons";

/*
 * Phone-only category grid in the Cleartrip / MakeMyTrip style: two large tiles,
 * then three small ones. Subtitles describe what each section is (no made-up offers).
 */
const BIG = [
  { id: "packages", title: "Tour Packages", sub: "Verified operators", to: "/trips", strip: "Fixed dates, group prices" },
  { id: "community", title: "Community Trips", sub: "Free to join", to: "/community-trips" },
];
const SMALL = [
  { id: "events", title: "Events", sub: "Gigs & meetups", to: "/events" },
  { id: "adventures", title: "Adventures", sub: "Rafting & more", to: "/adventure-trips", badge: "NEW" },
  { id: "weekend", title: "Weekend", sub: "2–3 day trips", to: "/weekend-trips" },
];

const card = "relative flex flex-col rounded-[20px] border border-slate-100 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.08)] transition-transform active:scale-[0.98]";

export default function CategoryTiles() {
  return (
    <nav aria-label="Browse by category" className="px-4 pt-4 md:hidden">
      <div className="grid grid-cols-2 gap-3">
        {BIG.map((t) => (
          <Link key={t.id} to={t.to} className={`${card} overflow-hidden p-4`}>
            <Category3D name={t.id} size={56} />
            <span className="mt-3 text-[17px] font-semibold leading-tight text-slate-900">{t.title}</span>
            <span className="mt-0.5 text-[13px] text-slate-500">{t.sub}</span>
            {t.strip && (
              <span className="-mx-4 -mb-4 mt-3 bg-gradient-to-r from-orange-50 to-transparent px-4 py-1.5 text-[12px] font-medium text-[#E8481C]">{t.strip}</span>
            )}
          </Link>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {SMALL.map((t) => (
          <Link key={t.id} to={t.to} className={`${card} p-3`}>
            {t.badge && (
              <span className="absolute -top-2 right-3 rounded-md bg-[#FF5A2C] px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.badge}</span>
            )}
            <Category3D name={t.id} size={44} />
            <span className="mt-2.5 text-[15px] font-semibold leading-tight text-slate-900">{t.title}</span>
            <span className="mt-0.5 text-[12px] text-slate-500">{t.sub}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
