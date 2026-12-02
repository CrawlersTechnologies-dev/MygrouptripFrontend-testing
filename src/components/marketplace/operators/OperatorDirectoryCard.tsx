import React, { useState } from "react";
import Link from "next/link";
import { Star, MapPin, CheckCircle2, Building2 } from "lucide-react";
import { TourOperatorProfile } from "@/types/marketplace";
import { getOperatorPublicSlug } from "@/lib/utils";

interface OperatorDirectoryCardProps {
  operator: TourOperatorProfile;
}

export const OperatorDirectoryCard: React.FC<OperatorDirectoryCardProps> = ({ operator }) => {
  // Only real values are shown: no rating until there are reviews, no traveler count until seats are booked.
  const ratingValue = Number(operator.rating);
  const rating = ratingValue > 0 ? ratingValue.toFixed(1) : null;
  const tripsHosted = Number(operator.total_trips) || 0;
  const travelers = Number(operator.total_travelers) || 0;
  const operatorSlug = getOperatorPublicSlug(operator) || operator.slug || operator.id;
  const targetLink = `/tour-operators/${operatorSlug}`;

  const [imgFailed, setImgFailed] = useState(false);
  const imageSrc =
    operator.logo_url ||
    operator.logo ||
    operator.picture ||
    operator.cover_url ||
    operator.cover ||
    (operator as any).avatar_url ||
    "";

  return (
    <article className="group flex h-full flex-col gap-4 rounded-[24px] border border-slate-200 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,23,42,0.10)]">
      <div className="flex items-start gap-4">
        <Link href={targetLink} className="shrink-0" aria-hidden="true" tabIndex={-1}>
          {imageSrc && !imgFailed ? (
            <img src={imageSrc} alt="" onError={() => setImgFailed(true)} className="h-16 w-16 rounded-2xl border border-slate-200 object-cover" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-orange-50 text-2xl font-extrabold text-[#C2410C]">{(operator.name || "T").charAt(0).toUpperCase()}</span>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-extrabold text-slate-900">
            <Link href={targetLink} className="hover:text-[#E8481C]">{operator.name}</Link>
          </h3>
          {operator.location && (
            <p className="mt-0.5 flex items-center gap-1 text-[13px] font-semibold text-slate-500"><MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF5A2C]" aria-hidden="true" /><span className="truncate">{operator.location}</span></p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {operator.is_verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />Verified operator</span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600"><Building2 className="h-3 w-3" aria-hidden="true" />Operator</span>
            )}
            {rating && <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{rating}</span>}
          </div>
        </div>
      </div>
      {operator.bio && <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{operator.bio}</p>}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-slate-50 p-3">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">Trips hosted</span>
          <span className="text-base font-extrabold text-slate-900">{tripsHosted}</span>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">Travellers</span>
          <span className="text-base font-extrabold text-slate-900">{travelers > 0 ? travelers : "New"}</span>
        </div>
      </div>
      <Link href={targetLink} className="mt-auto flex h-11 items-center justify-center rounded-2xl border border-slate-300 text-sm font-bold text-slate-800 transition-colors hover:border-[#FF5A2C] hover:bg-[#FF5A2C] hover:text-white">
        View profile & trips
      </Link>
    </article>
  );
};
