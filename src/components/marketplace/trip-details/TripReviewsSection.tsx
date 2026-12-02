import React from "react";
import { Star, ShieldCheck, ThumbsUp } from "lucide-react";
import { Card } from "@/components/ui/card";

interface ReviewItem {
  id: string;
  traveler_name: string;
  rating: number;
  date: string;
  comment: string;
  trip_name?: string;
  verified_traveler?: boolean;
}

interface TripReviewsSectionProps {
  rating?: number | string | null;
  reviews?: ReviewItem[];
}

export const TripReviewsSection: React.FC<TripReviewsSectionProps> = ({
  rating,
  reviews = [],
}) => {
  const ratingValue = Number(rating);
  const hasRating = ratingValue > 0 && reviews.length > 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[24px] font-extrabold tracking-[-0.02em] text-slate-900">
            Traveler Reviews & Ratings
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Verified departures and traveler feedback
          </p>
        </div>

        {hasRating && (
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1.5 rounded-2xl">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span className="font-black text-sm text-foreground">{ratingValue.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">({reviews.length} reviews)</span>
          </div>
        )}
      </div>

      {reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <Card
              key={rev.id}
              className="p-5 rounded-[24px] border border-slate-200 bg-white space-y-3 shadow-2xs flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < Math.floor(rev.rating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300 dark:text-slate-700"
                          }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-muted-foreground font-medium">{rev.date}</span>
                </div>

                <p className="text-xs text-foreground/90 leading-relaxed italic">
                  "{rev.comment}"
                </p>
              </div>

              <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">{rev.traveler_name}</span>
                {rev.verified_traveler && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified Traveler
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-8 rounded-3xl border border-dashed border-border bg-card text-center space-y-2">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 mx-auto">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
          <h4 className="text-sm font-bold text-foreground">Verified Departures Operator</h4>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            Traveler reviews for this specific departure will be collected and published upon completion of the trip.
          </p>
        </Card>
      )}
    </div>
  );
};
