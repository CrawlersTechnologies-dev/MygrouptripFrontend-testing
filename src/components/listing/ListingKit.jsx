import React, { useEffect, useState } from "react";
import { SlidersHorizontal, X, ChevronRight, Search } from "lucide-react";
import { AppLink as Link } from "@/components/AppRouter";

/*
 * Shared building blocks for the customer listing pages (Option B style):
 * a light header band with breadcrumb + search, a filter sidebar that becomes a
 * bottom sheet on phones, removable "active filter" chips and a sort menu.
 */

export function ListingHeader({ crumbs = [], title, subtitle = "", accent = "#FF5A2C", children = null }) {
  return (
    <section className="border-b border-slate-200 bg-[#F3F6FB]">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-[13px] font-semibold text-slate-500">
            {crumbs.map((c, i) => (
              <React.Fragment key={c.label}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.to ? <Link to={c.to} className="hover:text-slate-900">{c.label}</Link> : <span className="text-slate-800" aria-current="page">{c.label}</span>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-900 sm:text-[38px]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] text-slate-600 sm:text-base">{subtitle}</p>}
        {children && <div className="mt-5">{children}</div>}
        <span className="mt-5 block h-1 w-16 rounded-full" style={{ background: accent }} aria-hidden="true" />
      </div>
    </section>
  );
}

/** Pill search input used on listing pages. */
export function ListingSearch({ value, onChange, placeholder = "Search", extra = null }) {
  return (
    <div className="flex flex-col gap-2 rounded-[22px] border border-slate-200 bg-white p-2 shadow-[0_10px_30px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center">
      <label className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2 transition-colors focus-within:bg-slate-50 hover:bg-slate-50">
        <Search className="h-5 w-5 shrink-0 text-[#FF5A2C]" aria-hidden="true" />
        <span className="sr-only">Search</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-9 w-full min-w-0 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400"
        />
        {value && (
          <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </label>
      {extra}
    </div>
  );
}

function FilterGroups({ groups }) {
  return (
    <div className="flex flex-col divide-y divide-slate-100">
      {groups.map((g) => (
        <fieldset key={g.id} className="py-4 first:pt-0 last:pb-0">
          <legend className="mb-2.5 text-sm font-extrabold text-slate-900">{g.label}</legend>
          {g.type === "toggle" ? (
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-slate-700">
              <span>{g.text}</span>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(g.value)}
                onClick={() => g.onChange(!g.value)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${g.value ? "bg-[#FF5A2C]" : "bg-slate-300"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${g.value ? "translate-x-[22px]" : "translate-x-0.5"}`} />
              </button>
            </label>
          ) : (
            <div className="flex flex-wrap gap-2">
              {g.options.map((o) => {
                const on = (g.value || "") === o.value;
                return (
                  <button
                    key={o.value || "all"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => g.onChange(on && o.value ? "" : o.value)}
                    className={`min-h-[36px] rounded-full border px-3.5 text-[13px] font-bold transition-all duration-200 ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>
      ))}
    </div>
  );
}

/** Desktop: sticky sidebar. Phone: a "Filters" button opening a bottom sheet. */
export function FilterPanel({ groups, activeCount = 0, resultCount = 0, onReset = () => {}, mode = "both" }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      {mode !== "button" && (
      <aside aria-label="Filters" className="hidden w-[280px] shrink-0 lg:block">
        <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters</h2>
            {activeCount > 0 && <button type="button" onClick={onReset} className="text-xs font-bold text-[#E8481C] hover:underline">Clear all</button>}
          </div>
          <FilterGroups groups={groups} />
        </div>
      </aside>
      )}

      {mode !== "sidebar" && (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters
        {activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#FF5A2C] px-1.5 text-[11px] font-extrabold text-white">{activeCount}</span>}
      </button>
      )}

      {mode !== "sidebar" && open && (
        <div className="fixed inset-0 z-[110] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" className="absolute inset-0 h-full w-full bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl bg-white shadow-2xl animate-[sheetUp_260ms_cubic-bezier(.2,.8,.2,1)]">
            <style>{"@keyframes sheetUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}"}</style>
            <span className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-slate-200" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <h2 className="text-lg font-extrabold text-slate-900">Filters</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-700"><X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4"><FilterGroups groups={groups} /></div>
            <div className="flex gap-3 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={onReset} className="h-12 rounded-2xl border border-slate-300 px-5 text-sm font-bold text-slate-800">Reset</button>
              <button type="button" onClick={() => setOpen(false)} className="h-12 flex-1 rounded-2xl bg-[#FF5A2C] text-sm font-extrabold text-white">
                Show {resultCount} {resultCount === 1 ? "result" : "results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Removable chips for the filters that are on. items: [{ key, label, onRemove }] */
export function ActiveChips({ items, onReset = () => {} }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((c) => (
        <button key={c.key} type="button" onClick={c.onRemove} className="flex items-center gap-1.5 rounded-full bg-orange-50 py-1.5 pl-3 pr-2 text-[13px] font-bold text-[#C2410C] ring-1 ring-orange-200 transition-colors hover:bg-orange-100">
          {c.label}
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      {items.length > 1 && <button type="button" onClick={onReset} className="text-[13px] font-bold text-slate-600 underline">Clear all</button>}
    </div>
  );
}

export function SortSelect({ value, onChange, options }) {
  return (
    <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
      <span className="hidden sm:inline">Sort by</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Sort results" className="h-11 rounded-full border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export const MONTH_OPTIONS = (() => {
  const out = [{ value: "", label: "Any" }];
  const d = new Date();
  d.setDate(1);
  for (let i = 0; i < 6; i += 1) {
    out.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-IN", { month: "short", year: "2-digit" }),
    });
    d.setMonth(d.getMonth() + 1);
  }
  return out;
})();

export const DURATION_OPTIONS = [
  { value: "", label: "Any" },
  { value: "2-3", label: "2–3 days" },
  { value: "4-6", label: "4–6 days" },
  { value: "7+", label: "7+ days" },
];

export const BUDGET_OPTIONS = [
  { value: "", label: "Any" },
  { value: "0-10000", label: "Under ₹10k" },
  { value: "10000-20000", label: "₹10k–20k" },
  { value: "20000-35000", label: "₹20k–35k" },
  { value: "35000-", label: "₹35k+" },
];
