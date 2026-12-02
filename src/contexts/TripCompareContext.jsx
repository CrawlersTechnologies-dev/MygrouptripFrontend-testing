import React, { createContext, useContext, useState, useCallback } from "react";
import { toast } from "sonner";
import { Layers, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import TripCompareModal from "@/components/trip/TripCompareModal";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";
import { useAuth } from "@/contexts/AuthContext";
import { useSessionSelections } from "@/hooks/useSessionSelections";

const TripCompareContext = createContext(null);

export function TripCompareProvider({ children }) {
  const { user, loading } = useAuth() || {};
  const [compareTrips, setCompareTrips] = useSessionSelections("comparison", { user, loading, allowGuest: true, limit: 3 });
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [contactTrip, setContactTrip] = useState(null);

  const isCompared = useCallback(
    (tripId) => {
      if (!tripId) return false;
      return compareTrips.some((t) => (t.trip_id || t.id) === tripId);
    },
    [compareTrips]
  );

  const toggleCompare = useCallback((trip) => {
    if (!trip) return;
    const tripId = trip.trip_id || trip.id;
    const title = trip.title || trip.name || "Trip";

    setCompareTrips((prev) => {
      const exists = prev.some((t) => (t.trip_id || t.id) === tripId);
      if (exists) {
        // toast.info(`Removed "${title}" from comparison`);
        return prev.filter((t) => (t.trip_id || t.id) !== tripId);
      }
      if (prev.length >= 3) {
        // toast.error("You can compare up to 3 trips at a time.");
        return prev;
      }
      // toast.success(`Added "${title}" to compare!`);
      return [...prev, trip];
    });
  }, [setCompareTrips]);

  const removeCompareTrip = useCallback((tripId) => {
    setCompareTrips((prev) => prev.filter((t) => (t.trip_id || t.id) !== tripId));
  }, [setCompareTrips]);

  const clearCompare = useCallback(() => {
    setCompareTrips([]);
  }, [setCompareTrips]);

  return (
    <TripCompareContext.Provider
      value={{
        compareTrips,
        isCompareModalOpen,
        setIsCompareModalOpen,
        isCompared,
        toggleCompare,
        removeCompareTrip,
        clearCompare,
        contactTrip,
        setContactTrip,
      }}
    >
      {children}

      {/* Floating Compare Dock (Global across Marketplace and App) */}
      {compareTrips.length > 0 && (
        <div
          className="floating-compare-dock fixed left-1/2 -translate-x-1/2 z-50 max-w-xl w-[calc(100%-1.5rem)] sm:w-auto bg-card/95 backdrop-blur-md border-2 border-primary/30 shadow-2xl rounded-2xl p-2 sm:p-3 flex items-center justify-between gap-2 sm:gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300"
          data-testid="floating-compare-dock"
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground whitespace-nowrap">
                <span className="text-primary font-black">{compareTrips.length}</span>/3
                <span className="hidden sm:inline font-semibold text-muted-foreground ml-1">packages selected</span>
                <span className="sm:hidden font-semibold text-muted-foreground ml-1">trips</span>
              </div>
              <div className="text-[10px] text-muted-foreground hidden sm:block">
                {compareTrips.length === 1 ? "Select 1 more to compare" : "Ready to compare side-by-side"}
              </div>
            </div>

            {/* Micro thumbnails */}
            <div className="flex items-center -space-x-2 shrink-0">
              {compareTrips.map((ct) => (
                <div
                  key={ct.trip_id || ct.id}
                  className="w-7 h-7 rounded-lg overflow-hidden border-2 border-background shadow-xs relative group bg-muted"
                  title={ct.title || ct.name}
                >
                  <img
                    src={ct.cover_url || ct.cover_image || ct.cover || ct.image_url}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearCompare}
              className="rounded-xl text-xs h-8 sm:h-9 px-2 sm:px-2.5 font-bold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Clear
            </Button>

            {compareTrips.length === 1 ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  toast.info("Select 1 more package by clicking 'Compare' on its card to compare them side-by-side.")
                }
                className="rounded-xl font-bold text-xs h-8 sm:h-9 px-2.5 sm:px-3 border-primary/30 text-primary cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">+1 more</span>
                <span className="hidden sm:inline">Select 1 more</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setIsCompareModalOpen(true)}
                className="rounded-xl font-bold text-xs h-8 sm:h-9 px-3 sm:px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md gap-1.5 cursor-pointer whitespace-nowrap"
                data-testid="compare-now-btn"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Compare ({compareTrips.length})</span>
                <span className="hidden sm:inline">Compare Now ({compareTrips.length})</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Global Trip Compare Modal */}
      <TripCompareModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        trips={compareTrips}
        onRemoveTrip={removeCompareTrip}
        onContactAgency={(trip) => setContactTrip(trip)}
      />

      {/* Global Agency Chat Drawer */}
      {contactTrip && (
        <AgencyChatDrawer
          isOpen={Boolean(contactTrip)}
          onClose={() => setContactTrip(null)}
          agencyName={contactTrip.agency_name || contactTrip.host_display_name || "Tour Operator"}
          agencyLogo={contactTrip.operator_logo || contactTrip.host_avatar || contactTrip.agency_logo}
          hostProfileId={contactTrip.host_profile_id || contactTrip.host_id || contactTrip.agency_id}
          tripName={contactTrip.title || contactTrip.name}
          tripId={contactTrip.trip_id || contactTrip.id}
          tripPrice={contactTrip.price_per_person || contactTrip.unit_price || contactTrip.price}
          travelDate={contactTrip.travel_date || contactTrip.start_date}
          user={user}
        />
      )}
    </TripCompareContext.Provider>
  );
}

export function useTripCompare() {
  const context = useContext(TripCompareContext);
  if (!context) {
    return {
      compareTrips: [],
      isCompareModalOpen: false,
      setIsCompareModalOpen: () => { },
      isCompared: () => false,
      toggleCompare: () => { },
      removeCompareTrip: () => { },
      clearCompare: () => { },
      contactTrip: null,
      setContactTrip: () => { },
    };
  }
  return context;
}
