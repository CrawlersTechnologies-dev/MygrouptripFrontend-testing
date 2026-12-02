import React, { useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Coffee, Bed, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ItineraryDay } from "@/types/marketplace";

interface TripItinerarySectionProps {
  itinerary?: ItineraryDay[];
}

export const TripItinerarySection: React.FC<TripItinerarySectionProps> = ({ itinerary = [] }) => {
  const [openDay, setOpenDay] = useState<number | null>(1);

  if (!itinerary || itinerary.length === 0) {
    return (
      <Card className="p-6 rounded-[24px] border border-slate-200 bg-white text-center text-muted-foreground text-sm">
        Detailed day-by-day itinerary will be shared by the tour operator upon booking confirmation.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[24px] font-extrabold tracking-[-0.02em] text-slate-900">
          Day Wise Itinerary ({itinerary.length} Days)
        </h3>
        <button
          onClick={() => setOpenDay((prev) => (prev === null ? 1 : null))}
          className="text-xs font-bold text-primary hover:underline cursor-pointer"
        >
          {openDay === null ? "Expand All" : "Collapse"}
        </button>
      </div>

      <div className="relative space-y-3 pt-1">
        {itinerary.map((day, idx) => {
          const dayNum = day.day_number || day.day || (day as any).dayNumber || idx + 1;
          const isOpen = openDay === dayNum || openDay === -1;
          const isLast = idx === itinerary.length - 1;
          const dayImages = day.images || day.photos || [];

          const hasMealsText = (day as any).mealsIncluded && /(meal|breakfast|lunch|dinner)/i.test((day as any).mealsIncluded);
          const subtitle = day.subtitle || (day as any).short_description || (!hasMealsText ? (day as any).mealsIncluded : "") || "";
          const mealsText = (day.meals && day.meals.length > 0)
            ? day.meals.join(", ")
            : (day as any).mealsIncluded
              ? (day as any).mealsIncluded.replace(/^meals?:?\s*/i, "")
              : "";
          const descBullets = day.description
            ? day.description.split("\n").map((s) => s.trim()).filter(Boolean)
            : [];

          return (
            <div key={idx} className="relative flex items-start gap-3 sm:gap-4">
              {!isLast && (
                <div className="absolute left-4 top-8 -bottom-3 w-[2px] -translate-x-1/2 bg-[#ffd5cb] dark:bg-orange-950/60" />
              )}
              <span className="z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#ff613a] bg-white dark:bg-slate-900 text-xs font-bold text-[#ff613a] shadow-xs">
                {dayNum}
              </span>
              <div
                className={`flex min-w-0 flex-1 flex-col rounded-2xl transition-all duration-200 border ${isOpen
                  ? "bg-[#fff7f5] dark:bg-orange-950/20 border-[#ffded6] dark:border-orange-900/40 p-4 shadow-2xs"
                  : "bg-card border-border/60 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-900/50 cursor-pointer"
                  }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenDay(isOpen && openDay !== -1 ? null : dayNum)}
                  className="flex w-full items-start justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <h4 className="font-bold text-sm sm:text-base text-foreground">
                      {day.title || `Day ${dayNum} Plan`}
                    </h4>
                    {subtitle && (
                      <p className="text-xs sm:text-sm text-muted-foreground font-normal">
                        {subtitle}
                      </p>
                    )}
                    {day.stay_location && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#ff613a]" />
                        <span>Stay: {day.stay_location}</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground">
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#ff613a]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-3 pt-3 border-t border-[#ffded6]/70 dark:border-orange-900/40 space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                    {mealsText && (
                      <div className="flex items-center gap-1.5 font-semibold text-xs sm:text-sm text-[#ff613a] dark:text-orange-400">
                        <Coffee className="w-3.5 h-3.5 text-[#ff613a]" />
                        <span>Meals: {mealsText}</span>
                      </div>
                    )}

                    {descBullets.length > 0 && (
                      <div className="space-y-1.5">
                        {descBullets.map((bullet, bIdx) => (
                          <div key={bIdx} className="flex items-start gap-2">
                            <span className="text-[#ff613a] select-none text-sm font-bold leading-5">•</span>
                            <p className="flex-1 text-xs sm:text-sm text-foreground/85 leading-relaxed">
                              {bullet.replace(/^[•\-\*]\s*/, "")}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Highlights / Activities */}
                    {Array.isArray(day.activities) && day.activities.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-foreground block">
                          Day Highlights
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {day.activities.map((act, i) => (
                            <span
                              key={i}
                              className="bg-primary/5 text-foreground border border-primary/10 px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1"
                            >
                              <Sparkles className="w-3 h-3 text-primary" />
                              <span>{act}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Accommodation info if distinct from stay_location */}
                    {day.stay && !day.stay_location && (
                      <div className="flex items-center gap-1.5 text-muted-foreground text-xs pt-1">
                        <Bed className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Stay: {day.stay}</span>
                      </div>
                    )}

                    {/* Uploaded Day Photos */}
                    {dayImages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#ffded6] dark:border-orange-900/40">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff613a] dark:text-orange-400 block">
                            Day Photos ({dayImages.length})
                          </span>
                          <span className="text-[11px] text-muted-foreground">Click photo to expand</span>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {dayImages.map((img: string, i: number) => (
                            <button
                              key={i}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(img, "_blank");
                              }}
                              className="group/img relative h-16 w-24 overflow-hidden rounded-xl border border-border bg-card shadow-2xs hover:scale-105 transition-all cursor-pointer"
                              title="Click to view full photo"
                            >
                              <img
                                src={img}
                                alt={`${day.title || `Day ${dayNum}`} photo ${i + 1}`}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-110"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src =
                                    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%23FFF5F2'/><path d='M30 65 L45 48 L55 58 L68 42 L80 65 Z' fill='%23FF613A' opacity='0.4'/><circle cx='40' cy='36' r='6' fill='%23FF613A' opacity='0.4'/></svg>";
                                }}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
