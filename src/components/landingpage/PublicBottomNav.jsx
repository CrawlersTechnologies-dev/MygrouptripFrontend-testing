"use client";

import React, { useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { Home, Compass, Users2, Luggage, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

// Mobile bottom navigation for public pages. Account tabs go to /app for
// signed-in travellers; guests sign in first and then land on that tab.
// "Become a Partner" stays in the header drawer, not here.
const TABS = [
  { label: "Home", href: "/", icon: Home, testId: "public-bottom-home" },
  { label: "Packages", href: "/trips", icon: Compass, testId: "public-bottom-packages" },
  { label: "Community", href: "/community-trips", icon: Users2, testId: "public-bottom-community" },
  { label: "My Trips", href: "/user/trips", icon: Luggage, testId: "public-bottom-my-trips", requiresAuth: true },
  // Account opens the header's menu sheet (profile + all links in one place).
  { label: "Account", href: "/user/profile", icon: User, testId: "public-bottom-profile", opensMenu: true },
];

const isTabActive = (pathname, href) => {
  if (href === "/") return pathname === "/";
  if (href === "/user/trips") {
    return (
      pathname === "/user/trips" ||
      pathname.startsWith("/user/trips/") ||
      pathname === "/app/trips" ||
      pathname.startsWith("/app/trips/")
    );
  }
  if (href === "/user/profile") {
    // Active on /user/profile, /user/settings, etc., but explicitly exclude /user/trips
    const isTrips =
      pathname === "/user/trips" ||
      pathname.startsWith("/user/trips/") ||
      pathname === "/app/trips" ||
      pathname.startsWith("/app/trips/");
    if (isTrips) return false;
    return pathname.startsWith("/user") || pathname.startsWith("/app");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
};

// Pages with their own fixed bottom bar (package booking bar) set
// `data-booking-bar` on <body>; the nav and its spacer step aside there.
const HIDE_UNDER_BOOKING_BAR = "[body[data-booking-bar]_&]:hidden";

export const isNavInteractionBlocked = () => {
  if (typeof document === "undefined") return false;
  if (
    document.body.hasAttribute("data-trip-filters-open") ||
    document.body.hasAttribute("data-nav-blocked") ||
    document.body.hasAttribute("data-sheet-open") ||
    document.body.hasAttribute("data-scroll-locked") ||
    Boolean(document.querySelector('[role="dialog"][data-state="open"]')) ||
    Boolean(document.querySelector('[role="dialog"]:not([data-state="closed"])'))
  ) {
    return true;
  }
  const lastDismiss = (typeof window !== "undefined" && window.__mgt_last_sheet_dismiss_time) || 0;
  if (Date.now() - lastDismiss < 650) {
    return true;
  }
  return false;
};

function TabContent({ tab, active }) {
  return (
    <>
      <span
        className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${active ? "bg-primary/10" : ""
          }`}
      >
        <tab.icon className={`h-[18px] w-[18px] ${active ? "text-primary" : "text-muted-foreground"}`} />
      </span>
      <span className={`text-[11px] leading-none ${active ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}>
        {tab.label}
      </span>
    </>
  );
}

export default function PublicBottomNav({ withSpacer = true }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { user: authUser, openAuthModal } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const user = authUser || reduxUser;

  const lastModalDismissRef = useRef(0);
  const navigationPressRef = useRef(null);

  useEffect(() => {
    let wasActive = false;
    const checkModalState = () => {
      if (typeof document === "undefined") return;
      const isActive =
        document.body.hasAttribute("data-scroll-locked") ||
        document.body.hasAttribute("data-sheet-open") ||
        document.body.hasAttribute("data-trip-filters-open") ||
        document.body.hasAttribute("data-nav-blocked") ||
        Boolean(document.querySelector('[role="dialog"][data-state="open"]')) ||
        Boolean(document.querySelector('[role="dialog"]:not([data-state="closed"])'));

      if (isActive) navigationPressRef.current = null;
      if (wasActive && !isActive) {
        lastModalDismissRef.current = Date.now();
        if (typeof window !== "undefined") {
          const last = window.__mgt_last_sheet_dismiss_time || 0;
          if (!last || Date.now() - last > 2000) {
            window.__mgt_last_sheet_dismiss_time = Date.now();
          }
        }
      }
      wasActive = isActive;
    };

    checkModalState();
    const observer = new MutationObserver(checkModalState);
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const signInThenGo = (href) => {
    // Discard touch ghost clicks leaking through when closing mobile sheets/modals
    if (isNavInteractionBlocked()) {
      return;
    }
    if (typeof openAuthModal === "function") {
      openAuthModal({ intent: "LOGIN", onComplete: () => router.push(href) });
    } else {
      router.push("/login");
    }
  };

  const itemClass =
    "flex flex-1 flex-col items-center justify-center gap-1 py-1.5 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary rounded-xl";

  return (
    <>
      {withSpacer && (
        <div aria-hidden="true" className={`h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden ${HIDE_UNDER_BOOKING_BAR}`} />
      )}
      <nav
        onPointerDownCapture={(event) => {
          const target = event.target.closest?.("a, button");
          navigationPressRef.current = target &&
            !isNavInteractionBlocked()
            ? target : null;
        }}
        onPointerCancelCapture={() => { navigationPressRef.current = null; }}
        onClickCapture={(event) => {
          const target = event.target.closest?.("a, button");
          // A delayed compatibility click can land on a tab after a sheet closes.
          // Navigation requires its own pointer press; keyboard clicks have detail 0.
          if (isNavInteractionBlocked() || (event.detail > 0 && navigationPressRef.current !== target)) {
            event.preventDefault();
            event.stopPropagation();
          }
          navigationPressRef.current = null;
        }}
        aria-label="Bottom navigation"
        data-testid="public-bottom-nav"
        onTouchStartCapture={(e) => {
          if (isNavInteractionBlocked()) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onTouchEndCapture={(e) => {
          if (isNavInteractionBlocked()) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className={`md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-4px_rgba(0,0,0,0.08)] ${HIDE_UNDER_BOOKING_BAR}`}
      >
        <ul className="mx-auto flex h-16 max-w-lg items-stretch px-1.5">
          {TABS.map((tab) => {
            const active = isTabActive(pathname, tab.href);
            const guestTab = tab.requiresAuth && !user;
            if (tab.opensMenu) {
              return (
                <li key={tab.href} className="flex flex-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                      }
                      window.dispatchEvent(new CustomEvent("mgt:open-menu"));
                    }}
                    data-testid={tab.testId}
                    aria-label="Account and menu"
                    className={itemClass}
                  >
                    <TabContent tab={tab} active={active} />
                  </button>
                </li>
              );
            }
            return (
              <li key={tab.href} className="flex flex-1">
                {guestTab ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                      }
                      signInThenGo(tab.href);
                    }}
                    onPointerDown={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    onTouchStart={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    data-testid={tab.testId}
                    aria-label={`${tab.label} (sign in required)`}
                    className={itemClass}
                  >
                    <TabContent tab={tab} active={false} />
                  </button>
                ) : (
                  <Link
                    href={tab.href}
                    onClick={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    onPointerDown={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    onTouchStart={(e) => {
                      if (isNavInteractionBlocked()) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    data-testid={tab.testId}
                    aria-current={active ? "page" : undefined}
                    className={itemClass}
                  >
                    <TabContent tab={tab} active={active} />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
