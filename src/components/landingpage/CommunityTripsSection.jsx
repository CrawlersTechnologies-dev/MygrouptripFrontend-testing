"use client";

import React, { useState } from "react";
import { AppLink as Link } from "@/components/AppRouter";
import {
  Users2,
  UserPlus,
  Compass,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Calendar,
  MapPin,
  PlusCircle,
  CheckCircle2,
  Clock,
  Send,
  Navigation,
  KeyRound,
  Check,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const sampleTrips = [
  {
    id: "sample-goa",
    destination: "Goa, India",
    title: "Goa Beach & Coastal Escape",
    tagline: "Sunsets, beach camps, night markets & scooter trails",
    dates: "12–15 Oct",
    duration: "4 Days",
    membersGoing: 8,
    maxMembers: 10,
    price: "₹6,499",
    host: "Rohit & Ananya",
    hostBadge: "Trip Hosts",
    hostAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
    tags: ["Beach Vibes", "Budget Friendly", "Sunset Cruise"],
    memberAvatars: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80",
    ],
  },
  {
    id: "sample-spiti",
    destination: "Spiti Valley, HP",
    title: "High Altitude Spiti Road Expedition",
    tagline: "Monasteries, stargazing camps & high mountain passes",
    dates: "20–27 Oct",
    duration: "8 Days",
    membersGoing: 6,
    maxMembers: 8,
    price: "₹14,200",
    host: "Vikram Sharma",
    hostBadge: "Expedition Leader",
    hostAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80",
    image: "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=800&q=80",
    tags: ["4x4 Convoy", "Stargazing", "Mountain Trek"],
    memberAvatars: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80",
    ],
  },
  {
    id: "sample-coorg",
    destination: "Coorg, Karnataka",
    title: "Coffee Plantation & Waterfalls Trail",
    tagline: "Misty hills, estate homestays, river rafting & bonfire nights",
    dates: "04–06 Nov",
    duration: "3 Days",
    membersGoing: 7,
    maxMembers: 12,
    price: "₹4,800",
    host: "Pooja & Friends",
    hostBadge: "Weekend Hiker",
    hostAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80",
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80",
    tags: ["Weekend Getaway", "Homestay", "Campfire"],
    memberAvatars: [
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80",
    ],
  },
];


const discoverySteps = [
  {
    num: "1",
    label: "Discover",
    sub: "Find trips matching your destination, dates & budget",
    icon: Compass,
  },
  {
    num: "2",
    label: "Join",
    sub: "Request to join with one click or enter a private trip code",
    icon: UserPlus,
  },
  {
    num: "3",
    label: "Connect",
    sub: "Group chat, coordinate route, track convoy & split costs",
    icon: MessageSquare,
  },
];

export function CommunityTripHeroShowcase({ className = "" }) {
  const [activeSampleIndex, setActiveSampleIndex] = useState(0);
  const activeTrip = sampleTrips[activeSampleIndex];

  return (
    <div className={`relative rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-emerald-950/20 via-card/90 to-card shadow-lg backdrop-blur-xs ${className}`}>
      {/* Subtle Decorative Ambient Glow */}
      <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-72 h-72 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Benefit Pitch & Headline */}
        <div className="lg:col-span-7 space-y-6 text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
            <Users2 className="w-4 h-4 text-emerald-500" />
            <span>COMMUNITY TRIPS</span>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-foreground leading-[1.15]">
              Find your people. <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-300">
                Pick a trip. Go together.
              </span>
            </h2>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              Discover trips created by travelers like you. Join an existing group, meet new people, and experience the journey together — without having to organize everything yourself.
            </p>
          </div>

          {/* Core Value Proposition Quote Banner */}
          <div className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/15 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-medium text-foreground/90 leading-snug">
              <strong>You don’t have to plan a trip alone.</strong> Find people going where you want to go, join them, and travel together.
            </p>
          </div>

          {/* Interactive 3-Step Flow Diagram */}
          <div className="pt-2">
            <div className="grid grid-cols-3 gap-2 sm:gap-4 p-3 rounded-2xl bg-muted/40 border border-border/80">
              {discoverySteps.map((step, idx) => {
                const StepIcon = step.icon;
                return (
                  <div key={step.num} className="relative flex flex-col items-center text-center p-2 rounded-xl group">
                    <div className="w-8 h-8 rounded-full bg-emerald-600/10 dark:bg-emerald-400/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                      <StepIcon className="w-4 h-4" />
                    </div>
                    <div className="font-bold text-xs text-foreground flex items-center gap-1">
                      <span>{step.label}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground hidden sm:block mt-0.5 leading-tight line-clamp-2">
                      {step.sub}
                    </p>
                    {idx < discoverySteps.length - 1 && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 text-muted-foreground/40 hidden md:block">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link to="/community-trips">
              <Button className="rounded-2xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md hover:shadow-emerald-600/20 gap-2 h-12 px-6 text-sm cursor-pointer transition-all">
                <span>Explore Community Trips</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/register?type=user">
              <Button variant="outline" className="rounded-2xl font-semibold border-border hover:bg-muted/60 h-12 px-5 text-sm gap-2 cursor-pointer">
                <PlusCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Start a Community Trip</span>
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="ghost" className="rounded-2xl font-semibold text-muted-foreground hover:text-foreground h-12 px-4 text-sm gap-1.5 cursor-pointer">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Join with Code</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Right Column: Interactive Real Trip Discovery Visual Preview Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Trip Discovery Preview
            </span>
            {/* Trip Switcher Tabs */}
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60">
              {sampleTrips.map((st, i) => (
                <button
                  key={st.id}
                  onClick={() => setActiveSampleIndex(i)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${activeSampleIndex === i
                    ? "bg-card text-foreground shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {st.destination.split(",")[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Visual Trip Card */}
          <div className="rounded-3xl border border-emerald-500/30 bg-card overflow-hidden shadow-xl hover:shadow-2xl transition-all group">
            {/* Cover Image & Live Badges */}
            <div className="relative h-48 sm:h-52 overflow-hidden">
              <img
                src={activeTrip.image}
                alt={activeTrip.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

              {/* Top Floating Badges */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/60 text-white backdrop-blur-md border border-white/20 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{activeTrip.destination}</span>
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-xs flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Community Group</span>
                </span>
              </div>

              {/* Bottom Overlay Info */}
              <div className="absolute bottom-3 left-3 right-3 text-white space-y-1">
                <h3 className="text-lg sm:text-xl font-black leading-tight drop-shadow-sm">
                  {activeTrip.title}
                </h3>
                <p className="text-xs text-white/80 line-clamp-1">
                  {activeTrip.tagline}
                </p>
              </div>
            </div>

            {/* Card Body Details */}
            <div className="p-5 space-y-4">
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-2xl bg-muted/40 border border-border/60 text-center">
                <div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Dates</div>
                  <div className="text-xs font-black text-foreground mt-0.5 flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{activeTrip.dates}</span>
                  </div>
                </div>
                <div className="border-x border-border/60">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Group Size</div>
                  <div className="text-xs font-black text-foreground mt-0.5 flex items-center justify-center gap-1">
                    <Users2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{activeTrip.membersGoing} going</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Est. Cost</div>
                  <div className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {activeTrip.price}
                  </div>
                </div>
              </div>

              {/* Travelers Avatars & Host */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2 overflow-hidden">
                    {activeTrip.memberAvatars.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt="Member"
                        className="inline-block h-7 w-7 rounded-full ring-2 ring-card object-cover"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    +{activeTrip.membersGoing - activeTrip.memberAvatars.length} co-travelers
                  </span>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-muted-foreground">Hosted by</div>
                  <div className="text-xs font-bold text-foreground truncate max-w-[120px]">
                    {activeTrip.host}
                  </div>
                </div>
              </div>

              {/* CTA Link */}
              <Link to="/community-trips" className="block w-full">
                <Button
                  variant="outline"
                  className="w-full rounded-2xl text-xs font-bold h-11 gap-1.5 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                >
                  <span>View Community Departures</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CommunityTripsSection({
  hideContainerPadding = false,
  hideHeroShowcase = false,
}) {
  if (hideHeroShowcase) return null;

  return (
    <section className={hideContainerPadding ? "w-full" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"}>
      <CommunityTripHeroShowcase />
    </section>
  );
}
