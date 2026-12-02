"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown, LifeBuoy, Luggage, LogOut, Plus, ShieldCheck, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UserAvatar from "@/components/UserAvatar";
import { cn } from "@/lib/utils";
import { adminRoleLabel, isAdminUser } from "@/lib/adminAccess";
const ACCOUNT_LINKS = [
  { href: "/user/trips", label: "My Trips", icon: Luggage },
  { href: "/user/trips/new", label: "New Trip", icon: Plus },
  { href: "/user/profile", label: "My account", icon: User },
  { href: "/help", label: "Help centre", icon: LifeBuoy },
];

const rowClass = "rounded-xl px-2.5 py-2 gap-3 cursor-pointer text-foreground focus:bg-muted focus:text-foreground";

function RowIcon({ icon: Icon }) {
  return (
    <span className="flex w-8 h-8 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground">
      <Icon className="w-4 h-4" aria-hidden="true" />
    </span>
  );
}

export function greetingFor(user) {
  const first = String(user?.name || "").trim().split(/\s+/)[0];
  return first ? `Hi, ${first}` : "Hi Traveller";
}

/**
 * Header account control. Guests get Sign In / Create Account (both open the
 * identify-first auth modal, which branches to registration for new numbers)
 * plus Help centre (Become a Partner lives in the header and mobile drawer);
 * signed-in travelers get their trips plus one entry into the account area, whose
 * own left menu (AccountShell) lists bookings, wishlist, messages and settings.
 */
export default function ProfileMenu({ user, onSignIn, onSignOut, className = "" }) {
  const greeting = greetingFor(user);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid="nav-profile-trigger"
          aria-label={user ? `Account menu for ${user.name || "traveller"}` : "Sign in or create an account"}
          className={cn(
            "flex items-center gap-2 rounded-full border border-border bg-card p-1 sm:pr-3 text-sm font-semibold text-foreground transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:shadow-md cursor-pointer",
            className
          )}
        >
          {user ? (
            <UserAvatar size="sm" className="w-8 h-8 shrink-0" />
          ) : (
            <span className="flex w-8 h-8 items-center justify-center rounded-full bg-muted">
              <User className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          <span className="hidden sm:inline max-w-[9rem] truncate">{user ? greeting : "Sign in"}</span>
          <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={10} className="w-72 rounded-2xl border-border p-2 shadow-xl" data-testid="nav-profile-menu">
        {user ? (
          <>
            <div className="flex items-center gap-3 px-2.5 pt-1.5 pb-3">
              <UserAvatar size="sm" className="w-10 h-10 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-foreground truncate">{greeting}</div>
                {user.email ? <div className="text-xs text-muted-foreground truncate">{user.email}</div> : null}
              </div>
            </div>
            <DropdownMenuSeparator className="mx-1" />
            {isAdminUser(user) && (
              <DropdownMenuItem asChild className={rowClass}>
                {/* Full navigation: /admin is served by the Control Center app, not this router. */}
                <a href="/admin" data-testid="nav-admin-portal">
                  <RowIcon icon={ShieldCheck} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">Admin portal</span>
                    <span className="block text-[11px] text-muted-foreground truncate">{adminRoleLabel(user)}</span>
                  </span>
                </a>
              </DropdownMenuItem>
            )}
            {ACCOUNT_LINKS.map(({ href, label, icon }) => (
              <DropdownMenuItem key={href} asChild className={rowClass}>
                <Link href={href}>
                  <RowIcon icon={icon} />
                  <span className="text-sm font-medium">{label}</span>
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator className="mx-1" />
            <DropdownMenuItem onSelect={onSignOut} data-testid="nav-sign-out" className={rowClass}>
              <RowIcon icon={LogOut} />
              <span className="text-sm font-semibold">Sign Out</span>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <div className="px-2.5 pt-1.5 pb-3">
              <div className="text-base font-bold text-foreground">Welcome to MyGroupTrip</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">Save trips, join groups and track your bookings.</div>
            </div>
            <div className="grid gap-2 px-1 pb-2">
              <DropdownMenuItem
                onSelect={onSignIn}
                data-testid="nav-login-btn"
                className="h-11 justify-center rounded-xl bg-primary text-primary-foreground text-sm font-bold cursor-pointer shadow-sm focus:bg-primary/90 focus:text-primary-foreground"
              >
                Sign In
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={onSignIn}
                data-testid="nav-create-account-btn"
                className="h-11 justify-center rounded-xl border border-border bg-card text-foreground text-sm font-semibold cursor-pointer focus:bg-muted focus:text-foreground"
              >
                Create Account
              </DropdownMenuItem>
            </div>
            <DropdownMenuSeparator className="mx-1" />
            <DropdownMenuItem asChild className={rowClass}>
              <Link href="/help">
                <RowIcon icon={LifeBuoy} />
                <span className="text-sm font-medium">Help centre</span>
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
