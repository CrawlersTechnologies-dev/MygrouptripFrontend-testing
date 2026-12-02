/**
 * MyGroupTrip — Human Group Travel Marketplace Landing Page
 * Clean, editorial, authentic marketplace discovery for verified departures and community trips.
 */

import React from "react";
import HomeLanding from "./HomeLanding";
// Previous homepage kept for rollback: import MarketplaceLanding from "./MarketplaceLanding";

export default function MyGroupTrip() {
  return (
    <div className="min-h-screen bg-white text-foreground antialiased flex flex-col justify-between selection:bg-primary/20 selection:text-primary">
      <main className="flex-1">
        <HomeLanding />
      </main>
    </div>
  );
}