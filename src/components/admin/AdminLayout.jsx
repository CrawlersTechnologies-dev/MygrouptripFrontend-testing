import React, { useState } from "react";
import { Link, NavLink, Navigate, useLocation, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { adminRoleLabel, canOpenAdminPage, firstAllowedAdminPage, isAdminUser } from "@/lib/adminAccess";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useThemeToggle } from "@/components/ThemeManager";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Building2,
  ShieldCheck,
  Calendar,
  Ticket,
  CreditCard,
  Landmark,
  Settings,
  LogOut,
  FileText,
  Menu,
  X,
  Trash2,
  Compass,
  HardDrive,
  Package,
  Receipt,
  Store,
  UserCog,
  ChevronDown,
  Moon,
  Sun,
  Lock,
} from "lucide-react";

const adminPageOf = (pathname) => String(pathname || "").split("/")[2] || "";

function AdminNavLink(props) {
  const { user } = useAuth();
  return canOpenAdminPage(user, adminPageOf(props.to)) ? <NavLink {...props} /> : null;
}

function AdminPageGate({ user, page }) {
  // The team page renders its own Super Admin-only notice.
  if (!page || page === "team" || canOpenAdminPage(user, page)) return <Outlet />;
  const fallback = firstAllowedAdminPage(user);
  if (page === "dashboard" && fallback) return <Navigate to={`/admin/${fallback}`} replace />;
  return (
    <div className="max-w-md mx-auto mt-16 text-center space-y-3 p-8 rounded-2xl bg-card border border-dashed border-border" data-testid="admin-no-access">
      <Lock className="w-8 h-8 text-muted-foreground mx-auto" />
      <p className="font-bold text-foreground">Your role doesn't include this section</p>
      <p className="text-xs text-muted-foreground">
        {fallback ? "Ask a Super Admin if you need access." : "Your role doesn't include any sections yet. Ask a Super Admin to update it."}
      </p>
      {fallback && (
        <Button asChild size="sm" className="rounded-xl text-xs font-bold">
          <Link to={`/admin/${fallback}`}>Go to my sections</Link>
        </Button>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { theme, toggle } = useThemeToggle();
  const isDark = theme === "dark" || (theme === "system" && typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);

  const isAdmin = isAdminUser(user);
  const isSuperAdmin = user?.admin_role === "SUPER_ADMIN";

  // Guard: require admin role
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl bg-card border border-border">
          <ShieldCheck className="w-12 h-12 text-destructive mx-auto" />
          <h1 className="text-xl font-bold font-display text-destructive">Access Restricted</h1>
          <p className="text-xs text-muted-foreground">
            Administrative access required. Log in with an admin account to access the MyGroupTrip Control Center.
          </p>
          <Button onClick={() => navigate("/login")} className="rounded-xl font-bold text-xs bg-primary">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  const initials = (user?.name || "A").split(" ").map((p) => p[0]).slice(0, 2).join("");

  const renderNavContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="p-5 space-y-6 flex-1 min-h-0 overflow-y-auto scroll-thin">
        {/* Brand Header matching User & Host apps */}
        <div className="px-1 pb-3 border-b border-border">
          <Link to="/admin/dashboard" className="flex items-center justify-between gap-2" data-testid="brand-link">
            <div className="flex items-center gap-2 font-brand text-lg font-black tracking-tight text-foreground min-w-0">
              <img src="/logo_transparent.png" alt="MyGroupTrip" className="w-5 h-5 object-contain shrink-0" />
              <span className="truncate">MyGroupTrip<span className="text-[#FF3B30]">.</span></span>
            </div>
            <Badge className="bg-[#001e40] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase shrink-0">
              ADMIN
            </Badge>
          </Link>
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest block mt-1">
            Control Center
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 text-sm font-medium">
          {/* 1. Dashboard */}
          <AdminNavLink
            to="/admin/dashboard"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </AdminNavLink>

          {/* 2. Analytics (/admin/analytics) */}
          <AdminNavLink
            to="/admin/analytics"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <BarChart3 className="w-4 h-4" /> Analytics
          </AdminNavLink>

          {/* 3. Users (/admin/users) */}
          <AdminNavLink
            to="/admin/users"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Users className="w-4 h-4" /> Users
          </AdminNavLink>

          {/* 4a. Tour Packages (/admin/tour-packages) */}
          <AdminNavLink
            to="/admin/tour-packages"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname === "/admin/tour-packages"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Package className="w-4 h-4" /> Tour Packages
          </AdminNavLink>

          {/* 4b. Tour Bookings (/admin/tour-bookings) */}
          <AdminNavLink
            to="/admin/tour-bookings"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname === "/admin/tour-bookings"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Receipt className="w-4 h-4" /> Tour Bookings
          </AdminNavLink>

          {/* 4c. Community Trips (/admin/community-trips) */}
          <AdminNavLink
            to="/admin/community-trips"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname === "/admin/community-trips"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Compass className="w-4 h-4" /> Community Trips
          </AdminNavLink>

          {/* 5. Agencies (/admin/agencies) */}
          <AdminNavLink
            to="/admin/agencies"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname.startsWith("/admin/agencies") || location.pathname === "/admin/agency-kyc"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4" /> Travel Agencies
            </div>
            <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold px-1.5 py-0.5 border border-emerald-500/30">
              KYC
            </Badge>
          </AdminNavLink>

          {/* 6. Event Hosts (/admin/hosts) */}
          <AdminNavLink
            to="/admin/hosts"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname.startsWith("/admin/hosts") || location.pathname === "/admin/kyc"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Users className="w-4 h-4" /> Event Hosts
            </div>
            <Badge className="bg-muted text-muted-foreground text-[9px] font-bold px-1.5 py-0.5 border border-border">
              SOON
            </Badge>
          </AdminNavLink>

          {/* 7. Events (/admin/events) */}
          <AdminNavLink
            to="/admin/events"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4" /> Events
            </div>
            <Badge className="bg-muted text-muted-foreground text-[9px] font-bold px-1.5 py-0.5 border border-border">
              SOON
            </Badge>
          </AdminNavLink>

          {/* 8. Tickets (/admin/tickets) */}
          <AdminNavLink
            to="/admin/tickets"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname === "/admin/tickets"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Ticket className="w-4 h-4" /> Tickets
          </AdminNavLink>

          {/* 9. Payments (/admin/payments) */}
          <AdminNavLink
            to="/admin/payments"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <CreditCard className="w-4 h-4" /> Payments
          </AdminNavLink>

          {/* 10. Payouts (/admin/payouts) */}
          <AdminNavLink
            to="/admin/payouts"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Landmark className="w-4 h-4" /> Payouts
          </AdminNavLink>

          {/* 11. Vendors (/admin/vendors) */}
          <AdminNavLink
            to="/admin/vendors"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname.startsWith("/admin/vendors")
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Store className="w-4 h-4" /> Vendors
            </div>
            <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold px-1.5 py-0.5 border border-emerald-500/30">
              EASY SPLIT
            </Badge>
          </AdminNavLink>

          {/* 11. Audit Logs (/admin/audit-logs) */}
          <AdminNavLink
            to="/admin/audit-logs"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive || location.pathname === "/admin/audit-logs" || location.pathname === "/admin/support"
                ? "bg-primary text-primary-foreground font-bold shadow-sm"
                : "text-foreground hover:bg-muted"
              }`
            }
          >
            <FileText className="w-4 h-4" /> Audit Logs
          </AdminNavLink>

          {/* 12. Deletions (/admin/deletions) */}
          <AdminNavLink
            to="/admin/deletions"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-destructive text-destructive-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Trash2 className="w-4 h-4 text-destructive" /> Deletions
          </AdminNavLink>

          <AdminNavLink
            to="/admin/storage"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <HardDrive className="w-4 h-4" /> Storage Cleanup
          </AdminNavLink>

          {isSuperAdmin && (
            <AdminNavLink
              to="/admin/team"
              onClick={() => setMobileDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
                }`
              }
            >
              <UserCog className="w-4 h-4" /> Team &amp; Roles
            </AdminNavLink>
          )}

          {/* 13. Settings (/admin/settings) */}
          <AdminNavLink
            to="/admin/settings"
            onClick={() => setMobileDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-foreground hover:bg-muted"
              }`
            }
          >
            <Settings className="w-4 h-4" /> Settings
          </AdminNavLink>
        </nav>
      </div>


    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row font-sans">
      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-card h-full z-10 shadow-2xl flex flex-col">
            <div className="absolute right-3 top-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavContent()}
          </div>
        </div>
      )}

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex w-64 bg-card border-r border-border flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      <div className="min-w-0 flex-1 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button type="button" variant="ghost" size="icon" onClick={() => setMobileDrawerOpen(true)} className="h-9 w-9 shrink-0 md:hidden" aria-label="Open navigation menu">
              <Menu className="h-5 w-5" />
            </Button>
            <span className="text-sm font-semibold text-muted-foreground">Admin workspace</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" className="h-auto gap-2 rounded-xl px-2 py-1.5 text-left" aria-label="Open admin profile menu">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarImage src={user?.picture} alt="" />
                  <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden min-w-0 sm:block">
                  <span className="block max-w-40 truncate text-xs font-semibold">{user?.name || "Admin"}</span>
                  <span className="block text-[10px] text-muted-foreground">{adminRoleLabel(user)}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-72 max-w-[calc(100vw-2rem)] rounded-xl p-2">
              <DropdownMenuLabel className="px-2 py-2 font-normal">
                <p className="truncate text-sm font-semibold">{user?.name || "Admin"}</p>
                <p className="mt-0.5 break-all text-xs text-muted-foreground">{user?.email}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-primary">{adminRoleLabel(user)}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void toggle()} data-testid="dark-mode-toggle" className="cursor-pointer rounded-lg px-2 py-2.5">
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {isDark ? "Light mode" : "Dark mode"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => logout("/")} className="cursor-pointer rounded-lg px-2 py-2.5 text-destructive focus:bg-destructive/10 focus:text-destructive">
                <LogOut className="h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 min-w-0 p-6 md:p-8 overflow-y-auto min-h-0">
          <React.Suspense fallback={<div className="flex items-center justify-center min-h-[40vh] text-muted-foreground text-xs font-bold">Loading portal section...</div>}>
            <AdminPageGate user={user} page={adminPageOf(location.pathname)} />
          </React.Suspense>
        </main>
      </div>
    </div>
  );
}
