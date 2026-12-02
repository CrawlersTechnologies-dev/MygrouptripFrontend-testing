"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import LOGO from "../ui/Logo";
import { Menu, X, Home, MapPin, Building2, Users2, ShieldCheck } from "lucide-react";
import BecomeTourOperatorButton from "@/components/common/BecomeTourOperatorButton";
import ProfileMenu from "@/components/landingpage/ProfileMenu";
import { adminRoleLabel, isAdminUser } from "@/lib/adminAccess";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "@/components/NotificationBell";

const NAV_LINKS = [
  { name: "Home", href: "/", icon: Home },
  { name: "Tour Packages", href: "/trips", icon: Building2 },
  { name: "Community Trips", href: "/community-trips", icon: Users2 },
  { name: "Tour Operators", href: "/tour-operators", icon: ShieldCheck },
];

const EXPLORE_MORE_LINKS = [
  { name: "Destinations", href: "/destinations", icon: MapPin },
];

const isLinkActive = (pathname, href) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export default function Navbar() {
  const { user: authUser, openAuthModal, logout } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const user = authUser || reduxUser;
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname() || "/";

  // When inside user profile/account, hide top marketplace options to give an Airbnb-style dedicated account experience
  const isUserArea = pathname.startsWith("/user");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLoginClick = () => {
    if (typeof openAuthModal === "function") {
      openAuthModal({ intent: "LOGIN" });
    } else {
      router.push("/login");
    }
  };

  const handleSignOut = () => {
    if (typeof logout === "function") logout("/");
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-md transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 xl:gap-8 h-full shrink-0">
            <LOGO />

            {!isUserArea && (
              <nav aria-label="Main" className="hidden lg:flex items-center gap-1 xl:gap-2 text-sm h-full">
                {NAV_LINKS.map((link) => {
                  const active = isLinkActive(pathname, link.href);
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`group relative h-full flex items-center px-3.5 whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active
                        ? "text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground font-medium"
                        }`}
                    >
                      <span className="py-2 transition-colors duration-200">{link.name}</span>
                      {/* Bottom line for hover only */}
                      <span
                        className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t-full bg-primary opacity-0 scale-x-0 group-hover:opacity-100 group-hover:scale-x-100 transition-all duration-200 ease-out"
                      />
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isUserArea && (
              <div className="hidden sm:block">
                <BecomeTourOperatorButton size="sm" variant="partner" className="btn-pill" />
              </div>
            )}
            {user && <NotificationBell />}
            <div className="hidden md:block">
              <ProfileMenu user={user} onSignIn={handleLoginClick} onSignOut={handleSignOut} />
            </div>
            {!isUserArea && (
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-xl text-foreground hover:bg-secondary transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </header>

      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {mobileOpen && !isUserArea && (
            <div className="fixed inset-0 z-[100] lg:hidden">
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                onClick={() => setMobileOpen(false)}
                aria-hidden="true"
              />

              {/* Right to left side drawer */}
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 280 }}
                className="fixed inset-y-0 right-0 z-[101] h-full w-[85%] max-w-[320px] bg-background border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden"
                data-testid="public-mobile-drawer"
              >
                {/* Header inside drawer */}
                <div className="flex items-center justify-between px-5 h-16 border-b border-border/80 shrink-0">
                  <LOGO />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-2 -mr-2 rounded-xl text-foreground hover:bg-secondary transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Scrollable navigation links */}
                <div className="flex-1 px-4 py-5 space-y-6 overflow-y-auto">
                  <div>
                    <div className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Navigation
                    </div>
                    <nav aria-label="Main" className="flex flex-col space-y-1">
                      {NAV_LINKS.map((link) => (
                        <DrawerLink
                          key={link.name}
                          link={link}
                          active={isLinkActive(pathname, link.href)}
                          onNavigate={() => setMobileOpen(false)}
                        />
                      ))}
                    </nav>
                  </div>

                  <div>
                    <div className="px-3.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Explore more
                    </div>
                    <nav aria-label="Explore more" className="flex flex-col space-y-1">
                      {EXPLORE_MORE_LINKS.map((link) => (
                        <DrawerLink
                          key={link.name}
                          link={link}
                          active={isLinkActive(pathname, link.href)}
                          onNavigate={() => setMobileOpen(false)}
                        />
                      ))}
                    </nav>
                  </div>
                </div>

                {/* Footer actions */}
                <div className="p-4 border-t border-border/80 bg-muted/20 shrink-0 flex flex-col gap-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  {isAdminUser(user) && (
                    <a
                      href="/admin"
                      className="btn btn-outline btn-md w-full text-xs font-semibold gap-2"
                      data-testid="mobile-nav-admin-portal"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Admin portal · {adminRoleLabel(user)}
                    </a>
                  )}
                  <BecomeTourOperatorButton size="md" variant="partner" fullWidth onClick={() => setMobileOpen(false)} />
                  {!user && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        handleLoginClick();
                      }}
                      className="btn btn-primary btn-md w-full text-xs font-semibold cursor-pointer"
                      data-testid="mobile-nav-login-btn"
                    >
                      Sign In or Create Account
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

function DrawerLink({ link, active, onNavigate }) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${active
        ? "bg-primary/10 text-foreground font-bold"
        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60 font-medium"
        }`}
    >
      <Icon className={`w-4 h-4 ${active ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
      <span>{link.name}</span>
    </Link>
  );
}
