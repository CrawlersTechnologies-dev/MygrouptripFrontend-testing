// Mirrors ADMIN_PERMISSIONS in mygrouptrip_backend/src/utils/roles.ts; the backend enforces them.
export const ADMIN_SECTIONS = [
  { id: "DASHBOARD", label: "Dashboard", description: "Platform summary numbers" },
  { id: "ANALYTICS", label: "Analytics", description: "Traffic and conversion reports" },
  { id: "USERS", label: "Users", description: "Traveller accounts and suspensions" },
  { id: "TRIPS", label: "Trips", description: "Tour packages and community trips" },
  { id: "BOOKINGS", label: "Tour bookings", description: "Bookings, tickets and check-in" },
  { id: "AGENCIES", label: "Travel agencies", description: "Agency KYC and bank review" },
  { id: "HOSTS", label: "Event hosts", description: "Host profiles and KYC" },
  { id: "EVENTS", label: "Events", description: "Event moderation" },
  { id: "FINANCE", label: "Payments & payouts", description: "Refunds, payouts and vendors" },
  { id: "AUDIT_LOGS", label: "Audit logs", description: "Admin activity history" },
  { id: "DELETIONS", label: "Deletions", description: "Account deletion requests" },
  { id: "STORAGE", label: "Storage cleanup", description: "Unused media files" },
  { id: "SETTINGS", label: "Settings", description: "Platform settings" },
];

export const ADMIN_SECTION_LABELS = Object.fromEntries(ADMIN_SECTIONS.map((s) => [s.id, s.label]));

export const ADMIN_PAGE_SECTIONS = {
  dashboard: "DASHBOARD",
  analytics: "ANALYTICS",
  users: "USERS",
  "tour-packages": "TRIPS",
  "community-trips": "TRIPS",
  trips: "TRIPS",
  "tour-bookings": "BOOKINGS",
  tickets: "BOOKINGS",
  agencies: "AGENCIES",
  "agency-kyc": "AGENCIES",
  hosts: "HOSTS",
  kyc: "HOSTS",
  events: "EVENTS",
  payments: "FINANCE",
  payouts: "FINANCE",
  vendors: "FINANCE",
  "audit-logs": "AUDIT_LOGS",
  support: "AUDIT_LOGS",
  deletions: "DELETIONS",
  storage: "STORAGE",
  settings: "SETTINGS",
};

const PAGE_ORDER = ["dashboard", "analytics", "users", "tour-packages", "tour-bookings", "community-trips", "agencies", "hosts", "events", "tickets", "payments", "payouts", "vendors", "audit-logs", "deletions", "storage", "settings"];

const TEAM_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "CUSTOM"]);

/** Admin accounts, and partner accounts a Super Admin gave a team role. */
export const isAdminUser = (user) =>
  Boolean(user) &&
  (String(user.role || "").trim().toUpperCase() === "ADMIN" || user.account_type === "ADMIN" || TEAM_ROLES.has(user.admin_role));

export const isSuperAdminUser = (user) => user?.admin_role === "SUPER_ADMIN";

/** Admins created before roles existed have no admin_role and keep full access. */
export const hasFullAdminAccess = (user) => user?.admin_role !== "CUSTOM";

export function adminRoleLabel(user) {
  if (user?.admin_role === "SUPER_ADMIN") return "Super Admin";
  if (user?.admin_role === "CUSTOM") return user?.admin_role_name || "Custom role";
  return "Admin";
}

export function canOpenAdminPage(user, page) {
  if (page === "team") return isSuperAdminUser(user);
  if (hasFullAdminAccess(user)) return true;
  const section = ADMIN_PAGE_SECTIONS[page];
  return Boolean(section && (user?.admin_permissions || []).includes(section));
}

export function firstAllowedAdminPage(user) {
  return PAGE_ORDER.find((page) => canOpenAdminPage(user, page)) || null;
}
