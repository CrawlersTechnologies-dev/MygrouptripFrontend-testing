import { createPortal } from "react-dom";
import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { usePathname } from "next/navigation";
import { ChevronDown, Plus, Briefcase, Ticket, Mountain, LogIn, Menu, X, MapPin, ShieldCheck, Users2, HelpCircle, Compass, CalendarDays } from "lucide-react";
import { AppLink as Link, useAppNavigate } from "@/components/AppRouter";
import LOGO from "@/components/ui/Logo";
import ProfileMenu from "@/components/landingpage/ProfileMenu";
import NotificationBell from "@/components/NotificationBell";
import { useAuth } from "@/contexts/AuthContext";
import { partnerBaseUrl } from "@/lib/partnerGateway";
import { adminRoleLabel, isAdminUser } from "@/lib/adminAccess";
import { Flag } from "./HomeIcons";
import { COUNTRIES } from "./homeData";

/*
 * Homepage header (Option B). User navigation on the left, partner navigation
 * kept separate in its own "For Partners" menu (change document, item 9).
 * Country / currency picker with flags (item 12): India is live, others marked "soon".
 */

const USER_LINKS = [
  { label: "Tour Packages", to: "/trips", icon: Compass },
  { label: "Community Trips", to: "/community-trips", icon: Users2 },
  { label: "Events", to: "/events", icon: CalendarDays },
  { label: "Adventures", to: "/adventure-trips", icon: Mountain, isNew: true },
];

const MORE_LINKS = [
  { label: "Destinations", to: "/destinations", icon: MapPin },
  { label: "Tour Operators", to: "/tour-operators", icon: ShieldCheck },
  { label: "Help & FAQ", to: "/help", icon: HelpCircle },
];

const isActive = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

const PARTNER_LINKS = [
  { label: "Tour Operators", text: "List packages & departures", icon: Briefcase, path: "/login?register=true" },
  { label: "Event Organisers", text: "Sell tickets for your events", icon: Ticket, path: "/login?register=true" },
  { label: "Adventure Organisers", text: "Offer activities (coming soon)", icon: Mountain, path: "/login?register=true" },
];

function useOutsideClose(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return ref;
}

export function CountryPicker({ compact = false, dropUp = false }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("IN");
  const ref = useOutsideClose(open, setOpen);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mgt_country");
      if (saved && COUNTRIES.some((c) => c.code === saved && c.live)) setCode(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const current = COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
  const pick = (c) => {
    if (!c.live) return;
    setCode(c.code);
    setOpen(false);
    try {
      window.localStorage.setItem("mgt_country", c.code);
    } catch {
      /* storage unavailable */
    }
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country and currency: ${current.name}, ${current.currency}`}
        className="flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:border-[#FF5A2C]"
      >
        <Flag code={current.code} />
        {compact ? current.symbol : `${current.code} · ${current.symbol} ${current.currency}`}
        <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Choose country and currency"
          className={`absolute right-0 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_rgba(15,23,42,0.16)] ${dropUp ? "bottom-12" : "top-12"}`}
        >
          {COUNTRIES.map((c) => (
            <li key={c.code} role="option" aria-selected={c.code === code} aria-disabled={!c.live}>
              <button
                type="button"
                disabled={!c.live}
                onClick={() => pick(c)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-800 enabled:hover:bg-orange-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                <Flag code={c.code} />
                <span className="flex-1">{c.name} · {c.currency}</span>
                {!c.live && <span className="text-[10px] font-semibold uppercase tracking-wide">Soon</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function usePlanTrip() {
  const { openAuthModal } = useAuth();
  const navigate = useAppNavigate();
  // Plan a Trip creates a community trip; guests must log in first (change document, item 9).
  return () => openAuthModal({ intent: "LOGIN", onComplete: () => navigate("/user/trips/new") });
}

export default function HomeHeader() {
  const { user: authUser, openAuthModal, logout } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const user = authUser || reduxUser;
  const planTrip = usePlanTrip();
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const partnersRef = useOutsideClose(partnersOpen, setPartnersOpen);
  const partnerUrl = partnerBaseUrl();
  const pathname = usePathname() || "/";

  useEffect(() => {
    setMenuOpen(false);
    setPartnersOpen(false);
  }, [pathname]);
  useEffect(() => {
    const open = () => setMenuOpen(true);
    window.addEventListener("mgt:open-menu", open);
    return () => window.removeEventListener("mgt:open-menu", open);
  }, []);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <LOGO />
        <nav aria-label="Main" className="ml-2 hidden items-center lg:flex">
          {USER_LINKS.map((l) => (
            <Link key={l.to} to={l.to} aria-current={isActive(pathname, l.to) ? "page" : undefined} className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold xl:px-3 ${isActive(pathname, l.to) ? "bg-orange-50 text-[#E8481C]" : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"}`}>
              {l.label}
              {l.isNew && <span className="rounded-md bg-[#FF5A2C] px-1.5 py-0.5 text-[10px] font-semibold text-white">NEW</span>}
            </Link>
          ))}
          <span className="mx-2 h-6 w-px bg-slate-200" aria-hidden="true" />
          <div ref={partnersRef} className="relative">
            <button
              type="button"
              onClick={() => setPartnersOpen((v) => !v)}
              aria-expanded={partnersOpen}
              aria-haspopup="true"
              className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${partnersOpen ? "bg-orange-50 text-[#E8481C]" : "text-slate-700 hover:bg-slate-50"}`}
            >
              For Partners <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
            {partnersOpen && (
              <div className="absolute left-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_20px_40px_rgba(15,23,42,0.16)]">
                {PARTNER_LINKS.map((p) => (
                  <a key={p.label} href={`${partnerUrl}${p.path}`} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-orange-50">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-[#FF5A2C]"><p.icon className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="flex flex-col"><span className="text-sm font-semibold text-slate-900">{p.label}</span><span className="text-xs text-slate-500">{p.text}</span></span>
                  </a>
                ))}
                <a href={`${partnerUrl}/login`} className="mt-1 flex items-center gap-2 rounded-xl border-t border-slate-100 px-3 pb-1.5 pt-3 text-sm font-medium text-slate-700 hover:text-[#E8481C]">
                  <LogIn className="h-4 w-4" aria-hidden="true" /> Partner login
                </a>
              </div>
            )}
          </div>
        </nav>
        <span className="flex-1" />
        <div className="hidden md:block"><CountryPicker /></div>
        <button
          type="button"
          onClick={planTrip}
          className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border-[1.5px] border-[#FF5A2C] px-3.5 text-sm font-semibold text-[#E8481C] hover:bg-orange-50 md:flex"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Plan a trip
        </button>
        {user && <NotificationBell />}
        {/* Phones: one Login button here; account + menu live behind the bottom nav's Account tab. */}
        {!user && (
          <button
            type="button"
            onClick={() => openAuthModal({ intent: "LOGIN" })}
            className="h-9 rounded-full border-[1.5px] border-slate-900 px-4 text-sm font-semibold text-slate-900 md:hidden"
          >
            Login
          </button>
        )}
        <div className="hidden md:block">
          <ProfileMenu
            user={user}
            onSignIn={() => openAuthModal({ intent: "LOGIN" })}
            onSignOut={() => typeof logout === "function" && logout("/")}
          />
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="hidden h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-800 md:grid lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {menuOpen && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 h-full w-full bg-slate-900/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-[340px] flex-col bg-white shadow-2xl animate-[slideIn_240ms_cubic-bezier(.2,.8,.2,1)]">
            <style>{"@keyframes slideIn{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}"}</style>
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <LOGO />
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
              {user ? (
                <div className="mb-2 rounded-2xl bg-slate-50 p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FF5A2C] text-sm font-semibold text-white">
                      {String(user.name || "T").trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-slate-900">{user.name || "Traveller"}</span>
                      <span className="block truncate text-xs text-slate-500">{user.email || user.phone || ""}</span>
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link to="/user/profile" className="flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800">My account</Link>
                    <Link to="/user/trips" className="flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800">My trips</Link>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); openAuthModal({ intent: "LOGIN" }); }}
                  className="mb-2 flex w-full items-center gap-3 rounded-2xl bg-slate-50 p-3 text-left"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-slate-500"><LogIn className="h-5 w-5" aria-hidden="true" /></span>
                  <span>
                    <span className="block text-[15px] font-semibold text-slate-900">Login or sign up</span>
                    <span className="block text-xs text-slate-500">See your trips, bookings and tickets</span>
                  </span>
                </button>
              )}
              {[...USER_LINKS, ...MORE_LINKS].map((l) => (
                <Link key={l.to} to={l.to} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium ${isActive(pathname, l.to) ? "bg-orange-50 text-[#E8481C]" : "text-slate-800 hover:bg-slate-50"}`}>
                  <l.icon className="h-5 w-5" aria-hidden="true" /> {l.label}
                  {l.isNew && <span className="rounded-md bg-[#FF5A2C] px-1.5 py-0.5 text-[10px] font-semibold text-white">NEW</span>}
                </Link>
              ))}
              <p className="mb-1 mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-slate-500">For partners</p>
              {PARTNER_LINKS.map((p) => (
                <a key={p.label} href={`${partnerUrl}${p.path}`} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium text-slate-800 hover:bg-slate-50">
                  <p.icon className="h-5 w-5 text-[#FF5A2C]" aria-hidden="true" /> {p.label}
                </a>
              ))}
            </nav>
            <div className="flex flex-col gap-2 border-t border-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {isAdminUser(user) && (
                <a href="/admin" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-800">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Admin portal · {adminRoleLabel(user)}
                </a>
              )}
              <button type="button" onClick={() => { setMenuOpen(false); planTrip(); }} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FF5A2C] text-sm font-semibold text-white">
                <Plus className="h-4 w-4" aria-hidden="true" /> Plan a trip
              </button>
              <div className="flex items-center justify-between gap-2">
                <CountryPicker dropUp />
                {user && (
                  <button type="button" onClick={() => { setMenuOpen(false); if (typeof logout === "function") logout("/"); }} className="h-10 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
                    Sign out
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      , document.body)}
    </header>
  );
}
