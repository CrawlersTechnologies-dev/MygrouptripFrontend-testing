"use client";

import React, { ReactNode } from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { RotateCcw, Compass, Users2, MapPin, Luggage } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import emptyStyles from "@/screens/public/CommunityTripsEmptyState.module.css";

export type TripsEmptyStateVariant = "operator" | "community";

export interface TripsEmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
  className?: string;
  icon?: ReactNode;
}

export interface TripsEmptyStateProps {
  variant?: TripsEmptyStateVariant;
  title?: string;
  subtitle?: string;
  onResetFilters?: () => void;
  primaryAction?: TripsEmptyStateAction | null;
  secondaryAction?: TripsEmptyStateAction | null;
  className?: string;
}

/**
 * Compact Animated Trolley Bag Illustration (Tour Packages / Operators)
 */
export function TrolleyBagGraphic() {
  return (
    <div className="relative w-20 h-24 sm:w-24 sm:h-28 mx-auto flex items-center justify-center select-none">
      {/* Ambient Radial Warm Glow */}
      <div
        className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#FF613A]/20 via-amber-400/15 to-rose-500/10 blur-xl pointer-events-none transform -translate-y-1 scale-110"
        aria-hidden="true"
      />

      {/* Main Vector Trolley Bag */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center group cursor-pointer transition-transform duration-300 hover:scale-105">
        <svg
          viewBox="0 0 160 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-md overflow-visible"
        >
          <defs>
            <linearGradient id="mgt-metal-handle-sm" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="35%" stopColor="#F1F5F9" />
              <stop offset="70%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <linearGradient id="mgt-trolley-shell-sm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF7A59" />
              <stop offset="50%" stopColor="#FF613A" />
              <stop offset="100%" stopColor="#E04620" />
            </linearGradient>

            <radialGradient id="mgt-wheel-hub-sm" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="70%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>

            <filter id="mgt-soft-shadow-sm" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000" floodOpacity="0.15" />
            </filter>
          </defs>

          {/* Ground Contact Shadow */}
          <ellipse
            cx="80"
            cy="166"
            rx="48"
            ry="6"
            fill="currentColor"
            className="text-slate-900/15 dark:text-black/40 transition-all duration-300 group-hover:scale-95"
          />

          {/* Telescopic Handle */}
          <rect x="58" y="16" width="6" height="42" rx="3" fill="url(#mgt-metal-handle-sm)" />
          <rect x="96" y="16" width="6" height="42" rx="3" fill="url(#mgt-metal-handle-sm)" />
          <rect x="56" y="44" width="10" height="10" rx="2" fill="#334155" />
          <rect x="94" y="44" width="10" height="10" rx="2" fill="#334155" />

          {/* Top Grip Handle */}
          <rect x="48" y="10" width="64" height="12" rx="6" fill="#1E293B" />
          <rect x="54" y="12" width="52" height="4" rx="2" fill="#475569" />
          <rect x="74" y="13" width="12" height="4" rx="2" fill="#FF613A" />

          {/* Wheels */}
          <g>
            <rect x="50" y="146" width="10" height="8" rx="2" fill="#334155" />
            <circle cx="55" cy="157" r="7.5" fill="#0F172A" />
            <circle cx="55" cy="157" r="4.5" fill="url(#mgt-wheel-hub-sm)" />
            <circle cx="55" cy="157" r="2" fill="#0F172A" />
          </g>

          <g>
            <rect x="100" y="146" width="10" height="8" rx="2" fill="#334155" />
            <circle cx="105" cy="157" r="7.5" fill="#0F172A" />
            <circle cx="105" cy="157" r="4.5" fill="url(#mgt-wheel-hub-sm)" />
            <circle cx="105" cy="157" r="2" fill="#0F172A" />
          </g>

          {/* Hard-Shell Body */}
          <g filter="url(#mgt-soft-shadow-sm)">
            <rect x="38" y="48" width="84" height="102" rx="18" fill="url(#mgt-trolley-shell-sm)" />
            <rect
              x="40"
              y="50"
              width="80"
              height="98"
              rx="16"
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.5"
              fill="none"
            />

            {/* Embossed Grooves */}
            <g opacity="0.6">
              <rect x="46" y="70" width="68" height="5" rx="2.5" fill="#B91C1C" />
              <rect x="46" y="70" width="68" height="3" rx="1.5" fill="rgba(255,255,255,0.35)" />
              <rect x="46" y="88" width="68" height="5" rx="2.5" fill="#B91C1C" />
              <rect x="46" y="88" width="68" height="3" rx="1.5" fill="rgba(255,255,255,0.35)" />
              <rect x="46" y="106" width="68" height="5" rx="2.5" fill="#B91C1C" />
              <rect x="46" y="106" width="68" height="3" rx="1.5" fill="rgba(255,255,255,0.35)" />
              <rect x="46" y="124" width="68" height="5" rx="2.5" fill="#B91C1C" />
              <rect x="46" y="124" width="68" height="3" rx="1.5" fill="rgba(255,255,255,0.35)" />
            </g>

            {/* Central Zipper */}
            <line
              x1="80"
              y1="49"
              x2="80"
              y2="149"
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeDasharray="3 2"
              opacity="0.45"
            />

            {/* Bumpers */}
            <path d="M38 60C38 53.3726 43.3726 48 50 48H52V58C52 61 49 64 46 64H38V60Z" fill="#1E293B" />
            <path d="M122 60C122 53.3726 116.627 48 110 48H108V58C108 61 111 64 114 64H122V60Z" fill="#1E293B" />
            <path d="M38 138C38 144.627 43.3726 150 50 150H52V140C52 137 49 134 46 134H38V138Z" fill="#1E293B" />
            <path d="M122 138C122 144.627 116.627 150 110 150H108V140C108 137 111 134 114 134H122V138Z" fill="#1E293B" />

            {/* Handles & Locks */}
            <rect x="68" y="44" width="24" height="6" rx="3" fill="#1E293B" />
            <rect x="33" y="86" width="6" height="26" rx="3" fill="#1E293B" />
            <rect x="73" y="93" width="14" height="10" rx="2" fill="#0F172A" />
            <circle cx="77" cy="98" r="1.5" fill="#F1F5F9" />
            <circle cx="83" cy="98" r="1.5" fill="#F1F5F9" />

            {/* Stickers */}
            <g transform="rotate(-6 57 125)">
              <circle cx="57" cy="125" r="9" fill="#0284C7" />
              <circle cx="57" cy="125" r="7.5" stroke="#FFFFFF" strokeWidth="1" fill="none" />
              <path d="M53 128L57 122L61 128H53Z" fill="#FFFFFF" />
            </g>

            <g transform="rotate(8 97 124)">
              <rect x="88" y="117" width="18" height="13" rx="2" fill="#F59E0B" />
              <rect x="89" y="118" width="16" height="11" rx="1.5" stroke="#78350F" strokeWidth="0.8" fill="none" strokeDasharray="1.5 1" />
              <text x="91" y="126" fontSize="5.5" fontWeight="900" fill="#78350F" fontFamily="sans-serif">MGT</text>
            </g>

            {/* Luggage Tag */}
            <g className="origin-[92px_54px] animate-[pulse_3s_ease-in-out_infinite]">
              <path d="M88 47 Q96 52 98 62" stroke="#1E293B" strokeWidth="2" fill="none" />
              <g transform="rotate(12 98 62)">
                <rect x="91" y="60" width="16" height="24" rx="3" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
                <circle cx="99" cy="64" r="1.5" fill="#1E293B" />
                <path d="M96 72L102 72M99 69L99 75M97 74L101 70" stroke="#854D0E" strokeWidth="1.2" strokeLinecap="round" />
                <rect x="94" y="78" width="10" height="2" rx="0.5" fill="#A16207" />
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Animated Community Travel Illustration (Community Trips)
 * Uses the shared CommunityTripsEmptyState.module.css animations and layout
 */
export function CommunityTravelGraphic() {
  return (
    <div className={emptyStyles.illustration} aria-hidden="true">
      <svg className={emptyStyles.route} viewBox="0 0 240 128">
        <path d="M32 38 C60 115 178 4 208 94" />
      </svg>
      <MapPin className={`${emptyStyles.pin} w-6 h-6`} />
      <div className={emptyStyles.people}>
        <Users2 className="w-9 h-9" />
      </div>
      <Compass className={`${emptyStyles.compass} w-6 h-6`} />
    </div>
  );
}

/**
 * Universal Reusable Empty State Card for Marketplace Tour Packages & Community Trips
 */
export default function TripsEmptyState({
  variant = "operator",
  title,
  subtitle,
  onResetFilters,
  primaryAction,
  secondaryAction,
  className = "",
}: TripsEmptyStateProps) {
  const isCommunity = variant === "community";
  const auth = useAuth?.();
  const user = auth?.user;
  const communityCreateUrl = user ? "/user/trips/new" : "/register?type=user";

  // Resolved Content Defaults
  const resolvedTitle =
    title ??
    (isCommunity
      ? "No community trips found"
      : onResetFilters
        ? "No Tour Packages Found"
        : "Verified Tour Operator Departures");

  const resolvedSubtitle =
    subtitle !== undefined
      ? subtitle
      : isCommunity
        ? "No community trips currently listed. Be the first to start one!"
        : onResetFilters
          ? ""
          : "Browse handpicked group trips organized by registered travel agencies with fixed dates, transparent seat pricing, and verified itineraries.";

  // Resolved Primary Action (single button for community by default, matching screenshot)
  const resolvedPrimary: TripsEmptyStateAction | null | undefined =
    primaryAction !== undefined
      ? primaryAction
      : onResetFilters
        ? {
          label: "Reset Filters",
          onClick: onResetFilters,
          icon: <RotateCcw className="w-3.5 h-3.5" />,
          className: "btn btn-primary btn-sm btn-pill text-xs font-semibold gap-1.5",
        }
        : isCommunity
          ? {
            label: "Start a Community Trip",
            href: communityCreateUrl,
            className:
              "rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer px-4 py-2 text-xs inline-flex items-center justify-center transition-colors shadow-xs mt-2",
          }
          : {
            label: "Browse All Upcoming Trips",
            href: "/trips",
            icon: <Luggage className="w-3.5 h-3.5" />,
            className: "btn btn-primary btn-sm btn-pill text-xs font-semibold gap-1.5",
          };

  // Resolved Secondary Action (omitted for community by default)
  const resolvedSecondary: TripsEmptyStateAction | null | undefined =
    secondaryAction !== undefined
      ? secondaryAction
      : onResetFilters
        ? {
          label: "Explore Destinations",
          href: "/destinations",
          icon: <Compass className="w-3.5 h-3.5 text-primary" />,
          className: "btn btn-secondary btn-sm btn-pill text-xs font-semibold gap-1.5",
        }
        : isCommunity
          ? null
          : {
            label: "Meet Verified Operators",
            href: "/tour-operators",
            icon: null,
            className: "btn btn-secondary btn-sm btn-pill text-xs font-semibold gap-1.5",
          };

  return (
    <div
      data-testid={isCommunity ? "community-empty-state" : "operator-empty-state"}
      className={`${isCommunity ? emptyStyles.panel : ""} p-mgt-06 sm:p-mgt-09 rounded-mgt-panel border border-dashed border-border bg-card text-center space-y-3.5 transition-all ${className}`}
    >
      {/* 1. Illustration (Trolley Bag or Community Graphic) */}
      {isCommunity ? <CommunityTravelGraphic /> : <TrolleyBagGraphic />}

      {/* 2. Heading & Subtitle */}
      <div className={`${isCommunity ? emptyStyles.copy : ""} space-y-1`}>
        <h3 className="text-base sm:text-lg font-bold text-foreground">
          {resolvedTitle}
        </h3>
        {resolvedSubtitle ? (
          <p className="text-xs text-muted-foreground max-w-sm sm:max-w-md mx-auto leading-relaxed">
            {resolvedSubtitle}
          </p>
        ) : null}
      </div>

      {/* 3. Action Buttons */}
      <div className={`${isCommunity ? emptyStyles.action : ""} flex flex-wrap items-center justify-center gap-2.5 pt-1`}>
        {resolvedPrimary &&
          (resolvedPrimary.href ? (
            <Link
              to={resolvedPrimary.href}
              className={resolvedPrimary.className || "btn btn-primary btn-sm btn-pill text-xs"}
            >
              {resolvedPrimary.icon}
              <span>{resolvedPrimary.label}</span>
            </Link>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={resolvedPrimary.onClick}
              className={resolvedPrimary.className || "rounded-xl px-4 py-2 text-xs font-semibold shadow-xs gap-1.5 cursor-pointer"}
            >
              {resolvedPrimary.icon}
              <span>{resolvedPrimary.label}</span>
            </Button>
          ))}

        {resolvedSecondary &&
          (resolvedSecondary.href ? (
            <Link
              to={resolvedSecondary.href}
              className={resolvedSecondary.className || "btn btn-secondary btn-sm btn-pill text-xs"}
            >
              {resolvedSecondary.icon}
              <span>{resolvedSecondary.label}</span>
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={resolvedSecondary.onClick}
              className={resolvedSecondary.className || "rounded-xl px-4 py-2 text-xs font-semibold gap-1.5 cursor-pointer"}
            >
              {resolvedSecondary.icon}
              <span>{resolvedSecondary.label}</span>
            </Button>
          ))}
      </div>
    </div>
  );
}
