import React from "react";
import SEOHead from "@/components/SEOHead";
import {
  Users2,
  Compass,
  ShieldCheck,
  Building2,
  MapPin,
  ArrowRight,
  Search,
  Calendar,
  Navigation,
  Wallet,
  Radio,
  Sparkles,
  ShieldAlert,
  MessageSquare,
  CheckSquare,
  Layers,
  Car,
  HeartHandshake,
  CheckCircle2,
  Globe2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PARTNER_BASE_URL } from "@/constants";

/**
 * Redesigned About Us Page
 * Follows the MyGroupTrip technology-led group travel platform narrative:
 * "Discover  Plan  Book  Travel Together"
 *
 * `withSEO` is passed as `false` by the App Router route (/about-us) that owns this
 * page's head via layout.tsx.
 */
export default function About({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary/20 selection:text-primary">
      {withSEO && (
        <SEOHead
          title="About Us — Our Mission & Story | MyGroupTrip"
          description="Learn about MyGroupTrip, India's group travel platform empowering travelers to discover, plan, book, and experience journeys together."
          canonical="https://www.mygrouptrip.in/about-us"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/about-us#webpage",
                url: "https://www.mygrouptrip.in/about-us",
                name: "About Us — Our Mission & Story | MyGroupTrip",
                description:
                  "Learn about MyGroupTrip, India's group travel platform empowering travelers to discover, plan, book, and experience journeys together.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" },
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/about-us#breadcrumb",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: "https://www.mygrouptrip.in/",
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "About MyGroupTrip",
                    item: "https://www.mygrouptrip.in/about-us",
                  },
                ],
              },
            ],
          }}
        />
      )}

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-20 w-full">
        {/* =========================================================================
            01. HERO SECTION
            ========================================================================= */}
        <section className="space-y-8 text-center sm:text-left relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Discover · Plan · Book · Travel Together</span>
          </div>

          <div className="space-y-4 max-w-4xl">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] text-slate-900 leading-[1.1]">
              Group travel shouldn't feel fragmented.
            </h1>
            <p className="text-lg sm:text-2xl text-muted-foreground font-medium leading-snug">
              Planning a trip with other people often means jumping between different apps and conversations.
            </p>
          </div>

          {/* Fragmented reality cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 text-left">
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Step 1</span>
              <p className="text-xs sm:text-sm font-semibold text-foreground">One place to discover the trip</p>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Step 2</span>
              <p className="text-xs sm:text-sm font-semibold text-foreground">Another to coordinate the group</p>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Step 3</span>
              <p className="text-xs sm:text-sm font-semibold text-foreground">Another for maps and live location</p>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Step 4</span>
              <p className="text-xs sm:text-sm font-semibold text-foreground">Another for splitting expenses</p>
            </div>
            <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl border border-primary/20 bg-primary/5 space-y-1.5">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">The Friction</span>
              <p className="text-xs sm:text-sm font-semibold text-foreground">Countless messages just to keep everyone together</p>
            </div>
          </div>

          {/* Value proposition statement */}
          <div className="p-6 sm:p-8 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-card shadow-sm space-y-4 text-left">
            <p className="text-lg sm:text-xl font-extrabold tracking-[-0.01em] text-slate-900">
              MyGroupTrip is being built to bring that journey together.
            </p>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              We are a group travel platform where travelers can discover professionally operated group departures, organize journeys with their own communities, and use technology designed specifically for traveling together.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link to="/trips">
                <Button className="rounded-xl px-5 h-11 font-bold text-sm bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20">
                  Explore Trips <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <Link to="/community-trips">
                <Button variant="outline" className="rounded-xl px-5 h-11 font-bold text-sm border-border hover:bg-muted">
                  Create a Community Trip
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* =========================================================================
            02. OUR STORY
            ========================================================================= */}
        <section className="space-y-6 pt-4 border-t border-border">
          <div className="space-y-2">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">Our Story</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              It started with a simple question.
            </h2>
            <h3 className="text-lg sm:text-xl font-semibold text-muted-foreground">
              Why is traveling together still so complicated?
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card space-y-4 flex flex-col justify-center">
              <p className="text-sm sm:text-base text-foreground leading-relaxed font-medium">
                Group travel isn't difficult because people don't want to travel together. It's difficult because coordinating everyone is complicated.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Choosing where to go, getting people to agree, understanding the itinerary, managing expenses, keeping track of the group on the road, deciding where to regroup, communicating changes, and handling unexpected situations often happen across disconnected tools.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card space-y-4 flex flex-col justify-center border-l-4 border-l-primary">
              <p className="text-sm sm:text-base font-bold text-foreground">
                That problem inspired MyGroupTrip.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Instead of building another website focused only on finding or booking a trip, we started building a platform around the <strong className="text-foreground">entire group journey</strong>.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                A place where commercial group departures and journeys organized by friends and communities can coexist—with technology built specifically for groups.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================================
            03. WHAT WE ARE BUILDING
            ========================================================================= */}
        <section className="space-y-8 pt-4 border-t border-border">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">Platform Architecture</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              One platform for the group journey.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              MyGroupTrip connects three essential pillars of group travel into one coherent experience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pillar 1 */}
            <div className="p-6 sm:p-7 rounded-3xl border border-border bg-card space-y-4 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. Discover &amp; Book</h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Explore group departures published by independent tour operators. See the operator, itinerary, departure information, pricing, availability, inclusions, exclusions, and other relevant trip details before booking.
                </p>
              </div>
              <div className="pt-2 text-xs font-semibold text-primary inline-flex items-center gap-1">
                Full transparency up front <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 sm:p-7 rounded-3xl border border-border bg-card space-y-4 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold tracking-[-0.01em] text-slate-900">2. Organize</h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Bring the people and information around a journey together. Coordinate members, itineraries, checklists, conversations, expenses, regroup points, and other trip information from one place.
                </p>
              </div>
              <div className="pt-2 text-xs font-semibold text-emerald-500 inline-flex items-center gap-1">
                Unified itinerary &amp; members <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 sm:p-7 rounded-3xl border border-border bg-card space-y-4 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
                  <Navigation className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold tracking-[-0.01em] text-slate-900">3. Travel Together</h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Group coordination shouldn't disappear once the booking is complete. For supported trips, MyGroupTrip provides tools designed for the journey itself—including group location coordination, convoy features, regroup points, trip communication, shared expenses, and emergency SOS functionality.
                </p>
              </div>
              <div className="pt-2 text-xs font-semibold text-indigo-500 inline-flex items-center gap-1">
                Active in-trip coordination <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Differentiating Manifesto Card */}
          <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs font-bold text-primary uppercase tracking-wider">The Central Differentiation</span>
              <p className="text-base sm:text-xl font-extrabold tracking-[-0.01em] text-slate-900">
                “Booking can be the beginning of the journey—not the end of the platform experience.”
              </p>
            </div>
            <Link to="/trips" className="shrink-0">
              <Button size="sm" variant="outline" className="rounded-xl font-bold text-xs">
                Browse Departures
              </Button>
            </Link>
          </div>
        </section>

        {/* =========================================================================
            04. TWO WAYS TO TRAVEL
            ========================================================================= */}
        <section className="space-y-8 pt-4 border-t border-border">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">Two Ways to Travel</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              Commercial packages or self-organized community journeys.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Operator Trips */}
            <div className="p-7 sm:p-9 rounded-3xl border border-border bg-card space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Commercial Departures</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.01em] text-slate-900">
                  Professionally Operated Trips
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Independent travel agencies and tour operators can publish their group departures on MyGroupTrip. Travelers can discover those departures and understand important trip information before making a booking.
                </p>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  The operator remains responsible for operating and delivering the travel services described in its listing, including transportation, accommodation, guides, activities, and other included services.
                </p>
                <div className="p-3.5 rounded-2xl bg-muted/50 border border-border text-xs text-foreground font-medium">
                  MyGroupTrip provides the technology and marketplace infrastructure connecting travelers and operators.
                </div>
              </div>

              <Link to="/trips" className="pt-2">
                <Button className="w-full sm:w-auto rounded-xl font-bold text-xs bg-primary text-primary-foreground">
                  Explore Group Trips <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>
              </Link>
            </div>

            {/* Community Trips */}
            <div className="p-7 sm:p-9 rounded-3xl border border-border bg-card space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <Users2 className="w-3.5 h-3.5" />
                  <span>Peer &amp; Community Journeys</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.01em] text-slate-900">
                  Community Trips
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Not every journey needs a commercial package. Friends, families, riders, trekkers, road-trip groups, clubs, and travel communities can organize their own trips through MyGroupTrip.
                </p>
                <p className="text-[15px] leading-relaxed text-slate-700">
                  Create the trip, bring your group together, coordinate the journey, manage shared information and expenses, and stay connected while traveling.
                </p>
                <div className="p-3.5 rounded-2xl bg-muted/50 border border-border text-xs text-foreground font-medium">
                  Complete peer coordination with custom routes, member approvals, and live convoys.
                </div>
              </div>

              <Link to="/community-trips" className="pt-2">
                <Button variant="outline" className="w-full sm:w-auto rounded-xl font-bold text-xs border-border hover:bg-muted">
                  Explore Community Trips <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* =========================================================================
            05. PRODUCT EXPERIENCE (IN-JOURNEY TOOLKIT)
            ========================================================================= */}
        <section className="space-y-8 pt-4 border-t border-border">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">In-Trip Experience</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              Technology built for what happens on the road.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              Most platforms abandon you the moment your ticket is issued. MyGroupTrip stays with the group through the actual journey.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <Car className="w-5 h-5 text-primary" />
              <h4 className="font-bold text-sm text-foreground">Live Convoy Coordination</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Keep track of multiple vehicles or riders moving between locations in real time.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <MapPin className="w-5 h-5 text-emerald-500" />
              <h4 className="font-bold text-sm text-foreground">Regroup Points</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Designate shared waypoints, viewpoints, rest stops, and lunch spots to regroup easily.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <Wallet className="w-5 h-5 text-amber-500" />
              <h4 className="font-bold text-sm text-foreground">Shared Trip Expenses</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Log fuel, stays, meals, and tickets with transparent group split calculations.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <MessageSquare className="w-5 h-5 text-indigo-500" />
              <h4 className="font-bold text-sm text-foreground">Trip Communication</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Direct group conversations, itinerary announcements, and shared coordination in one thread.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <h4 className="font-bold text-sm text-foreground">Emergency SOS</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                One-tap emergency broadcast to group members and designated emergency contacts.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <CheckSquare className="w-5 h-5 text-blue-500" />
              <h4 className="font-bold text-sm text-foreground">Checklists &amp; Essentials</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Packing lists, gear check-offs, and critical documents accessible offline.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================================
            06. BUILT FOR TOUR OPERATORS
            ========================================================================= */}
        <section className="p-8 sm:p-12 rounded-3xl border border-border bg-card space-y-8">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">For Tour Operators</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              Take group departures online.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Many independent operators still manage parts of their business through calls, spreadsheets, messaging apps, forms, and manual processes. MyGroupTrip gives operators a digital workspace for managing their group departures.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Trip Listings</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Publish departure dates, pricing tiers, and rich itineraries with transparent inclusions.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Seats &amp; Availability</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Manage departure capacity, inventory, and seat availability in real time.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Bookings &amp; Passes</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Automated booking confirmations, guest rosters, and digital boarding passes.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Traveler Management</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Manage participant information, emergency contacts, and special dietary requests.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Trip Operations</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Keep vehicle manifests, hotel bookings, and tour guide contacts accessible on mobile.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">Group Coordination</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Provide travelers with supported live coordination tools during the actual journey.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <a href={`${PARTNER_BASE_URL}`} target="_blank" rel="noopener noreferrer">
              <Button className="rounded-xl font-bold text-xs px-6 h-11 bg-primary text-primary-foreground hover:bg-primary/90">
                Partner With MyGroupTrip <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </a>
          </div>
        </section>

        {/* =========================================================================
            07. OUR PRINCIPLES
            ========================================================================= */}
        <section className="space-y-8 pt-4 border-t border-border">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">Values</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              What guides MyGroupTrip
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-3xl border border-border bg-card space-y-2.5">
              <span className="text-xs font-extrabold text-primary">01</span>
              <h3 className="text-lg font-bold text-foreground">Clarity</h3>
              <p className="text-[15px] leading-relaxed text-slate-700">
                Travelers should be able to understand who operates a trip, what is included, what it costs, and what they are booking.
              </p>
            </div>

            <div className="p-6 rounded-3xl border border-border bg-card space-y-2.5">
              <span className="text-xs font-extrabold text-primary">02</span>
              <h3 className="text-lg font-bold text-foreground">Connection</h3>
              <p className="text-[15px] leading-relaxed text-slate-700">
                Group travel is fundamentally about people. Technology should make coordinating those people easier—not create more complexity.
              </p>
            </div>

            <div className="p-6 rounded-3xl border border-border bg-card space-y-2.5">
              <span className="text-xs font-extrabold text-primary">03</span>
              <h3 className="text-lg font-bold text-foreground">Independence</h3>
              <p className="text-[15px] leading-relaxed text-slate-700">
                MyGroupTrip provides independent tour operators with technology to bring their departures online while operators continue to own and operate their travel experiences.
              </p>
            </div>

            <div className="p-6 rounded-3xl border border-border bg-card space-y-2.5">
              <span className="text-xs font-extrabold text-primary">04</span>
              <h3 className="text-lg font-bold text-foreground">Community</h3>
              <p className="text-[15px] leading-relaxed text-slate-700">
                Some of the most memorable journeys happen with friends, families, riders, trekkers, and communities—not only through commercial packages.
              </p>
            </div>

            <div className="col-span-1 sm:col-span-2 md:col-span-2 p-6 rounded-3xl border border-border bg-card space-y-2.5">
              <span className="text-xs font-extrabold text-primary">05</span>
              <h3 className="text-lg font-bold text-foreground">Technology</h3>
              <p className="text-[15px] leading-relaxed text-slate-700">
                We believe group travel deserves technology built specifically for the problems groups experience before and during a journey.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================================
            08. VERIFICATION & RESPONSIBILITY
            ========================================================================= */}
        <section className="p-6 sm:p-8 rounded-3xl border border-border bg-secondary/30 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-foreground">Verification &amp; Responsibility</h3>
              <p className="text-xs text-muted-foreground">Greater clarity about who operates your trip.</p>
            </div>
          </div>

          <div className="space-y-3 text-[15px] leading-relaxed text-slate-700">
            <p>
              Commercial tour operators joining the MyGroupTrip marketplace go through our applicable onboarding and verification process, which may include verification of business identity and GST information where applicable.
            </p>
            <p>
              A verification status means the operator has completed the applicable MyGroupTrip verification process. It does not mean MyGroupTrip operates or guarantees the travel services provided by that operator.
            </p>
            <p className="font-medium text-foreground">
              Each independent operator remains responsible for the trips and travel services it lists and delivers.
            </p>
          </div>
        </section>

        {/* =========================================================================
            09. WHY MYGROUPTRIP (THE EVOLUTION)
            ========================================================================= */}
        <section className="space-y-8 pt-4 border-t border-border">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">The Shift</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              More than discovering a destination.
            </h2>
          </div>

          {/* 3 Questions Ladder */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Traditional Travel Sites</span>
              <p className="text-sm sm:text-base font-bold text-foreground">“Where should I go?”</p>
              <p className="text-xs text-muted-foreground">Focuses only on destinations and inspiration.</p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Tour Marketplaces</span>
              <p className="text-sm sm:text-base font-bold text-foreground">“Which trip should I book?”</p>
              <p className="text-xs text-muted-foreground">Focuses strictly on the checkout transaction.</p>
            </div>

            <div className="p-5 rounded-2xl border border-primary/30 bg-primary/5 space-y-2">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">MyGroupTrip</span>
              <p className="text-sm sm:text-base font-bold text-foreground">“How do all of us travel together?”</p>
              <p className="text-xs text-muted-foreground">Solves the entire journey from discovery to return.</p>
            </div>
          </div>

          {/* Capability Grid */}
          <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card space-y-6">
            <h3 className="font-bold text-base sm:text-lg text-foreground">
              That's why the platform combines:
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Group Trip Discovery</h4>
                <p className="text-xs text-muted-foreground">Find professionally operated departures.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Trip Planning</h4>
                <p className="text-xs text-muted-foreground">Bring important journey info together.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Booking Infrastructure</h4>
                <p className="text-xs text-muted-foreground">Connect travelers with operators.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Group Coordination</h4>
                <p className="text-xs text-muted-foreground">Help people stay organized on the road.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Shared Expenses</h4>
                <p className="text-xs text-muted-foreground">Keep group spending transparent.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Convoy &amp; Regroup Tools</h4>
                <p className="text-xs text-muted-foreground">Coordinate while moving between locations.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Emergency Tools</h4>
                <p className="text-xs text-muted-foreground">Provide supported SOS functionality.</p>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-xs sm:text-sm text-foreground">Trip Experiences</h4>
                <p className="text-xs text-muted-foreground">Keep the journey connected beyond logistics.</p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            10. OUR VISION
            ========================================================================= */}
        <section className="space-y-6 pt-4 border-t border-border text-center sm:text-left">
          <div className="space-y-2">
            <span className="text-xs font-bold text-primary uppercase tracking-widest block">The Vision</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
              Build the operating platform for group travel.
            </h2>
          </div>

          <div className="p-6 sm:p-10 rounded-3xl border border-border bg-card space-y-6 text-left">
            <div className="space-y-3 max-w-3xl">
              <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">
                Group travel is more than a transaction. It starts with an idea, becomes a plan, turns into a booking, and eventually becomes a shared experience.
              </p>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Our vision is to build technology that connects those stages:
              </p>
            </div>

            {/* The 6-Stage Process Flow */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 py-2 text-xs sm:text-sm font-bold">
              <span className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20">Discover</span>
              <span className="text-muted-foreground"></span>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20">Plan</span>
              <span className="text-muted-foreground"></span>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20">Organize</span>
              <span className="text-muted-foreground"></span>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20">Book</span>
              <span className="text-muted-foreground"></span>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20">Travel</span>
              <span className="text-muted-foreground"></span>
              <span className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground">Experience</span>
            </div>

            <p className="text-[15px] leading-relaxed text-slate-700">
              We are starting with group travel in India and building step by step around the real problems faced by travelers, communities, and independent tour operators.
            </p>
          </div>
        </section>

        {/* =========================================================================
            11. THE JOURNEY IS JUST BEGINNING (CTA)
            ========================================================================= */}
        <section className="p-8 sm:p-12 rounded-3xl border border-primary/20 bg-gradient-to-b from-card via-card to-primary/5 space-y-8 text-center sm:text-left">
          <div className="space-y-4 max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-black font-display text-foreground">
              The journey is just beginning.
            </h2>
            <p className="text-[15px] leading-relaxed text-slate-700">
              MyGroupTrip is an early-stage platform, and we are building it alongside the travelers, communities, and operators who use it. We won't claim millions of travelers, thousands of bookings, or hundreds of partners before those numbers are real. We would rather build trust through the product itself.
            </p>
            <div className="pt-2">
              <p className="text-base sm:text-lg font-black text-primary font-display">
                Many paths. One journey.
              </p>
              <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
                Travel together. Arrive together.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/trips">
              <Button className="rounded-xl px-5 h-11 font-bold text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20">
                Explore Trips
              </Button>
            </Link>
            <Link to="/community-trips">
              <Button variant="outline" className="rounded-xl px-5 h-11 font-bold text-xs border-border hover:bg-muted">
                Community Trips
              </Button>
            </Link>
            <a href={`${PARTNER_BASE_URL}`} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="rounded-xl px-5 h-11 font-bold text-xs border-border hover:bg-muted">
                Become a Tour Operator
              </Button>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}