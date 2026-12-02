import React from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";
import { DestinationInfo } from "@/types/marketplace";

interface DestinationCardProps {
  destination: DestinationInfo;
}

/** Destination tile (Option B): photo-led, name over the image, top spots below. */
export const DestinationCard: React.FC<DestinationCardProps> = ({ destination }) => {
  const spots = Array.isArray(destination.touristSpots) ? destination.touristSpots : [];
  return (
    <Link
      to={`/destinations/${destination.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white text-slate-900 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)]"
    >
      <div className="relative h-56 w-full shrink-0 overflow-hidden bg-slate-700">
        <img
          src={destination.cover}
          alt={destination.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" aria-hidden="true" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-800 backdrop-blur">{destination.region}</span>
        <span className="absolute bottom-4 left-4 right-4 text-white">
          <span className="block text-2xl font-extrabold tracking-[-0.02em]">{destination.name}</span>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-slate-200"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{destination.state}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{destination.tagline}</p>
        {spots.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {spots.slice(0, 3).map((spot) => (
              <span key={spot} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">{spot}</span>
            ))}
            {spots.length > 3 && <span className="px-1 py-1 text-[11px] font-semibold text-slate-500">+{spots.length - 3} more</span>}
          </div>
        )}
        <span className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-extrabold text-[#E8481C]">
          See trips & guide
          <span className="grid h-8 w-8 place-items-center rounded-full bg-orange-50 transition-colors group-hover:bg-[#FF5A2C] group-hover:text-white"><ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </span>
      </div>
    </Link>
  );
};
