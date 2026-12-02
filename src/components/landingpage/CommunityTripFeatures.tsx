import React from "react";
import Link from "next/link";
import {
  Compass,
  Users2,
  MessageSquare,
  Radio,
  Receipt,
  Vote,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface FeatureItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  badge: string;
  accent: string;
}

export const communityKeyFeatures: FeatureItem[] = [
  {
    icon: Compass,
    title: "Discover Trips",
    desc: "Find trips by destination, date, budget, and interests.",
    badge: "Explore",
    accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  {
    icon: Users2,
    title: "Join a Group",
    desc: "Request to join trips that match your plans.",
    badge: "Connect",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    icon: MessageSquare,
    title: "Trip Community",
    desc: "Chat, discuss plans, and coordinate before the journey.",
    badge: "Chat & Plan",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  {
    icon: Radio,
    title: "Live Trip Experience",
    desc: "Stay connected with your group with real-time convoy tracking while travelling.",
    badge: "Live GPS",
    accent: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
  },
  {
    icon: Receipt,
    title: "Split Expenses",
    desc: "Easily track and share common trip expenses without messy spreadsheets.",
    badge: "Auto Split",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  },
  {
    icon: Vote,
    title: "Polls & Group Decisions",
    desc: "Vote on dates, places to eat, stays, and activities without endless group debates.",
    badge: "Group Polls",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
];

interface CommunityTripFeaturesProps {
  className?: string;
  showHeading?: boolean;
  showExploreCta?: boolean;
}

export function CommunityTripFeatures({
  className = "",
  showHeading = true,
  showExploreCta = true,
}: CommunityTripFeaturesProps) {
  return (
    <div className={`space-y-6 ${className}`}>
      {showHeading && (
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="caption font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 text-xs">
            BUILT FOR SHARED EXPERIENCES
          </div>
          <h3 className="text-2xl sm:text-3xl font-black font-display text-foreground">
            Everything you need to travel together
          </h3>
          <p className="text-sm text-muted-foreground">
            From discovering trips to splitting bills on the road, MyGroupTrip keeps every group synced.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {communityKeyFeatures.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="group p-6 rounded-3xl border border-border/80 bg-card hover:border-emerald-500/40 hover:bg-card/90 shadow-xs hover:shadow-md transition-all duration-300 space-y-4 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${feat.accent} group-hover:scale-110 transition-transform duration-300`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/60">
                  {feat.badge}
                </span>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display font-bold text-base text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {feat.title}
                </h4>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {showExploreCta && (
        <div className="pt-2 text-center">
          <Link href="/community-trips">
            <Button
              variant="outline"
              className="rounded-2xl text-xs font-bold h-11 px-6 gap-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer shadow-2xs"
            >
              <span>Explore Community Trips</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

export default CommunityTripFeatures;
