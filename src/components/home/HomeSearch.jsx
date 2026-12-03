import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, MapPin, Minus, Plus, X } from "lucide-react";
import { useAppNavigate } from "@/components/AppRouter";
import { getAllDestinationsList } from "@/data/destinations.data";
import { Category3D } from "./HomeIcons";
import { SEARCH_CATEGORIES, TRIP_LENGTHS, TRAVELLER_TYPES } from "./homeData";

/*
 * Homepage search (client feedback, 2 Dec):
 *  - Cleartrip-style category pills with colourful round icons
 *  - one bar: Where → When → Travellers. A white highlight slides between the fields,
 *    hovering a field tints it, and choosing a value moves you on to the next field.
 */

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function nextMonths(count = 12) {
  const out = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 0; i < count; i += 1) {
    out.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      month: d.toLocaleString("en-IN", { month: "short" }),
      year: d.getFullYear(),
      label: d.toLocaleString("en-IN", { month: "long", year: "numeric" }),
    });
    d.setMonth(d.getMonth() + 1);
  }
  return out;
}

export default function HomeSearch() {
  const navigate = useAppNavigate();
  const [cat, setCat] = useState("packages");
  const [active, setActive] = useState(null); // "where" | "when" | "travellers" | null
  const [where, setWhere] = useState("");
  const [month, setMonth] = useState(null);
  const [length, setLength] = useState("any");
  const [people, setPeople] = useState(0);
  const [travelType, setTravelType] = useState("");
  const [filters, setFilters] = useState({ verified: false, women: false, budget: false });

  const barRef = useRef(null);
  const inputRef = useRef(null);
  const segRefs = { where: useRef(null), when: useRef(null), travellers: useRef(null) };
  const [thumb, setThumb] = useState(null);

  const current = SEARCH_CATEGORIES.find((c) => c.id === cat) || SEARCH_CATEGORIES[0];
  const months = useMemo(() => nextMonths(12), []);
  const destinations = useMemo(() => getAllDestinationsList(), []);
  const suggestions = useMemo(() => {
    const q = where.trim().toLowerCase();
    const list = q
      ? destinations.filter((d) => `${d.name} ${d.state}`.toLowerCase().includes(q))
      : destinations;
    return list.slice(0, 6);
  }, [where, destinations]);

  // Slide the white highlight to the active field.
  useIsoLayoutEffect(() => {
    const el = active ? segRefs[active].current : null;
    if (!el || !barRef.current) {
      setThumb(null);
      return;
    }
    setThumb({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Close the open field on outside click or Escape.
  useEffect(() => {
    if (!active) return undefined;
    const onDown = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) setActive(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setActive(null);
    };
    const onResize = () => setActive(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [active]);

  useEffect(() => {
    if (active === "where") inputRef.current?.focus();
  }, [active]);

  const monthLabel = month ? months.find((m) => m.value === month)?.label : "";
  const lengthLabel = length !== "any" ? TRIP_LENGTHS.find((l) => l.id === length)?.label : "";
  const whenSummary = [monthLabel, lengthLabel].filter(Boolean).join(" · ");
  const peopleSummary = people > 0 ? `${people} ${people === 1 ? "traveller" : "travellers"}${travelType ? ` · ${travelType}` : ""}` : travelType;

  const submit = (e) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    if (where.trim()) p.set(cat === "events" ? "search" : "destination", where.trim());
    if (month) p.set("month", month);
    if (length !== "any") p.set("duration", length);
    if (people > 0) p.set("travellers", String(people));
    if (travelType) p.set("group", travelType.toLowerCase());
    if (filters.verified) p.set("verified", "1");
    if (filters.women) p.set("women_only", "1");
    if (filters.budget) p.set("max_price", "15000");
    const qs = p.toString();
    setActive(null);
    navigate(`${current.path}${qs ? `?${qs}` : ""}`);
  };

  const segBase =
    "relative z-[1] flex min-w-0 flex-1 cursor-pointer flex-col justify-center rounded-full px-6 py-3 text-left transition-colors duration-300 ease-out";
  const segState = (key) =>
    active === key ? "" : active ? "hover:bg-slate-200/70" : "hover:bg-slate-100";
  const divider = (a, b) => (
    <span
      aria-hidden="true"
      className={`hidden h-8 w-px shrink-0 self-center bg-slate-200 transition-opacity duration-300 lg:block ${active === a || active === b ? "opacity-0" : "opacity-100"}`}
    />
  );
  const popCls = "absolute z-30 mt-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.18)] animate-[popIn_220ms_cubic-bezier(.2,.8,.2,1)]";

  return (
    <section className="relative z-20 mx-auto mt-4 max-w-6xl px-4 sm:px-6 md:-mt-24 lg:px-8">
      <style>{"@keyframes popIn{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}"}</style>
      <form onSubmit={submit} className="rounded-[28px] border border-slate-100 bg-white shadow-[0_30px_70px_rgba(15,23,42,0.18)]">
        {/* Category pills */}
        <div role="tablist" aria-label="What are you looking for" className="hidden gap-2 md:flex overflow-x-auto rounded-t-[28px] bg-[#F3F6FB] p-3 [scrollbar-width:none] sm:p-4 lg:justify-center">
          {SEARCH_CATEGORIES.map((c) => {
            const on = c.id === cat;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setCat(c.id)}
                className={`group flex shrink-0 items-center gap-3 rounded-full border py-2 pl-2 pr-5 text-[15px] font-medium transition-all duration-300 ease-out ${
                  on
                    ? "border-slate-200 bg-white text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.10)]"
                    : "border-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900"
                }`}
              >
                <span className={`transition-transform duration-300 ${on ? "scale-100" : "scale-90 group-hover:scale-100"}`}>
                  <Category3D name={c.icon} size={44} />
                </span>
                {c.label}
                {c.soon && <span className="rounded bg-slate-900 px-1.5 py-px text-[9px] font-semibold text-white">SOON</span>}
              </button>
            );
          })}
        </div>

        <div className="p-3 sm:p-4">
          {/* Where → When → Travellers bar */}
          <div
            ref={barRef}
            className={`relative flex flex-col gap-1 rounded-[32px] border border-slate-200 p-1.5 transition-colors duration-300 lg:flex-row lg:items-stretch lg:gap-0 lg:rounded-full ${active ? "bg-slate-100" : "bg-white"}`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 rounded-full bg-white shadow-[0_8px_24px_rgba(15,23,42,0.14)] transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={thumb ? { transform: `translate(${thumb.x}px, ${thumb.y}px)`, width: thumb.w, height: thumb.h, opacity: 1 } : { opacity: 0, width: 0, height: 0 }}
            />

            {/* Where */}
            <div ref={segRefs.where} className={`${segBase} ${segState("where")} lg:flex-[1.4]`} onClick={() => setActive("where")}>
              <label htmlFor="home-where" className="text-xs font-semibold text-slate-900">{current.whereLabel}</label>
              <input
                id="home-where"
                ref={inputRef}
                type="text"
                autoComplete="off"
                value={where}
                onFocus={() => setActive("where")}
                onChange={(e) => setWhere(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setActive("when");
                  }
                }}
                placeholder={current.placeholder}
                className="w-full truncate bg-transparent p-0 text-[15px] font-semibold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400"
              />
              {where && (
                <button type="button" aria-label="Clear destination" onClick={(e) => { e.stopPropagation(); setWhere(""); }} className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-slate-200 text-slate-600 hover:bg-slate-300">
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            {divider("where", "when")}

            {/* When */}
            <button type="button" ref={segRefs.when} aria-expanded={active === "when"} className={`${segBase} ${segState("when")}`} onClick={() => setActive(active === "when" ? null : "when")}>
              <span className="text-xs font-semibold text-slate-900">When</span>
              <span className={`truncate text-[15px] ${whenSummary ? "font-semibold text-slate-900" : "font-medium text-slate-400"}`}>{whenSummary || "Any month"}</span>
            </button>
            {divider("when", "travellers")}

            {/* Travellers + search */}
            <div ref={segRefs.travellers} className={`relative z-[1] flex min-w-0 flex-1 cursor-pointer flex-row items-center gap-3 rounded-full py-3 pl-6 pr-6 text-left transition-colors duration-300 ease-out lg:py-2 lg:pr-2 ${segState("travellers")}`} onClick={() => setActive("travellers")}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-xs font-semibold text-slate-900">Travellers</span>
                <span className={`truncate text-[15px] ${peopleSummary ? "font-semibold text-slate-900" : "font-medium text-slate-400"}`}>{peopleSummary || "Add travellers"}</span>
              </span>
              <button
                type="submit"
                onClick={(e) => e.stopPropagation()}
                className={`hidden shrink-0 items-center gap-2 rounded-full bg-[#FF5A2C] font-semibold text-white shadow-[0_10px_24px_rgba(255,90,44,0.40)] transition-all duration-300 hover:bg-[#E8481C] lg:flex ${active ? "h-12 px-6" : "h-12 w-12 justify-center"}`}
                aria-label="Search"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
                {active && <span>Search</span>}
              </button>
            </div>

            {/* Popovers */}
            {active === "where" && (
              <div className={`${popCls} left-0 top-full w-full lg:w-[420px]`} onMouseDown={(e) => e.preventDefault()}>
                <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{where ? "Matching destinations" : "Popular destinations"}</p>
                {suggestions.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-slate-600">Press Enter to search for “{where}”.</p>
                ) : (
                  <ul className="flex flex-col">
                    {suggestions.map((d) => (
                      <li key={d.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            setWhere(d.name);
                            setActive("when");
                          }}
                          className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-slate-50"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100"><MapPin className="h-5 w-5 text-slate-600" aria-hidden="true" /></span>
                          <span className="flex flex-col"><span className="text-[15px] font-medium text-slate-900">{d.name}</span><span className="text-xs font-medium text-slate-500">{d.state}</span></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {active === "when" && (
              <div className={`${popCls} left-0 top-full w-full lg:left-1/2 lg:w-[620px] lg:-translate-x-1/2`}>
                <p className="mb-2 text-sm font-semibold text-slate-900">Trip length</p>
                <div className="mb-5 flex flex-wrap gap-2">
                  {TRIP_LENGTHS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={length === l.id}
                      onClick={() => setLength(l.id)}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${length === l.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}
                    >
                      {l.id === "any" ? "Any length" : l.label}
                    </button>
                  ))}
                </div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">Month</p>
                  {month && <button type="button" onClick={() => setMonth(null)} className="text-xs font-medium text-slate-500 underline">Clear</button>}
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {months.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      aria-pressed={month === m.value}
                      onClick={() => {
                        setMonth(m.value);
                        setTimeout(() => setActive("travellers"), 180);
                      }}
                      className={`flex flex-col items-center rounded-2xl border py-3 transition-all duration-200 ${month === m.value ? "border-[#FF5A2C] bg-orange-50 text-[#C2410C]" : "border-slate-200 text-slate-700 hover:-translate-y-0.5 hover:border-slate-400"}`}
                    >
                      <span className="text-base font-semibold">{m.month}</span>
                      <span className="text-[11px] font-semibold opacity-70">{m.year}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {active === "travellers" && (
              <div className={`${popCls} right-0 top-full w-full lg:w-[380px]`}>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <span className="flex flex-col"><span className="text-[15px] font-medium text-slate-900">Travellers</span><span className="text-xs text-slate-500">How many are going?</span></span>
                  <span className="flex items-center gap-3">
                    <button type="button" aria-label="Fewer travellers" disabled={people === 0} onClick={() => setPeople((n) => Math.max(0, n - 1))} className="grid h-9 w-9 place-items-center rounded-full border border-slate-300 text-slate-700 transition-colors hover:border-slate-900 disabled:opacity-30">
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-6 text-center text-base font-semibold tabular-nums" aria-live="polite">{people}</span>
                    <button type="button" aria-label="More travellers" disabled={people >= 30} onClick={() => setPeople((n) => Math.min(30, n + 1))} className="grid h-9 w-9 place-items-center rounded-full border border-slate-300 text-slate-700 transition-colors hover:border-slate-900 disabled:opacity-30">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </span>
                </div>
                <p className="mb-2 mt-4 text-sm font-semibold text-slate-900">Travelling as</p>
                <div className="flex flex-wrap gap-2">
                  {TRAVELLER_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={travelType === t}
                      onClick={() => setTravelType(travelType === t ? "" : t)}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${travelType === t ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:border-slate-400"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button type="submit" className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FF5A2C] font-semibold text-white hover:bg-[#E8481C]">
                  <Search className="h-5 w-5" aria-hidden="true" /> Search
                </button>
              </div>
            )}
          </div>

          <button type="submit" className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FF5A2C] text-base font-semibold text-white shadow-[0_12px_28px_rgba(255,90,44,0.40)] hover:bg-[#E8481C] lg:hidden">
            <Search className="h-5 w-5" aria-hidden="true" /> Search
          </button>

          <div className="mt-3 hidden flex-wrap items-center gap-x-5 gap-y-2 px-2 md:flex">
            <span className="text-[13px] font-medium text-slate-500">Filters:</span>
            {[
              ["verified", "Verified operators only"],
              ["women", "Women-only groups"],
              ["budget", "Under ₹15,000"],
            ].map(([k, label]) => (
              <label key={k} className="flex min-h-[32px] cursor-pointer items-center gap-2 text-[13px] font-semibold text-slate-700">
                <input type="checkbox" checked={filters[k]} onChange={() => setFilters((f) => ({ ...f, [k]: !f[k] }))} className="h-[18px] w-[18px] accent-[#FF5A2C]" />
                {label}
              </label>
            ))}
          </div>
        </div>
      </form>
    </section>
  );
}
