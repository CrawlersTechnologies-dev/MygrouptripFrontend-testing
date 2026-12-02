import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useSmartLocation } from "@/hooks/useSmartLocation";
import MyTripsTab from "@/components/trip/MyTripsTab";
import useTripInventorySocket from "@/hooks/useTripInventorySocket";
import { applyTripInventory } from "@/lib/tripInventory";

// The traveller's own trips. Tour packages live on the public /trips page,
// which signed-in travellers reach from the shared header.
export default function Trips() {
  const { user } = useAuth();
  const [myTrips, setMyTrips] = useState([]);
  const [loading, setLoading] = useState(true);


  const { location: smartLoc } = useSmartLocation();
  const [locationFilter, setLocationFilter] = useState("near_you"); // near_you | city | state | country | anywhere
  const [sortBy, setSortBy] = useState("nearest"); // nearest | upcoming | most_members | available_seats

  const reqSeqRef = useRef(0);

  const fetchTrips = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    try {
      const res = await api.get("/trips");
      if (seq !== reqSeqRef.current) return;
      setMyTrips(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      if (seq === reqSeqRef.current) setMyTrips([]);
      console.warn("Failed to load trips:", err);
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  }, []);

  useTripInventorySocket(null, payload => {
    if (payload.refresh_required) fetchTrips();
    else {
      ++reqSeqRef.current;
      setMyTrips(previous => previous.map(trip => applyTripInventory(trip, payload)));
    }
  }, !loading);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 font-sans sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] font-semibold text-slate-500">
        <Link href="/user/profile" className="hover:text-slate-900">My account</Link>
        <span aria-hidden="true">›</span>
        <span className="text-slate-800" aria-current="page">My Trips</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[34px]">My Trips</h1>
          <p className="mt-1 text-sm text-slate-600">Trips you host or have joined, with chat, live location and tools inside each one.</p>
        </div>
        <Link href="/user/trips/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FF5A2C] px-4 text-sm font-extrabold text-white hover:bg-[#E8481C]">+ Plan a trip</Link>
      </div>
      <MyTripsTab
        trips={myTrips}
        loading={loading}
        smartLoc={smartLoc}
        user={user}
        onRefresh={fetchTrips}
        locationFilter={locationFilter}
        setLocationFilter={setLocationFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
      />
    </div>
  );
}
