/**
 * Central Feature Flags for MyGroupTrip Web
 * 
 * Manual Agency Booking Mode:
 * - Online automated booking & payment gateway is temporarily disabled for Phase 1.
 * - Travelers can explore trips, view details, compare packages, and chat/contact the agency.
 * - Operators record bookings manually/offline.
 */
export const AGENCY_FEATURES = {
  // Online automated booking & gateway checkout (temporarily disabled for Phase 1)
  AGENCY_ONLINE_BOOKING_ENABLED: false,

  // Manual offline booking tracking & manifest (active for Phase 1)
  AGENCY_MANUAL_BOOKING_ENABLED: true,
};
