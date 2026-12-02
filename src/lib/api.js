import axios from "axios";
import { clearLegacyStoredToken } from "@/lib/authSession";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
// Test deploys on a host the backend does not trust (e.g. *.netlify.app) set
// NEXT_PUBLIC_BROWSER_API_BASE to a same-origin proxy path such as "/mgt-api".
// Server-side code always talks to the backend directly. Unset in production.
const BROWSER_API_BASE = process.env.NEXT_PUBLIC_BROWSER_API_BASE;
export const API_BASE =
  typeof window !== "undefined" && BROWSER_API_BASE ? BROWSER_API_BASE : `${BACKEND_URL}/api`;
export const BACKEND_BASE = BACKEND_URL;

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  // Cookie-only sessions must authenticate every request, not just /auth/me.
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// In-flight GET request deduplication map (idempotent safe GETs only)
const inFlightGetMap = new Map();
const originalGet = api.get.bind(api);
api.get = function (url, config) {
  const paramsKey = config?.params ? JSON.stringify(config.params) : "";
  const token = config?.headers?.Authorization || "";
  const reqKey = `${url}?${paramsKey}|${config?.withCredentials ?? api.defaults.withCredentials}|${token || ""}|${Boolean(config?._skip401Redirect)}`;

  if (inFlightGetMap.has(reqKey)) {
    return inFlightGetMap.get(reqKey);
  }

  const promise = originalGet(url, config).finally(() => {
    inFlightGetMap.delete(reqKey);
  });

  inFlightGetMap.set(reqKey, promise);
  return promise;
};

// Sessions are carried ONLY by the httpOnly `access_token` cookie (B2). The JWT is
// never stored in localStorage or attached from JS, so an injected script cannot
// read or exfiltrate it. Callers that hold an explicit scoped token (e.g. account
// recovery) may still pass their own Authorization header per request.
if (typeof window !== "undefined") clearLegacyStoredToken();

// Global response interceptor for 401: immediate state reset on session revocation / expiry.
// No navigation here: public pages carry on signed out, and ProtectedRoute / AppGuard send
// signed-in-only pages to /login once the user is cleared.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      if (error?.config?._skip401Redirect) {
        // Caller opted out of the global purge/redirect (e.g. the silent
        // cookie-session probe in checkAuth). Keep the rejection clean.
        return Promise.reject(error);
      }
      const failingUrl = String(error?.config?.url || "");
      const isCredentialCall = /\/auth\/(login|register|otp|send-otp|verify-otp|resend|lookup|reset-password|forgot-password)/.test(failingUrl);
      if (isCredentialCall) {
        // Wrong-password / bad-OTP 401s are application errors the UI handles
        // inline. Do not wipe the session or hard-redirect while the user is
        // mid-typing (WEB-11).
        return Promise.reject(error);
      }
      if (typeof window !== "undefined") {
        clearLegacyStoredToken();
        localStorage.removeItem("mgt_active_mode");
        localStorage.removeItem("mgt_active_business_id");
        try { sessionStorage.clear(); } catch { }
        window.dispatchEvent(new CustomEvent("mgt_auth_revoked"));
      }
    }
    return Promise.reject(error);
  }
);

export function formatApiError(err) {
  if (err == null) return "Something went wrong. Please try again.";
  if (typeof err === "string") return normalizeErrorMessage(err);

  // Extract from Axios error object if passed directly
  const data = err?.response?.data;
  const detail = data?.detail ?? data?.message ?? data?.error ?? err?.message ?? err;

  let raw = "";
  if (typeof detail === "string") raw = detail;
  else if (Array.isArray(detail)) {
    raw = detail
      .map((e) => {
        if (typeof e === "string") return e;
        if (e && typeof e.message === "string") return e.message;
        if (e && typeof e.msg === "string") return e.msg;
        return JSON.stringify(e);
      })
      .filter(Boolean)
      .join(" ");
  } else if (detail && typeof detail.message === "string") raw = detail.message;
  else if (detail && typeof detail.msg === "string") raw = detail.msg;
  else raw = String(detail);

  return normalizeErrorMessage(raw);
}

function normalizeErrorMessage(msg) {
  const trimmed = String(msg || "").trim();
  if (!trimmed) return "Something went wrong. Please try again.";

  // Normalize common raw lowercase vendor errors
  if (/^invalid\s*otp$/i.test(trimmed) || /^otp\s*(not\s*match|mismatch)$/i.test(trimmed)) {
    return "Invalid OTP";
  }
  if (/^otp\s*expired$/i.test(trimmed)) {
    return "OTP expired";
  }

  // Ensure message starts with a capital letter
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export async function getPublicTrips(params = {}) {
  const queryParams = typeof params === "string" ? { search: params } : params;
  const res = await api.get("/trips/explore", { params: queryParams });
  return Array.isArray(res.data) ? res.data : (res.data?.items || res.data?.trips || []);
}

export async function getUserTrips() {
  const res = await api.get("/trips");
  return res.data?.trips || res.data || [];
}

export async function updateUserLocation(locationData) {
  const res = await api.put("/profile/location", locationData);
  return res.data;
}

export async function getPublicTripBySlug(operatorSlug, tripSlug) {
  const res = await api.get(`/trips/public/${operatorSlug}/${tripSlug}`);
  return res.data;
}

export async function getPublicTripSummary(tripIdOrOperatorSlug, maybeTripSlug) {
  if (maybeTripSlug) {
    return getPublicTripBySlug(tripIdOrOperatorSlug, maybeTripSlug);
  }
  const res = await api.get(`/trips/public/${tripIdOrOperatorSlug}`);
  return res.data;
}

export async function getTrip(tripId) {
  const res = await api.get(`/trips/${tripId}`);
  return res.data;
}
export const getTripDetail = getTrip;

export async function getTripMembers(tripId) {
  const res = await api.get(`/trips/${tripId}/members`);
  return res.data;
}

export async function requestToJoinTrip(tripId, vehicleType = "Car") {
  const res = await api.post(`/trips/${tripId}/join-request`, { vehicle_type: vehicleType });
  return res.data;
}

export async function getTripRequests(tripId) {
  const res = await api.get(`/trips/${tripId}/requests`);
  return res.data;
}

export async function updateJoinRequestStatus(tripId, userId, status) {
  const res = await api.put(`/trips/${tripId}/requests/${userId}`, { status });
  return res.data;
}

export async function updateTripSettings(tripId, settings) {
  const res = await api.put(`/trips/${tripId}/settings`, settings);
  return res.data;
}

// -----------------------------------------------------------------------------
// Phase 2: Events Platform APIs
// -----------------------------------------------------------------------------
export async function getPlatformRules() {
  const res = await api.get("/events/platform-rules");
  return res.data;
}

export async function createEvent(eventData) {
  const res = await api.post("/events", eventData);
  return res.data;
}

export async function createPublishOrder(eventId) {
  const res = await api.post(`/events/${eventId}/create-publish-order`);
  return res.data;
}

export async function verifyPublishPayment(eventId, paymentData) {
  const res = await api.post(`/events/${eventId}/verify-publish-payment`, paymentData);
  return res.data;
}

export async function getExploreEvents(params = {}) {
  const res = await api.get("/events/explore", { params });
  return res.data;
}

export async function getEventDetail(eventId) {
  const res = await api.get(`/events/${eventId}`);
  return res.data;
}

export async function bookEventTicket(eventId, bookingData) {
  const res = await api.post(`/events/${eventId}/book`, bookingData);
  return res.data;
}

export async function verifyQrCheckIn(eventId, qrCodeHash) {
  const res = await api.post(`/events/${eventId}/check-in`, { qr_code_hash: qrCodeHash });
  return res.data;
}

export async function postEventAnnouncement(eventId, title, content) {
  const res = await api.post(`/events/${eventId}/announcements`, { title, content });
  return res.data;
}

export async function postEventReview(eventId, rating, comment, photos = []) {
  const res = await api.post(`/events/${eventId}/reviews`, { rating, comment, photos });
  return res.data;
}


export async function updateEvent(eventId, payload) {
  const res = await api.put(`/events/${eventId}`, payload);
  return res.data;
}

export async function deleteEvent(eventId) {
  const res = await api.delete(`/events/${eventId}`);
  return res.data;
}

export async function duplicateEvent(eventId) {
  const res = await api.post(`/events/${eventId}/duplicate`);
  return res.data;
}

export async function regenerateInviteCode(tripId) {
  const res = await api.post(`/trips/${tripId}/regenerate-invite`);
  return res.data;
}

export async function createPaymentOrder(eventId, orderData) {
  const res = await api.post(`/events/${eventId}/create-payment-order`, orderData);
  return res.data;
}

export async function verifyPaymentSignature(eventId, verificationData) {
  const res = await api.post(`/events/${eventId}/verify-payment`, verificationData);
  return res.data;
}

export async function manageBookingRefund(eventId, bookingId, action, reason) {
  const res = await api.post(`/events/${eventId}/bookings/${bookingId}/refund`, { action, reason });
  return res.data;
}

export async function getMyEventBookings() {
  const res = await api.get("/events/my-bookings");
  return res.data;
}

export async function cancelPendingBooking(bookingId) {
  const res = await api.post(`/events/bookings/${bookingId}/cancel`);
  return res.data;
}

export async function getPaymentHistory() {
  const res = await api.get("/user/payment-history");
  return res.data;
}

export async function getEventAnalyticsRevenue(eventId) {
  const res = await api.get(`/host/events/${eventId}/analytics`);
  return res.data;
}

export async function getEventSettlementDetails(eventId) {
  const res = await api.get(`/host/events/${eventId}/settlement`);
  return res.data;
}

export async function requestDeleteAccountOtp() {
  const res = await api.post("/account/delete/request-otp");
  return res.data;
}

export async function confirmDeleteAccount(confirmation_text, otp, reason) {
  const res = await api.post("/account/delete/confirm", { confirmation_text, otp, reason });
  return res.data;
}

export async function requestRemoveBankAccountOtp() {
  const res = await api.post("/account/bank-account/request-otp");
  return res.data;
}

export async function deactivateBankAccount(otp, accountId) {
  const res = await api.post("/account/bank-account/deactivate", { otp, accountId });
  return res.data;
}

export async function getHostBankAccounts() {
  const res = await api.get("/host/bank-accounts");
  return res.data;
}

export async function addHostBankAccount(data) {
  const res = await api.post("/host/bank-account/add", data);
  return res.data;
}

export async function setPrimaryHostBankAccount(accountId) {
  const res = await api.post(`/host/bank-account/${accountId}/set-primary`);
  return res.data;
}
export const setPrimaryBankAccount = setPrimaryHostBankAccount;

export async function verifyHostBankAccountById(accountId) {
  const res = await api.post(`/host/bank-account/${accountId}/verify`);
  return res.data;
}

export async function updateHostBankAccount(accountId, payload) {
  const res = await api.put(`/host/bank-account/${accountId}`, payload);
  return res.data;
}

export async function deleteHostBankAccount(accountId) {
  const res = await api.delete(`/host/bank-account/${accountId}`);
  return res.data;
}

// -----------------------------------------------------------------------------
// Admin Portal API Helpers (/api/admin/*)
// -----------------------------------------------------------------------------
export async function getAdminDashboard() {
  const res = await api.get("/admin/dashboard");
  return res.data;
}

export async function getAdminUsers(params) {
  const res = await api.get("/admin/users", { params });
  return res.data;
}

export async function getAdminUserProfile(userId) {
  const res = await api.get(`/admin/users/${encodeURIComponent(userId)}`);
  return res.data;
}

export async function updateAdminUserRole(userId, role) {
  const res = await api.put(`/admin/users/${userId}/role`, { role });
  return res.data;
}

export async function getAdminTeam() {
  const res = await api.get("/admin/team");
  return res.data;
}

export async function searchAdminTeamCandidates(q) {
  const res = await api.get("/admin/team/candidates", { params: { q } });
  return res.data;
}

export async function setAdminTeamRole(userId, adminRole, roleId = null) {
  const body = adminRole === "CUSTOM" ? { admin_role: adminRole, role_id: roleId } : { admin_role: adminRole };
  const res = await api.put(`/admin/team/${encodeURIComponent(userId)}`, body);
  return res.data;
}

export async function getAdminRoles() {
  const res = await api.get("/admin/team/roles");
  return res.data;
}

export async function createAdminRole(role) {
  const res = await api.post("/admin/team/roles", role);
  return res.data;
}

export async function updateAdminRole(roleId, role) {
  const res = await api.put(`/admin/team/roles/${encodeURIComponent(roleId)}`, role);
  return res.data;
}

export async function deleteAdminRole(roleId) {
  const res = await api.delete(`/admin/team/roles/${encodeURIComponent(roleId)}`);
  return res.data;
}

export async function removeAdminTeamMember(userId) {
  const res = await api.delete(`/admin/team/${encodeURIComponent(userId)}`);
  return res.data;
}

export async function deleteAdminUser(userId) {
  const res = await api.delete(`/admin/users/${userId}`);
  return res.data;
}

export async function getAdminHosts(status) {
  const res = await api.get("/admin/hosts", { params: { status } });
  return res.data;
}

export async function reviewAdminHostKyc(kycId, action, rejection_reason) {
  const res = await api.post(`/admin/hosts/${kycId}/review`, { action, rejection_reason });
  return res.data;
}

export async function deleteAdminHost(hostId) {
  const res = await api.post(`/admin/hosts/${hostId}/delete`);
  return res.data;
}

// -----------------------------------------------------------------------------
// Travel Agency Admin API Helpers (/api/admin/agencies/*)
// -----------------------------------------------------------------------------
export async function getAdminAgencies(status) {
  const res = await api.get("/admin/agencies", { params: { status } });
  return res.data;
}

export async function reviewAdminAgencyKyc(agencyId, action, rejection_reason, correction_fields) {
  const body = { action, rejection_reason: rejection_reason || undefined };
  if (correction_fields?.length) body.correction_fields = correction_fields;
  const res = await api.post(`/admin/agencies/${agencyId}/review`, body);
  return res.data;
}

export async function reviewAdminAgencyBank(agencyId, action, rejection_reason, account_id) {
  const res = await api.post(`/admin/agencies/${agencyId}/bank/review`, { action, rejection_reason, account_id });
  return res.data;
}

export async function deleteAdminAgency(agencyId) {
  const res = await api.post(`/admin/agencies/${agencyId}/delete`);
  return res.data;
}

export async function getAdminTrips(params) {
  const res = await api.get("/admin/trips", { params });
  return res.data;
}

export async function updateAdminTripStatus(tripId, payload) {
  const res = await api.put(`/admin/trips/${tripId}/status`, payload);
  return res.data;
}

export async function deleteAdminTrip(tripId) {
  const res = await api.delete(`/admin/trips/${tripId}`);
  return res.data;
}

export async function getAdminEvents(params) {
  const res = await api.get("/admin/events", { params });
  return res.data;
}

export async function updateAdminEventStatus(eventId, payload) {
  const res = await api.put(`/admin/events/${eventId}/status`, payload);
  return res.data;
}

export async function updateAdminEventPrice(eventId, payload) {
  const res = await api.put(`/admin/events/${eventId}/price`, payload);
  return res.data;
}

export async function getAdminBookings(params) {
  const res = await api.get("/admin/bookings", { params });
  return res.data;
}

export async function reviewAdminRefund(bookingId, action) {
  const res = await api.post(`/admin/bookings/${bookingId}/refund`, { action });
  return res.data;
}

export async function getAdminAuditLogs() {
  const res = await api.get("/admin/audit-logs");
  return res.data;
}

export async function getAdminSettings() {
  const res = await api.get("/admin/settings");
  return res.data;
}

export async function updateAdminSettings(settings) {
  const res = await api.put("/admin/settings", { settings });
  return res.data;
}

export async function getPricingRules() {
  const res = await api.get("/agency/pricing-rules");
  return res.data;
}

export async function getAdminSettlements(params) {
  const res = await api.get("/admin/finance/settlements", { params });
  return res.data;
}

export async function actionAdminSettlement(tripId, payload) {
  const res = await api.post(`/admin/finance/settlements/${tripId}/action`, payload);
  return res.data;
}

export async function initiateAdminSettlement(tripId) {
  const res = await api.post(`/admin/finance/settlements/${encodeURIComponent(tripId)}/initiate`);
  return res.data;
}

export async function markAdminSettlementPaid(tripId, payload) {
  const res = await api.post(`/admin/finance/settlements/${encodeURIComponent(tripId)}/mark-paid`, payload);
  return res.data;
}

export async function holdAdminSettlement(tripId, reason) {
  const res = await api.post(`/admin/finance/settlements/${encodeURIComponent(tripId)}/hold`, { reason });
  return res.data;
}

export async function releaseAdminSettlementHold(tripId) {
  const res = await api.post(`/admin/finance/settlements/${encodeURIComponent(tripId)}/release-hold`);
  return res.data;
}

export async function getSettlementControls() {
  return (await api.get('/admin/finance/settlement-controls')).data;
}
export async function getCashfreeSettlementStatus(vendorId) {
  return (await api.get('/admin/finance/cashfree-status', { params: vendorId ? { vendor_id: vendorId } : {} })).data;
}
export async function getCashfreeVendors() {
  return (await api.get('/admin/finance/cashfree-vendors')).data;
}
export async function getCashfreeHostVendor(hostId) {
  return (await api.get(`/admin/finance/cashfree-vendor/${encodeURIComponent(hostId)}`)).data;
}
export async function syncCashfreeVendor(hostId) {
  return (await api.post(`/admin/finance/cashfree-vendor/sync/${encodeURIComponent(hostId)}`)).data;
}
export async function saveSettlementControls(payload) {
  return (await api.put('/admin/finance/settlement-controls', payload)).data;
}
export async function getSettlementPreview(tripId) {
  return (await api.get(`/admin/finance/settlements/${encodeURIComponent(tripId)}/preview`)).data;
}
export async function saveSettlementHold(scope, id, payload) {
  return (await api.put(`/admin/finance/settlement-holds/${scope}/${encodeURIComponent(id)}`, payload)).data;
}

/** commissionRate: 0–100, or null to follow the platform default again. */
export async function updateAdminAgencyCommission(agencyId, commissionRate) {
  const res = await api.put(`/admin/agencies/${agencyId}/commission`, { commission_rate: commissionRate });
  return res.data;
}

export async function getAdminTourBookingLedger(params) {
  const res = await api.get("/admin/finance/tour-bookings", { params });
  return res.data;
}

export async function getAdminTourBookings(params) {
  const res = await api.get("/admin/tour-bookings", { params });
  return res.data;
}

export async function getAdminTourReconciliation() {
  const res = await api.get("/admin/tour-bookings/reconciliation");
  return res.data;
}

export async function reconcileAdminTourBooking(bookingId) {
  const res = await api.post(`/admin/tour-bookings/${bookingId}/reconcile`);
  return res.data;
}

export async function refundAdminTourBooking(bookingId, reason) {
  const res = await api.post(`/admin/tour-bookings/${bookingId}/refund`, { reason });
  return res.data;
}

export async function updateAdminTourBookingStatus(bookingId, payload) {
  const res = await api.put(`/admin/tour-bookings/${bookingId}/status`, payload);
  return res.data;
}

export async function updateAdminTourTicketCheckIn(ticketId, checkedIn) {
  const res = await api.put(`/admin/tour-bookings/tickets/${ticketId}/check-in`, { checked_in: checkedIn });
  return res.data;
}

export async function getAdminAnalyticsOverview(days = 28) {
  const res = await api.get("/admin/analytics/overview", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsAcquisition(days = 28) {
  const res = await api.get("/admin/analytics/acquisition", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsSearch(startDate, endDate) {
  const res = await api.get("/admin/analytics/search", { params: { startDate, endDate } });
  return res.data;
}

export async function getAdminAnalyticsLandingPages(days = 28) {
  const res = await api.get("/admin/analytics/landing-pages", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsFunnel(days = 28) {
  const res = await api.get("/admin/analytics/funnel", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsEvents(days = 28) {
  const res = await api.get("/admin/analytics/events", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsRevenue(days = 28) {
  const res = await api.get("/admin/analytics/revenue", { params: { days } });
  return res.data;
}

export async function getAdminAnalyticsDevices(days = 28) {
  const res = await api.get("/admin/analytics/devices", { params: { days } });
  return res.data;
}

// -----------------------------------------------------------------------------
// Event Host API Helpers (/api/host/*)
// -----------------------------------------------------------------------------
export async function getHostProfile() {
  const res = await api.get("/host/profile");
  return res.data;
}

export async function saveHostDraft(step_completed, draft_data) {
  const res = await api.post("/host/onboarding/draft", { step_completed, draft_data });
  return res.data;
}

export async function submitHostApplication(payload) {
  const res = await api.post("/host/onboarding/submit", payload);
  return res.data;
}

export async function getHostDashboard() {
  const res = await api.get("/host/dashboard");
  return res.data;
}

export async function getPublicHostProfile(hostId) {
  const res = await api.get(`/events/hosts/${hostId}/public-profile`);
  return res.data;
}

// -----------------------------------------------------------------------------
// Travel Agency API Helpers (/api/agency/*)
// -----------------------------------------------------------------------------
export async function getMyAgencyProfile() {
  const res = await api.get("/agency/me");
  return res.data;
}

export async function saveAgencyDraft(data) {
  const res = await api.put("/agency/draft", data);
  return res.data;
}

export async function deleteAgencyDraft() {
  const res = await api.delete("/agency/draft");
  return res.data;
}

export async function submitAgencyApplication(data) {
  const res = await api.post("/agency/submit", data);
  return res.data;
}

export async function getPublicAgencyProfile(agencyId) {
  const res = await api.get(`/agency/public/${agencyId}`);
  return res.data;
}

export async function getPublicAgencies() {
  try {
    const res = await api.get("/agency/explore");
    return Array.isArray(res?.data) ? res.data : (res?.data?.agencies || []);
  } catch {
    const fallback = await api.get("/agency/operators").catch(() => null);
    return Array.isArray(fallback?.data) ? fallback.data : [];
  }
}

export async function getAgencyDashboard() {
  const res = await api.get("/agency/dashboard");
  return res.data;
}

export async function getAgencyTrips() {
  const res = await api.get("/agency/trips");
  return res.data || [];
}

export async function getAgencyConversations(params = {}) {
  const res = await api.get("/agency/conversations", { params });
  return res.data || [];
}

export async function getOrCreateAgencyConversation(data) {
  const res = await api.post("/agency/conversations", data);
  return res.data;
}

export async function sendAgencyConversationMessage(conversationId, message, senderRole = "CUSTOMER") {
  const res = await api.post(`/agency/conversations/${conversationId}/messages`, {
    message,
    sender_role: senderRole,
  });
  return res.data;
}

export async function getAgencyConversationMessages(conversationId) {
  const res = await api.get(`/agency/conversations/${conversationId}/messages`);
  return res.data || [];
}

// Marks the *other* party's messages in the thread as read. Without this the
// operator's sent-message ticks stay on a single check forever, because nothing
// on the customer side ever sets `read_at`.
export async function markAgencyConversationAsRead(conversationId) {
  try {
    const res = await api.patch(`/agency/conversations/${conversationId}/read`);
    return res.data;
  } catch {
    // Non-fatal: the operator still sees the receipt on their next poll.
    return null;
  }
}

export function getChatWebSocketUrl(conversationId) {
  // Auth via the httpOnly access_token cookie (same-site). Never put the JWT in
  // the URL query string where it leaks into logs/history (WEB-13).
  const wsProto = BACKEND_BASE.startsWith("https") ? "wss" : "ws";
  const wsHost = BACKEND_BASE.replace(/^https?:\/\//, "");
  return `${wsProto}://${wsHost}/api/ws/chat/${conversationId}`;
}

export async function deleteAgencyConversation(conversationId) {
  const res = await api.delete(`/agency/conversations/${conversationId}`);
  return res.data;
}

export async function deleteAgencyConversationMessage(conversationId, messageId) {
  const res = await api.delete(`/agency/conversations/${conversationId}/messages/${messageId}`);
  return res.data;
}

export async function editAgencyConversationMessage(conversationId, messageId, message) {
  const res = await api.patch(`/agency/conversations/${conversationId}/messages/${messageId}`, { message });
  return res.data;
}

// -----------------------------------------------------------------------------
// Agency Media Library (Upload once -> Reuse across Tours)
// -----------------------------------------------------------------------------
export async function getAgencyMedia(params = {}) {
  const res = await api.get("/agency/media", { params });
  return res.data || [];
}

export async function uploadAgencyMedia(data) {
  const res = await api.post("/agency/media", data);
  return res.data;
}

export async function deleteAgencyMedia(mediaId, params = {}) {
  const res = await api.delete(`/agency/media/${mediaId}`, { params });
  return res.data;
}

export async function getAgencyMediaFolders(params = {}) {
  const res = await api.get("/agency/media/folders", { params });
  return res.data || [];
}

export async function createAgencyMediaFolder(data) {
  const res = await api.post("/agency/media/folders", data);
  return res.data;
}

export async function deleteAgencyMediaFolder(folderId, params = {}) {
  const res = await api.delete(`/agency/media/folders/${folderId}`, { params });
  return res.data;
}

export async function assignAgencyMediaFolder(data) {
  const res = await api.post("/agency/media/assign-folder", data);
  return res.data;
}

// -----------------------------------------------------------------------------
// Agency Booking & Payment Flow (/api/agency/*)
// -----------------------------------------------------------------------------
export async function createAgencyTripOrder(tripId, data) {
  const res = await api.post(`/agency/trips/${tripId}/create-order`, data);
  return res.data;
}

export async function verifyAgencyTripPayment(tripId, data) {
  const res = await api.post(`/agency/trips/${tripId}/verify-payment`, data);
  return res.data;
}

export async function createManualAgencyBooking(tripId, data) {
  const res = await api.post(`/agency/trips/${tripId}/manual-booking`, data);
  return res.data;
}

export async function lookupTraveler(query) {
  const res = await api.get('/agency/travelers/lookup', { params: { query } });
  return res.data?.travelers || [];
}

export async function getMyAgencyBookings() {
  const res = await api.get('/agency/bookings/my');
  return res.data || [];
}

export async function getAgencyRefundPreview(orderId) {
  const res = await api.get(`/agency/bookings/${orderId}/refund-preview`);
  return res.data;
}

export async function cancelAgencyBooking(orderId, reason) {
  const res = await api.post(`/agency/bookings/${orderId}/cancel`, { reason });
  return res.data;
}

export async function getAgencySettlementSummary() {
  const res = await api.get('/agency/settlements/summary');
  return res.data;
}

export async function completeTrip(tripId) {
  const res = await api.post(`/trips/${tripId}/complete`);
  return res.data;
}

export async function cancelTrip(tripId) {
  const res = await api.post(`/trips/${tripId}/cancel`);
  return res.data;
}

export async function reopenTrip(tripId) {
  const res = await api.post(`/trips/${tripId}/reopen`);
  return res.data;
}

export async function saveAgencyBankAccount(data) {
  const res = await api.post('/agency/bank-account', data);
  return res.data;
}

export async function getAgencyBankAccounts() {
  const res = await api.get('/agency/bank-accounts');
  return res.data;
}

export async function addAgencyBankAccount(data) {
  const res = await api.post('/agency/bank-account/add', data);
  return res.data;
}

export async function updateAgencyBankAccount(accountId, data) {
  const res = await api.put(`/agency/bank-account/${accountId}`, data);
  return res.data;
}

export async function deleteAgencyBankAccount(accountId) {
  const res = await api.delete(`/agency/bank-account/${accountId}`);
  return res.data;
}

export async function verifyAgencyBankAccountById(accountId) {
  const res = await api.post(`/agency/bank-account/${accountId}/verify`);
  return res.data;
}

export async function setPrimaryAgencyBankAccount(accountId) {
  const res = await api.post(`/agency/bank-account/${accountId}/set-primary`);
  return res.data;
}

// --- Business & Operations APIs ---
export async function getBusinessKyc(businessId) {
  const res = await api.get(`/business/${businessId}/kyc`);
  return res.data;
}

export async function updateBusinessKyc(businessId, data) {
  const res = await api.put(`/business/${businessId}/kyc`, data);
  return res.data;
}

export async function getBusinessBankAccounts(businessId) {
  const res = await api.get(`/business/${businessId}/bank-accounts`);
  return res.data;
}

export async function addBusinessBankAccount(businessId, data) {
  const res = await api.post(`/business/${businessId}/bank-accounts`, data);
  return res.data;
}

export async function setPrimaryBusinessBankAccount(businessId, accountId) {
  const res = await api.patch(`/business/${businessId}/bank-accounts/${accountId}/set-primary`);
  return res.data;
}

export async function deleteBusinessBankAccount(businessId, accountId) {
  const res = await api.delete(`/business/${businessId}/bank-accounts/${accountId}`);
  return res.data;
}

export async function getBusinessTeam(businessId) {
  const res = await api.get(`/business/${businessId}/team`);
  return res.data;
}

export async function inviteBusinessTeamMember(businessId, data) {
  const res = await api.post(`/business/${businessId}/team`, data);
  return res.data;
}

export async function updateBusinessTeamMemberRole(businessId, memberId, role) {
  const res = await api.patch(`/business/${businessId}/team/${memberId}`, { role });
  return res.data;
}

export async function removeBusinessTeamMember(businessId, memberId) {
  const res = await api.delete(`/business/${businessId}/team/${memberId}`);
  return res.data;
}

export async function getDepartures(tripId) {
  const primary = tripId ? `/trips/${tripId}/departures` : "/agency/departures";
  const fallback = tripId ? `/agency/trips/${tripId}/departures` : "/agency/departures";
  try {
    const res = await api.get(primary);
    return res.data;
  } catch (primaryErr) {
    // Never swallow the first failure (WEB-24): if the fallback also fails,
    // surface the primary error (with context) instead of an opaque one.
    if (fallback === primary) throw primaryErr;
    try {
      const res = await api.get(fallback);
      return res.data;
    } catch (fallbackErr) {
      const detail =
        formatApiError(primaryErr) ||
        formatApiError(fallbackErr) ||
        "Failed to load departures.";
      throw new Error(detail);
    }
  }
}

export async function createTripDeparture(tripId, data) {
  const primary = `/trips/${tripId}/departures`;
  const fallback = `/agency/trips/${tripId}/departures`;
  try {
    const res = await api.post(primary, data);
    return res.data;
  } catch (primaryErr) {
    try {
      const res = await api.post(fallback, data);
      return res.data;
    } catch (fallbackErr) {
      const detail =
        formatApiError(primaryErr) ||
        formatApiError(fallbackErr) ||
        "Failed to create departure.";
      throw new Error(detail);
    }
  }
}

export async function updateDepartureStatus(departureId, status) {
  const res = await api.patch(`/departures/${departureId}/status`, { status });
  return res.data;
}

export async function getPassengerManifest(departureId) {
  const endpoint = departureId ? `/departures/${departureId}/manifest` : '/agency/manifest/current';
  const res = await api.get(endpoint);
  return res.data;
}

export async function toggleTicketCheckIn(ticketId, checkedIn) {
  const res = await api.patch(`/tickets/${ticketId}/check-in`, { checked_in: checkedIn });
  return res.data;
}

// -----------------------------------------------------------------------------
// Phase 3: Tour Marketplace, Departures, Seat Holds & Commercial Bookings
// -----------------------------------------------------------------------------

export async function getPublicTours(params = {}) {
  const res = await api.get('/tours', { params });
  return res.data;
}

export async function getTourDetail(slugOrId) {
  const res = await api.get(`/tours/${slugOrId}`);
  return res.data;
}

export async function getTourDepartures(tourId) {
  const res = await api.get(`/tours/${tourId}/departures`);
  return res.data;
}

export async function getDepartureAvailability(departureId) {
  const res = await api.get(`/tours/departures/${departureId}`);
  return res.data;
}

export async function acquireSeatHold(departureId, seatsCount = 1) {
  const res = await api.post(`/tours/departures/${departureId}/hold`, { seats_count: seatsCount });
  return res.data;
}

export async function releaseSeatHold(holdId) {
  const res = await api.delete(`/tours/holds/${holdId}`);
  return res.data;
}

export async function createTourCheckoutSession(departureId, seatsCount = 1, holdId = null, expectedTotalPaise = undefined) {
  const res = await api.post(`/tours/departures/${departureId}/checkout`, {
    seats_count: seatsCount,
    hold_id: holdId,
    ...(expectedTotalPaise !== undefined ? { expected_total_paise: String(expectedTotalPaise) } : {}),
  });
  return res.data;
}

export async function recoverTourBooking(bookingId) {
  const res = await api.post(`/tours/bookings/${bookingId}/recover`);
  return res.data;
}

export async function recoverTourDepartureCheckout(departureId) {
  const res = await api.post(`/tours/departures/${departureId}/checkout/recover`);
  return res.data;
}

export async function cancelTourBookingCheckout(bookingId) {
  const res = await api.post(`/tours/bookings/${bookingId}/cancel`);
  return res.data;
}

export async function cancelTourDepartureCheckout(departureId) {
  const res = await api.post(`/tours/departures/${departureId}/checkout/cancel`);
  return res.data;
}

export async function verifyTourBookingPayment(bookingId, paymentData) {
  const res = await api.post(`/tours/bookings/${bookingId}/verify`, paymentData);
  return res.data;
}

export async function getMyTourBookings() {
  const res = await api.get('/tours/bookings/my');
  return res.data;
}

// Wishlist (server-backed for signed-in users; items are { item_type: 'TOUR' | 'TRIP', item_id })
export async function getMyWishlist() {
  const res = await api.get('/users/me/wishlist');
  return Array.isArray(res.data?.items) ? res.data.items : [];
}

export async function addWishlistItem(item) {
  const res = await api.post('/users/me/wishlist', item);
  if (!res.data?.item?.key) throw new Error('Wishlist save was not confirmed');
  return res.data.item;
}

export async function removeWishlistItem({ item_type, item_id }) {
  const res = await api.delete(`/users/me/wishlist/${item_type.toLowerCase()}/${encodeURIComponent(item_id)}`);
  return res.data;
}

export async function mergeWishlist(items) {
  const res = await api.post('/users/me/wishlist/merge', { items });
  if (!Array.isArray(res.data?.items)) throw new Error('Wishlist merge was not confirmed');
  return res.data;
}

export async function getTourBookingDetails(bookingId) {
  const res = await api.get(`/tours/bookings/${bookingId}`);
  return res.data;
}

// Operator Tour Management APIs
export async function createOperatorTour(businessId, tourData) {
  const res = await api.post(`/tours/business/${businessId}`, tourData);
  return res.data;
}

export async function getOperatorTours(businessId) {
  const res = await api.get(`/tours/business/${businessId}`);
  return res.data;
}

export async function updateOperatorTour(businessId, tourId, tourData) {
  const res = await api.patch(`/tours/business/${businessId}/${tourId}`, tourData);
  return res.data;
}

export async function archiveOperatorTour(businessId, tourId) {
  const res = await api.delete(`/tours/business/${businessId}/${tourId}`);
  return res.data;
}

export async function createOperatorDeparture(businessId, tourId, departureData) {
  const res = await api.post(`/tours/business/${businessId}/${tourId}/departures`, departureData);
  return res.data;
}

export async function updateOperatorDeparture(businessId, departureId, departureData) {
  const res = await api.patch(`/tours/business/${businessId}/departures/${departureId}`, departureData);
  return res.data;
}

export async function getDeparturePassengerManifest(businessId, departureId) {
  const res = await api.get(`/tours/business/${businessId}/departures/${departureId}/manifest`);
  return res.data;
}



// Reconcile an existing payment; this endpoint never starts a new checkout or charge.
export async function reconcilePaymentOrder(orderId) {
  const res = await api.post(`/payments/reconcile/${encodeURIComponent(orderId)}`);
  return res.data;
}
