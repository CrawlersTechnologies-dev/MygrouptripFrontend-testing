"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  Camera,
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Settings as SettingsIcon,
  Ticket,
  UserRound,
  Luggage,
  Receipt,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import EditProfileDialog from "@/components/account/EditProfileDialog";

const ACCOUNT_NAV = [
  { href: "/user/profile", label: "Profile", icon: UserRound, testId: "account-nav-profile" },
  { href: "/user/trips", label: "My Trips", icon: Luggage, testId: "account-nav-trips" },
  { href: "/user/my-bookings", label: "My Bookings", icon: Receipt, testId: "account-nav-bookings" },
  { href: "/user/events/my-tickets", label: "Event tickets", icon: Ticket, testId: "account-nav-tickets" },
  { href: "/user/wishlist", label: "Wishlist", icon: Heart, testId: "account-nav-wishlist" },
  { href: "/user/messages", label: "Messages", icon: MessageCircle, testId: "account-nav-messages" },
  { href: "/user/payment-history", label: "Payments", icon: CreditCard, testId: "account-nav-payments" },
  { href: "/user/settings", label: "Settings", icon: SettingsIcon, testId: "account-nav-settings" },
];

const itemBase =
  "flex min-h-[44px] items-center gap-3 shrink-0 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors whitespace-nowrap";

const AccountShellContext = createContext({ openEdit: () => { } });

/** Lets account pages open the shared profile editor. */
export function useAccountShell() {
  return useContext(AccountShellContext);
}

export function userPicture(user) {
  return user?.picture || user?.avatar || user?.avatar_url || user?.photo_url || "";
}

function joinedYear(createdAt) {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime()) ? null : date.getFullYear();
}

function IdentityHeader({ user, onEdit }) {
  const picture = userPicture(user);
  const since = joinedYear(user.created_at);
  const initials = (user.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const onPhotoPicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image too large (max 10MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => onEdit(event.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <section
      aria-label="Your profile"
      className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-[#FFF3EC] via-white to-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.05)] sm:p-7"
      data-testid="profile-identity-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
        <div className="relative shrink-0 self-start sm:self-center">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-4 border-card shadow-md">
            <AvatarImage src={picture} alt="" />
            <AvatarFallback className="bg-primary text-primary-foreground text-2xl sm:text-3xl font-extrabold font-display">
              {initials}
            </AvatarFallback>
          </Avatar>
          <label
            title="Change profile photo"
            className="absolute -bottom-1 -right-1 p-2 rounded-full bg-primary text-primary-foreground shadow-md hover:bg-primary/90 cursor-pointer border-2 border-card"
          >
            <Camera className="w-4 h-4" />
            <span className="sr-only">Change profile photo</span>
            <input type="file" accept="image/*" onChange={onPhotoPicked} className="hidden" data-testid="profile-photo-input" />
          </label>
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[22px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[28px]" data-testid="profile-name">
            {user.name || "Traveller"}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {since && <span>Traveller since {since}</span>}
            {user.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" /> {user.location}
              </span>
            )}
          </div>
          {user.bio && <p className="mt-2.5 text-sm text-foreground/90 leading-relaxed max-w-2xl">{user.bio}</p>}
        </div>
      </div>

      <div className="flex justify-end mt-3">
        <Button
          size="sm"
          onClick={() => onEdit()}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white shadow-xs hover:bg-slate-800"
          data-testid="profile-edit-btn"
        >
          <Pencil className="w-3.5 h-3.5" /> Edit profile
        </Button>
      </div>
    </section>
  );
}

/**
 * Account area frame: the traveller's identity across the top, then a "My account"
 * menu on the left (a scrollable tab row on mobile) and the selected page on the
 * right. Each entry is its own route, so the open section survives reloads and
 * the back button.
 */
export default function AccountShell({ title, description, actions, children }) {
  const pathname = usePathname() || "";
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [initialPhoto, setInitialPhoto] = useState(null);

  const openEdit = (photo = null) => {
    setInitialPhoto(photo);
    setEditOpen(true);
  };

  return (
    <AccountShellContext.Provider value={{ openEdit }}>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-24 font-sans sm:px-6 md:pb-12 lg:px-8">
        {user && <IdentityHeader user={user} onEdit={openEdit} />}

        <div className="md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-6 md:items-start">
          <aside className="mb-5 md:sticky md:top-6 md:mb-0 md:rounded-3xl md:border md:border-slate-200 md:bg-white md:p-3">
            <p className="hidden md:block px-3 pt-1 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              My account
            </p>
            <nav aria-label="Account" className="flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
              {ACCOUNT_NAV.map(({ href, label, icon: Icon, testId }) => {
                // B11: the old settings URL redirects to /user/payment-history; keep its tab lit meanwhile.
                const active =
                  pathname === href ||
                  (href === "/user/payment-history" && pathname === "/user/settings/payment-history");
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    data-testid={testId}
                    className={`${itemBase} border md:border-0 ${active
                      ? "border-orange-200 bg-orange-50 text-[#E8481C]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:bg-transparent"
                      }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
              <span className="hidden md:block my-2 border-t border-border" aria-hidden="true" />
              <button
                type="button"
                onClick={() => logout("/")}
                data-testid="account-signout-btn"
                className={`${itemBase} border md:border-0 border-destructive/30 bg-card md:bg-transparent text-destructive hover:bg-destructive/10 cursor-pointer`}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign out
              </button>
            </nav>
          </aside>

          <section className="min-w-0">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="min-w-0">
                <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[30px]">{title}</h1>
                {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
              </div>
              {actions}
            </header>
            {children}
          </section>
        </div>
      </div>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={(value) => {
          setEditOpen(value);
          if (!value) setInitialPhoto(null);
        }}
        initialPhoto={initialPhoto}
      />
    </AccountShellContext.Provider>
  );
}
