// Google-Maps-style category chips shown across the top of the map.
// Also exports the full "Nearby" category list (17 entries per spec).

export const TOP_CHIPS = [
  { id: "hotel", label: "Hotels", icon: "BedDouble" },
  { id: "food", label: "Restaurants", icon: "UtensilsCrossed" },
  { id: "petrol", label: "Gas", icon: "Fuel" },
  { id: "ev", label: "EV charging", icon: "Zap" },
  { id: "tourist", label: "Things to do", icon: "Landmark" },
  { id: "camping", label: "Campgrounds", icon: "Tent" },
  { id: "cafe", label: "Coffee", icon: "Coffee" },
  { id: "atm", label: "ATM", icon: "Banknote" },
  { id: "parking", label: "Parking", icon: "ParkingSquare" },
];

// Full 17-category Nearby grid per user spec.
export const NEARBY_CATEGORIES = [
  { id: "hotel",       label: "Hotels",         types: ["lodging"],                                icon: "BedDouble",       color: "#7C3AED" },
  { id: "food",        label: "Restaurants",    types: ["restaurant"],                             icon: "UtensilsCrossed", color: "#FF6B35" },
  { id: "hospital",    label: "Hospitals",      types: ["hospital"],                               icon: "Hospital",        color: "#DC2626" },
  { id: "police",      label: "Police",         types: ["police"],                                 icon: "Shield",          color: "#1E40AF" },
  { id: "petrol",      label: "Fuel stations",  types: ["gas_station"],                            icon: "Fuel",            color: "#EA580C" },
  { id: "ev",          label: "EV charging",    types: ["electric_vehicle_charging_station"],       keyword: "ev charging", icon: "Zap",             color: "#16A34A" },
  { id: "atm",         label: "ATM",            types: ["atm"],                                    icon: "Banknote",        color: "#0F766E" },
  { id: "parking",     label: "Parking",        types: ["parking"],                                icon: "ParkingSquare",   color: "#6366F1" },
  { id: "mechanic",    label: "Mechanic",       types: ["car_repair"],                             icon: "Wrench",          color: "#4B5563" },
  { id: "tyre",        label: "Tyre repair",    types: ["car_repair"], keyword: "tyre puncture",   icon: "Circle",          color: "#334155" },
  { id: "pharmacy",    label: "Medical shop",   types: ["pharmacy"],                               icon: "Pill",            color: "#0891B2" },
  { id: "cafe",        label: "Tea / Coffee",   types: ["cafe"],                                   icon: "Coffee",          color: "#B45309" },
  { id: "camping",     label: "Camping",        types: ["campground"],                             icon: "Tent",            color: "#65A30D" },
  { id: "washroom",    label: "Washroom",       types: ["establishment"], keyword: "washroom restroom", icon: "Bath",       color: "#64748B" },
  { id: "toilet",      label: "Public toilet",  types: ["establishment"], keyword: "public toilet",     icon: "Toilet",     color: "#94A3B8" },
  { id: "tourist",     label: "Attractions",    types: ["tourist_attraction"],                     icon: "Landmark",        color: "#8B5CF6" },
  { id: "viewpoint",   label: "Viewpoints",     types: ["tourist_attraction"], keyword: "viewpoint scenic", icon: "Mountain", color: "#7C2D12" },
];

// Radius per user spec: 2km, 5km, 10km, 20km (500m/1km removed).
export const RADIUS_OPTIONS = [
  { value: 2000,  label: "2 km"  },
  { value: 5000,  label: "5 km"  },
  { value: 10000, label: "10 km" },
  { value: 20000, label: "20 km" },
];

export const CATEGORY_MAP = Object.fromEntries(NEARBY_CATEGORIES.map((c) => [c.id, c]));
