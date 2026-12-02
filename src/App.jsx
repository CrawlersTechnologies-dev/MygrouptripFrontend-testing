import React, { lazy, useEffect, useState } from "react";
// BrowserRouter moved to AppProviders (shared with the App Router Home route);
// App.jsx only needs the route primitives.
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import AppProviders from "@/components/providers/AppProviders";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicRoute from "@/components/PublicRoute";
import Login from "@/screens/Login";
import Register from "@/screens/Register";
import ForgotPassword from "@/screens/ForgotPassword";
import JoinTrip from "@/screens/JoinTrip";

import VerifyOtp from "./screens/VerifyOtp";
import ResetPassword from "./screens/ResetPassword";
import NotFound from "./screens/NotFound";

import AdminLayout from "@/components/admin/AdminLayout";
const AdminDashboard = lazy(() => import("@/screens/admin/AdminDashboard"));
const AdminAnalytics = lazy(() => import("@/screens/admin/AdminAnalytics"));
const AdminUsers = lazy(() => import("@/screens/admin/AdminUsers"));
const AdminTrips = lazy(() => import("@/screens/admin/AdminTrips"));
const AdminTourBookings = lazy(() => import("@/screens/admin/AdminTourBookings"));
const AdminHosts = lazy(() => import("@/screens/admin/AdminHosts"));
const AdminAgencies = lazy(() => import("@/screens/admin/AdminAgencies"));
const AdminKyc = lazy(() => import("@/screens/admin/AdminKyc"));
const AdminEvents = lazy(() => import("@/screens/admin/AdminEvents"));
const AdminTickets = lazy(() => import("@/screens/admin/AdminTickets"));
const AdminPayments = lazy(() => import("@/screens/admin/AdminPayments"));
const AdminVendors = lazy(() => import("@/screens/admin/AdminVendors"));
const AdminAuditLogs = lazy(() => import("@/screens/admin/AdminAuditLogs"));
const AdminSettings = lazy(() => import("@/screens/admin/AdminSettings"));
const AdminDeletions = lazy(() => import("@/screens/admin/AdminDeletions"));
const AdminStorage = lazy(() => import("@/screens/admin/AdminStorage"));
const AdminTeam = lazy(() => import("@/screens/admin/AdminTeam"));
const TripOverview = lazy(() => import("@/screens/TripOverview"));

/**
 * This router only serves the auth pages, /join and /admin; every other URL is a
 * Next route. A link from here to one of those must become a real page load,
 * otherwise this router renders its 404 at a URL that Next would serve. Only the
 * URL this document was loaded at gets the 404 screen.
 */
function NotServedHere({ documentPath }) {
  const location = useLocation();
  const handOff = location.pathname !== documentPath;
  useEffect(() => {
    if (handOff) window.location.replace(window.location.href);
  }, [handOff, location.key]);
  return handOff ? null : <NotFound />;
}

function App() {
  const [documentPath] = useState(() => window.location.pathname);
  return (
    <AppProviders>
      <Routes>
        {/* Public-only routes: Authenticated users visiting these routes are
            automatically redirected to /user/trips */}
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="/verify-otp" element={<PublicRoute><VerifyOtp /></PublicRoute>} />
        <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />

        {/* Join trip route — handled dynamically inside JoinTrip */}
        <Route path="/join" element={<JoinTrip />} />

        {/* Public Trip Overview compatibility fallback routes */}
        <Route path="/trips/:tripId/overview" element={<TripOverview router="spa" withSEO={false} />} />
        <Route path="/trips/:tripId" element={<TripOverview router="spa" withSEO={false} />} />

        {/* Dedicated Admin Portal Routes (/admin) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="tour-packages" element={<AdminTrips defaultType="agency" />} />
          <Route path="tour-bookings" element={<AdminTourBookings />} />
          <Route path="community-trips" element={<AdminTrips defaultType="community" />} />
          <Route path="trips" element={<AdminTrips defaultType="all" />} />
          <Route path="agencies" element={<AdminAgencies />} />
          <Route path="agency-kyc" element={<AdminAgencies />} />
          <Route path="hosts" element={<AdminHosts />} />
          <Route path="kyc" element={<AdminKyc />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="tickets" element={<AdminTickets />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="payouts" element={<AdminPayments />} />
          <Route path="vendors" element={<AdminVendors />} />
          <Route path="support" element={<AdminAuditLogs />} />
          <Route path="audit-logs" element={<AdminAuditLogs />} />
          <Route path="deletions" element={<AdminDeletions />} />
          <Route path="storage" element={<AdminStorage />} />
          <Route path="team" element={<AdminTeam />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotServedHere documentPath={documentPath} />} />
      </Routes>
    </AppProviders>
  );
}

export default App;