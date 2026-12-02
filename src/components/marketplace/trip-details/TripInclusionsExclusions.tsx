import React from "react";
import { Check, X, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";

interface TripInclusionsExclusionsProps {
  inclusions?: string[];
  exclusions?: string[];
  cancellationPolicy?: string;
}

export const TripInclusionsExclusions: React.FC<TripInclusionsExclusionsProps> = ({
  inclusions = [],
  exclusions = [],
  cancellationPolicy,
}) => {
  const defaultInclusions = [
    "AC Transportation & Driver charges",
    "Hotel / Homestay Accommodation on sharing basis",
    "Breakfast as per itinerary",
    "Trek lead / Certified Tour Guide",
    "All toll taxes, parking fees and entry permits",
  ];

  const defaultExclusions = [
    "Personal expenses (shopping, personal snacks, laundry)",
    "Any activities not explicitly mentioned in the itinerary",
    "Travel Insurance & Medical evacuation charges",
    "GST (if applicable at checkout)",
  ];

  const incList = inclusions.length > 0 ? inclusions : defaultInclusions;
  const excList = exclusions.length > 0 ? exclusions : defaultExclusions;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Inclusions */}
        <Card className="p-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/5 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base font-display">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check className="w-3.5 h-3.5" />
            </div>
            <span>What's Included</span>
          </div>
          <ul className="space-y-2.5">
            {incList.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Exclusions */}
        <Card className="p-6 rounded-3xl border border-rose-500/20 bg-rose-500/5 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-base font-display">
            <div className="w-6 h-6 rounded-full bg-rose-500/20 flex items-center justify-center">
              <X className="w-3.5 h-3.5" />
            </div>
            <span>What's Not Included</span>
          </div>
          <ul className="space-y-2.5">
            {excList.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-muted-foreground">
                <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Cancellation Policy */}
      {cancellationPolicy && (
        <Card className="p-6 rounded-[24px] border border-slate-200 bg-white space-y-2 shadow-2xs">
          <div className="flex items-center gap-2 text-foreground font-bold text-sm">
            <ShieldAlert className="w-4 h-4 text-primary" />
            <span>Cancellation & Refund Policy</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {cancellationPolicy}
          </p>
        </Card>
      )}
    </div>
  );
};
