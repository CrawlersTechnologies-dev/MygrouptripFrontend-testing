import React from "react";
import { Badge } from "@/components/ui/badge";
import { DestinationInfo } from "@/types/marketplace";

interface DestinationHeroProps {
  destination: DestinationInfo;
}

export const DestinationHero: React.FC<DestinationHeroProps> = ({ destination }) => {
  return (
    <div className="relative rounded-3xl overflow-hidden bg-muted aspect-21/9 min-h-[320px] flex items-end p-6 sm:p-10 shadow-md">
      <img
        src={destination.cover}
        alt={destination.name}
        className="absolute inset-0 w-full h-full object-cover brightness-75"
      />
      <div className="relative z-10 text-white space-y-2 max-w-3xl">
        <Badge className="bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider border-none shadow-xs">
          {destination.state} • {destination.region}
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight">
          {destination.name} Group Trips
        </h1>
        <p className="text-sm sm:text-base text-slate-200 leading-relaxed drop-shadow-sm">
          {destination.tagline}
        </p>
      </div>
    </div>
  );
};
