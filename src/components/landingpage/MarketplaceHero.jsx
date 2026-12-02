import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Compass,
  Calendar,
  Search,
  Users2,
  Building2,
  X,
  Flame,
} from "lucide-react";

const HERO_SLIDE_IMAGES = [
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1920&h=1080&fit=crop&auto=format&q=85", // Himalayan Golden Peak
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1920&h=1080&fit=crop&auto=format&q=85", // Scenic Road Trip Expedition
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&h=1080&fit=crop&auto=format&q=85", // Coastal Beach & Tropical Waters
];

export default function MarketplaceHero() {
  const navigate = useNavigate();
  return <MarketplaceHeroView navigate={navigate} />;
}

// The loading shell and interactive homepage share this exact markup so the
// hero does not change design or dimensions when the client bundle arrives.
export function MarketplaceHeroView({ navigate = () => {}, loading = false }) {
  // Hero Background 3-Image Auto Slider (5s timer)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  useEffect(() => {
    if (loading) return;
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % HERO_SLIDE_IMAGES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [loading]);

  // Core Trip Model: "all" | "agency" | "community"
  const [tripModel, setTripModel] = useState("all");

  // Search Form States
  const [searchDestination, setSearchDestination] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchMonth, setSearchMonth] = useState("any");
  const [travellersCount, setTravellersCount] = useState("any");

  // Popular Destination Badges on Hero
  const topDestinationBadges = [
    {
      name: "Manali",
      state: "Himachal",
      image:
        "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Ladakh",
      state: "Himalayas",
      image:
        "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Goa",
      state: "West Coast",
      image:
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Spiti",
      state: "Himachal",
      image:
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Rishikesh",
      state: "Uttarakhand",
      image:
        "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Kerala",
      state: "South India",
      image:
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=300&q=80",
    },
    {
      name: "Meghalaya",
      state: "North East",
      image:
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=300&q=80",
    },
  ];

  // Enhanced Destination Search Suggestions with Real Photos & Categories
  const popularDestinations = [
    {
      name: "Manali",
      state: "Himachal Pradesh",
      tag: "Snow & Treks",
      category: "mountains",
      badge: "🔥 Trending",
      image:
        "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=200&q=80",
      slug: "manali",
    },
    {
      name: "Goa",
      state: "West Coast",
      tag: "Beach Camps & Nightlife",
      category: "beaches",
      badge: "🌴 Top Pick",
      image:
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=200&q=80",
      slug: "goa",
    },
    {
      name: "Ladakh",
      state: "Union Territory",
      tag: "High Passes & Lakes",
      category: "roadtrips",
      badge: "🏍️ Iconic Road Trip",
      image:
        "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=200&q=80",
      slug: "ladakh",
    },
    {
      name: "Spiti Valley",
      state: "Himachal Pradesh",
      tag: "Rugged Trans-Himalayas",
      category: "roadtrips",
      badge: "✨ Adventure",
      image:
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=200&q=80",
      slug: "spiti",
    },
    {
      name: "Rishikesh",
      state: "Uttarakhand",
      tag: "White River Rafting",
      category: "mountains",
      badge: "🌊 Popular",
      image:
        "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=200&q=80",
      slug: "rishikesh",
    },
    {
      name: "Munnar",
      state: "Kerala",
      tag: "Misty Tea Plantations",
      category: "mountains",
      badge: "🍃 Scenic Hills",
      image:
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=200&q=80",
      slug: "munnar",
    },
    {
      name: "Coorg",
      state: "Karnataka",
      tag: "Coffee Estates & Waterfalls",
      category: "roadtrips",
      badge: "☕ Weekend Trip",
      image:
        "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=200&q=80",
      slug: "coorg",
    },
    {
      name: "Hampi",
      state: "Karnataka",
      tag: "Ancient Ruins & Boulder Trails",
      category: "heritage",
      badge: "🏛️ UNESCO Heritage",
      image:
        "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=300&q=80",
      slug: "hampi",
    },
    {
      name: "Meghalaya",
      state: "North East",
      tag: "Living Root Bridges & Waterfalls",
      category: "mountains",
      badge: "🌧️ Nature Wonder",
      image:
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=200&q=80",
      slug: "meghalaya",
    },
    {
      name: "Rajasthan",
      state: "North India",
      tag: "Forts, Palaces & Desert Safari",
      category: "heritage",
      badge: "👑 Royal Trail",
      image:
        "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=200&q=80",
      slug: "rajasthan",
    },
    {
      name: "Kasol",
      state: "Himachal Pradesh",
      tag: "Parvati Valley, Cafes & Treks",
      category: "mountains",
      badge: "🌲 River Valleys",
      image:
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=200&q=80",
      slug: "kasol",
    },
    {
      name: "Wayanad",
      state: "Kerala",
      tag: "Caves, Waterfalls & Camping",
      category: "mountains",
      badge: "🌿 Nature Trails",
      image:
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=200&q=80",
      slug: "wayanad",
    },
    {
      name: "Ooty",
      state: "Tamil Nadu",
      tag: "Nilgiri Mountain Railway & Tea",
      category: "mountains",
      badge: "🚂 Heritage Hills",
      image:
        "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=200&q=80",
      slug: "ooty",
    },
    {
      name: "Pondicherry",
      state: "Tamil Nadu Coast",
      tag: "French Colony & Promenade Beach",
      category: "beaches",
      badge: "🥐 Heritage & Ocean",
      image:
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=200&q=80",
      slug: "pondicherry",
    },
  ];

  const filteredDestinations = popularDestinations.filter((d) => {
    const s = searchDestination.toLowerCase().trim();
    const matchesCategory =
      selectedCategory === "all" || d.category === selectedCategory;

    if (!s) return matchesCategory;

    const terms = s.split(/\s+/).filter(Boolean);
    const matchesSearch = terms.every(
      (term) =>
        d.name.toLowerCase().includes(term) ||
        d.state.toLowerCase().includes(term) ||
        d.tag.toLowerCase().includes(term) ||
        d.category.toLowerCase().includes(term)
    );

    return matchesSearch && matchesCategory;
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchDestination.trim())
      params.set("destination", searchDestination.trim());
    if (searchMonth !== "any") params.set("month", searchMonth);
    if (travellersCount !== "any") params.set("travellers", travellersCount);

    if (tripModel === "community") {
      navigate(`/community-trips?${params.toString()}`);
    } else if (tripModel === "operator") {
      params.set("filter", "operator");
      navigate(`/trips?${params.toString()}`);
    } else {
      navigate(`/trips?${params.toString()}`);
    }
  };

  return (
    <section data-marketplace-hero aria-busy={loading} inert={loading ? true : undefined} className="relative min-h-[50vh] sm:min-h-[66vh] flex flex-col justify-center bg-[#0B1220] overflow-visible pb-8 sm:pb-14 pt-4 sm:pt-6">
      {/* 1. Background Container */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {HERO_SLIDE_IMAGES.map((imgUrl, index) => (
          <div
            key={imgUrl}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out ${index === currentSlideIndex ? "opacity-35" : "opacity-0"
              }`}
            style={{ backgroundImage: `url(${imgUrl})` }}
            role="img"
            aria-label={`Hero background slide ${index + 1}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/75 via-[#0B1220]/50 to-[#0B1220]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-4 sm:pb-6 w-full text-center overflow-visible">
        {/* Main Headline & Subtitle */}
        <div className="max-w-4xl mx-auto mb-4 sm:mb-6 space-y-1.5 sm:space-y-3">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Find your next <span className="text-brand-coral">group trip</span>
          </h1>
          <p className="text-xs sm:text-base text-slate-200 font-normal">
            Verified tour operators and community trips
          </p>
        </div>

        {/* =========================================================================
            HERO SEARCH CARD (Destination Badges, Model Selector, Search Form)
            ========================================================================= */}
        <div className="max-w-5xl mx-auto relative z-30 text-left">
          {/* Top Destination Badges - Clean Smooth Horizontal Scroll for all screens */}
          <div className="flex items-center justify-start sm:justify-center gap-3 sm:gap-4 mb-3 sm:mb-4 overflow-x-auto no-scrollbar py-1 px-1">
            {topDestinationBadges.map((badge) => {
              const isSelected = searchDestination.toLowerCase() === badge.name.toLowerCase();
              return (
                <button
                  key={badge.name}
                  type="button"
                  onClick={() => setSearchDestination(isSelected ? "" : badge.name)}
                  className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full p-0.5 border-2 transition-all overflow-hidden shadow-md group-hover:scale-105 ${isSelected
                      ? "border-primary ring-2 ring-primary/40 scale-105"
                      : "border-primary/40 group-hover:border-primary"
                      }`}
                  >
                    <img
                      src={badge.image}
                      alt={badge.name}
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=300&q=80";
                      }}
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>
                  <span
                    className={`text-[11px] sm:caption font-bold transition-colors ${isSelected ? "text-primary font-black" : "text-white group-hover:text-primary"
                      }`}
                  >
                    {badge.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 backdrop-blur-2xl shadow-2xl border border-white/20 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white relative z-20 overflow-visible">
            {/* Trip Model Selector */}
            <div className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 mb-3 sm:mb-4 pb-2.5 sm:pb-3 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar w-full">
              <button
                type="button"
                onClick={() => setTripModel("all")}
                className={`btn btn-sm btn-pill shrink-0 whitespace-nowrap text-xs ${tripModel === "all"
                  ? "btn-primary"
                  : "btn-secondary text-slate-700 dark:text-slate-200"
                  }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>All Departures</span>
              </button>

              <button
                type="button"
                onClick={() => setTripModel("operator")}
                className={`btn btn-sm btn-pill shrink-0 whitespace-nowrap text-xs ${tripModel === "operator"
                  ? "btn-primary"
                  : "btn-secondary text-slate-700 dark:text-slate-200"
                  }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Tour Packages</span>
              </button>

              <button
                type="button"
                onClick={() => setTripModel("community")}
                className={`btn btn-sm btn-pill shrink-0 whitespace-nowrap text-xs ${tripModel === "community"
                  ? "btn-community shadow-md"
                  : "btn-secondary text-slate-700 dark:text-slate-200"
                  }`}
              >
                <Users2 className="w-3.5 h-3.5" />
                <span>Community Trips</span>
              </button>
            </div>

            {/* SEARCH FORM */}
            <form onSubmit={handleSearch}>
              <div className="relative rounded-2xl mb-3 sm:mb-4 p-[1.5px]">
                {/* 1-Loop Animated Glowing Spark Border on Landing */}
                <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none z-0">
                  <div className="spark-border-beam" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#0E1726] border border-slate-200/90 dark:border-slate-800 shadow-sm relative z-10">
                  {/* Column 1: Destination Search Input */}
                  <div
                    className={`md:col-span-6 relative p-2.5 sm:p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center gap-2.5 sm:gap-3 ${showSuggestions ? "z-50" : "z-10"
                      }`}
                  >
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="caption font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-[10px] sm:text-xs">
                        Where to?
                      </div>
                      <input
                        type="text"
                        placeholder="Search destination, state, activity..."
                        value={searchDestination}
                        onChange={(e) => {
                          setSearchDestination(e.target.value);
                          setShowSuggestions(true);
                        }}
                        onFocus={() => {
                          if (searchDestination.trim().length > 0) {
                            setShowSuggestions(true);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Escape" || e.key === "Tab") setShowSuggestions(false);
                        }}
                        className="w-full text-xs sm:text-sm font-semibold bg-transparent border-none p-0 focus:outline-none focus:ring-0 text-foreground placeholder:text-muted-foreground"
                      />
                    </div>
                    {searchDestination && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchDestination("");
                          setShowSuggestions(false);
                        }}
                        className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label="Clear destination"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Enhanced Destination Autocomplete Popover (Shows when searching) */}
                    {showSuggestions && (
                      <>
                        <div
                          className="fixed inset-0 z-40 bg-black/20 cursor-default"
                          onClick={() => setShowSuggestions(false)}
                        />
                        <div className="absolute top-full left-0 mt-2 p-3 sm:p-4 rounded-2xl sm:rounded-3xl z-50 shadow-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111C30] animate-in fade-in slide-in-from-top-2 duration-150 max-h-[260px] sm:max-h-[360px] w-full sm:min-w-[500px] md:min-w-[540px] overflow-y-auto">
                          {/* Header & Categories */}
                          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1.5">
                              <Compass className="w-3.5 h-3.5 text-primary" />
                              <span className="caption font-bold uppercase tracking-wider text-foreground text-[11px]">
                                Destinations
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold text-muted-foreground">
                              {filteredDestinations.length} results
                            </span>
                          </div>

                          {/* Category Filter Pills */}
                          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-2">
                            {[
                              { id: "all", label: "All" },
                              { id: "mountains", label: "🏔️ Mountains" },
                              { id: "beaches", label: "🏖️ Beaches" },
                              { id: "roadtrips", label: "🚗 Road Trips" },
                              { id: "heritage", label: "🏰 Heritage" },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedCategory(cat.id);
                                }}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${selectedCategory === cat.id
                                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                                  }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>

                          {/* Destinations Grid with Photos & Badges */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {filteredDestinations.slice(0, 8).map((dest) => (
                              <button
                                key={dest.slug}
                                type="button"
                                onClick={() => {
                                  setSearchDestination(dest.name);
                                  setShowSuggestions(false);
                                }}
                                className="flex items-center gap-2.5 p-2 rounded-xl text-left bg-slate-50/70 hover:bg-slate-100/90 dark:bg-slate-900/60 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 hover:border-primary/40 transition-all group cursor-pointer shadow-2xs"
                              >
                                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 shadow-xs border border-slate-200 dark:border-slate-700 bg-muted group-hover:scale-105 transition-transform">
                                  <img
                                    src={dest.image}
                                    alt={dest.name}
                                    onError={(e) => {
                                      e.currentTarget.src =
                                        "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=300&q=80";
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                    {dest.name}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground truncate">
                                    {dest.state}
                                  </div>
                                </div>
                                <span className="text-[9px] font-bold text-primary shrink-0">
                                  {dest.badge.split(" ")[0]}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Columns 2 & 3: Side-by-side 2-col on mobile, inline columns on desktop */}
                  <div className="grid grid-cols-2 md:contents gap-2">
                    {/* Column 2: When? */}
                    <div className="md:col-span-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 md:bg-transparent md:dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Calendar className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <label
                          htmlFor="hero-departure-month"
                          className="block caption font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-[10px] sm:text-xs"
                        >
                          When?
                        </label>
                        <select
                          id="hero-departure-month"
                          name="departure-month"
                          aria-label="Departure Month"
                          value={searchMonth}
                          onChange={(e) => {
                            setSearchMonth(e.target.value);
                            setShowSuggestions(false);
                          }}
                          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none border-none p-0 cursor-pointer [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-slate-900 dark:[&>option]:text-white truncate"
                        >
                          <option value="any">Any Month</option>
                          <option value="september">September</option>
                          <option value="october">October</option>
                          <option value="november">November</option>
                          <option value="december">December</option>
                          <option value="january">January</option>
                          <option value="february">February</option>
                          <option value="march">March</option>
                          <option value="april">April</option>
                          <option value="may">May</option>
                          <option value="june">June</option>
                          <option value="july">July</option>
                          <option value="august">August</option>
                        </select>
                      </div>
                    </div>

                    {/* Column 3: Travellers */}
                    <div className="md:col-span-3 p-2.5 sm:p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 md:bg-transparent md:dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Users2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <label
                          htmlFor="hero-travellers-count"
                          className="block caption font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 text-[10px] sm:text-xs"
                        >
                          Travellers
                        </label>
                        <select
                          id="hero-travellers-count"
                          name="travellers-count"
                          aria-label="Number of Travellers"
                          value={travellersCount}
                          onChange={(e) => {
                            setTravellersCount(e.target.value);
                            setShowSuggestions(false);
                          }}
                          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none border-none p-0 cursor-pointer [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-slate-900 dark:[&>option]:text-white truncate"
                        >
                          <option value="any">Any No.</option>
                          <option value="1">1 Solo</option>
                          <option value="2">2 Travellers</option>
                          <option value="3-5">3-5 (Small)</option>
                          <option value="6+">6+ (Group)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SEARCH ACTION BUTTON */}
              <div className="mt-3 sm:mt-5 flex justify-center">
                <button
                  type="submit"
                  className={`btn btn-md sm:btn-lg btn-pill h-11 sm:h-12 w-full sm:w-auto px-6 sm:px-8 shadow-xl hover:scale-102 active:scale-98 transition-all gap-2 cursor-pointer font-bold border border-white/30 outline-none ${tripModel === "community"
                    ? "btn-community hover:shadow-community/30"
                    : "btn-primary hover:shadow-primary/30"
                    }`}
                >
                  <Search className="w-4 h-4" />
                  <span>
                    {tripModel === "community"
                      ? "Explore Community Trips"
                      : "Search Scheduled Trips"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
