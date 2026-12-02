import React from "react";
import { Sparkles } from "lucide-react";

interface DestinationTouristSpotsProps {
  destinationName: string;
  spots?: string[];
}

export const DestinationTouristSpots: React.FC<DestinationTouristSpotsProps> = ({
  destinationName,
  spots = [],
}) => {
  if (!spots || spots.length === 0) return null;

  return (
    <div className="p-8 sm:p-10 rounded-3xl border border-border bg-card shadow-xs space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span>Top Tourist Places & Attractions in {destinationName}</span>
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Must-visit spots typically included in verified group departures
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {spots.map((spot, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-4 rounded-2xl border border-border/80 bg-muted/40 hover:bg-muted/70 transition-colors"
          >
            <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
              {i + 1}
            </div>
            <span className="font-semibold text-xs sm:text-sm text-foreground">{spot}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
