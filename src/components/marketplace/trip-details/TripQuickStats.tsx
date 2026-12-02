import React from "react";
import { Calendar, Clock, Users, Car, MapPin, Sparkles, ShieldCheck, Compass } from "lucide-react";
import { MarketplaceTrip } from "@/types/marketplace";
import { getDurationLabel, getSeatCapacity, getSeatsLeft, isAgencyVerified } from "@/lib/agencyTrip";

interface TripQuickStatsProps {
  trip: MarketplaceTrip;
}

function formatPrettyDate(dateStr?: string | null): { main: string; sub: string } | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { main: dateStr, sub: "" };
  const formatted = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const weekday = d.toLocaleDateString("en-IN", { weekday: "short" });
  return { main: formatted, sub: `${weekday} Departure` };
}

function formatPrettyEndDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return `Till ${dateStr}`;
  return `Till ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
}

interface Stat {
  id: string;
  label: string;
  value: string;
  sub?: string | null;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
  highlight?: boolean;
}

export const TripQuickStats: React.FC<TripQuickStatsProps> = ({ trip }) => {
  const duration = getDurationLabel(trip);
  const totalCapacity = getSeatCapacity(trip);
  const available = getSeatsLeft(trip);
  const currentMembers = Number(trip.member_count || 0);
  const isFewLeft = available != null && available <= 4;

  const vehicle = trip.transport_type || trip.vehicle_type || "";
  const pickup = trip.pickup_point || trip.pickup_location || trip.start_location || "";
  const startLoc = trip.start_location || "";

  const departureDate = formatPrettyDate(trip.travel_date || trip.start_date);
  const returnDate = formatPrettyEndDate(trip.end_date);
  const agencyName = trip.agency_name || trip.host_display_name || "";

  const stats: Stat[] = [
    departureDate && {
      id: "date",
      label: "Departure Schedule",
      value: departureDate.main,
      sub: returnDate || departureDate.sub,
      icon: Calendar,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-500/10 border-indigo-500/20",
    },
    duration && {
      id: "duration",
      label: "Trip Duration",
      value: duration,
      icon: Clock,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-500/10 border-sky-500/20",
    },
    available != null && {
      id: "seats",
      label: "Available Capacity",
      value: totalCapacity ? `${available} / ${totalCapacity} Left` : `${available} Left`,
      sub: `${currentMembers} Confirmed Traveler${currentMembers === 1 ? "" : "s"}`,
      icon: Users,
      color: isFewLeft ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400",
      bg: isFewLeft ? "bg-amber-500/10 border-amber-500/20" : "bg-emerald-500/10 border-emerald-500/20",
      highlight: isFewLeft,
    },
    vehicle && {
      id: "vehicle",
      label: "Vehicle & Transport",
      value: vehicle,
      icon: Car,
      color: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-500/10 border-violet-500/20",
    },
    pickup && {
      id: "pickup",
      label: "Pickup Location",
      value: pickup,
      sub: startLoc && startLoc !== pickup ? startLoc : null,
      icon: MapPin,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-500/10 border-rose-500/20",
    },
    {
      id: "category",
      label: "Trip Experience",
      value: trip.type || (trip.is_community ? "Community Trip" : "Guided Tour"),
      sub: agencyName || null,
      icon: isAgencyVerified(trip) ? ShieldCheck : Compass,
      color: "text-teal-600 dark:text-teal-400",
      bg: "bg-teal-500/10 border-teal-500/20",
    },
  ].filter(Boolean) as Stat[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Key Trip Details</span>
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.id}
              className="p-4 sm:p-5 rounded-[24px] border border-slate-200 bg-white hover:border-primary/30 hover:bg-muted/20 shadow-xs hover:shadow-md transition-all duration-300 flex items-start gap-3.5 group"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${stat.bg} ${stat.color} transition-transform group-hover:scale-105 shadow-2xs`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </div>
                <div
                  className={`text-sm sm:text-base font-black tracking-tight leading-snug break-words ${
                    stat.highlight ? "text-amber-600 dark:text-amber-400" : "text-foreground"
                  }`}
                >
                  {stat.value}
                </div>
                {stat.sub && (
                  <div className="text-xs text-muted-foreground/90 leading-tight break-words">
                    {stat.sub}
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
