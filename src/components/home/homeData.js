/*
 * Static content for the homepage (Option B, approved design).
 * Photos are the same Unsplash destination photos used elsewhere on the site.
 */

export const unsplash = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const PHOTO = {
  ladakh: "1581793745862-99fde7fa73d2",
  goa: "1512343879784-a960bf40e7f2",
  varanasi: "1571536802807-30451e3955d8",
  udaipur: "1615836245337-f5b9b2303f10",
  kashmir: "1595815771614-ade9d652a65d",
  munnar: "1637066742971-726bee8d9f56",
  meghalaya: "1432405972618-c60b0225b8f9",
  manali: "1593181629936-11c609b8db9b",
  jaipur: "1599661046289-e31897846e41",
  beach: "1507525428034-b723cf961d3e",
  lake: "1464822759023-fed622ff2c3b",
  river: "1506744038136-46273834b3fb",
  himalaya: "1544735716-392fe2489ffa",
  temple: "1582510003544-4d00b7f74220",
};

/** Hero slider: 3 slides (change document, item 2). */
export const HERO_SLIDES = [
  {
    id: "ladakh",
    img: PHOTO.ladakh,
    alt: "A rider on an open mountain road in Ladakh",
    place: "Ladakh",
    title: "Group trips across India, with people who travel like you",
    text: "Book a verified tour package, join a free community trip, or find an event. All in one place.",
    cta: { label: "Explore Ladakh trips", to: "/destinations/ladakh" },
  },
  {
    id: "goa",
    img: PHOTO.goa,
    alt: "Palm-lined beach in Goa",
    place: "Goa",
    title: "Weekend escapes with a group that's already planned it",
    text: "Fixed departures from verified operators. Pick a date, pay securely, just show up.",
    cta: { label: "See weekend trips", to: "/weekend-trips" },
  },
  {
    id: "varanasi",
    img: PHOTO.varanasi,
    alt: "Evening on the ghats of Varanasi",
    place: "Varanasi",
    title: "Festivals, meetups and events, near you and across India",
    text: "See exact dates, prices and who's hosting before you book a ticket.",
    cta: { label: "Browse events", to: "/events" },
  },
];

/** Search categories (client: Packages, Community, Events, Adventures, Weekend; no treks/road trips/holidays). */
export const SEARCH_CATEGORIES = [
  { id: "packages", label: "Tour Packages", short: "Packages", path: "/trips", whereLabel: "Where to?", placeholder: "Search destinations", icon: "packages" },
  { id: "community", label: "Community Trips", short: "Community", path: "/community-trips", whereLabel: "Where to?", placeholder: "Find a group going your way", icon: "community" },
  { id: "events", label: "Events", short: "Events", path: "/events", whereLabel: "City or event", placeholder: "Festivals, concerts, meetups", icon: "events" },
  { id: "adventures", label: "Adventures", short: "Adventures", path: "/adventure-trips", whereLabel: "Activity or place", placeholder: "Rafting, paragliding, scuba", icon: "adventures" },
  { id: "weekend", label: "Weekend Trips", short: "Weekend", path: "/weekend-trips", whereLabel: "Leaving from", placeholder: "Your city", icon: "weekend" },
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const TRAVELLER_TYPES = ["Solo", "Couple", "Friends", "Family"];

export const TRIP_LENGTHS = [
  { id: "any", label: "All lengths", min: 0, max: Infinity },
  { id: "2-3", label: "Weekend (2–3 days)", min: 1, max: 3 },
  { id: "4-6", label: "4–6 days", min: 4, max: 6 },
  { id: "7+", label: "7+ days", min: 7, max: Infinity },
];

/** Destination mosaic: each place once (meeting: remove duplicate destinations). */
export const MOSAIC = ["ladakh", "goa", "kashmir", "munnar", "meghalaya"];

/** Adventure activities (launching soon). Seasons are the usual operating windows. */
export const ADVENTURES = [
  { id: "rafting", type: "Water", title: "White-water rafting", place: "Rishikesh, Uttarakhand", season: "Sep – Jun", level: "Beginner friendly", img: PHOTO.river },
  { id: "paragliding", type: "Air", title: "Paragliding", place: "Bir Billing, Himachal", season: "Oct – Nov, Mar – May", level: "Tandem, no experience", img: PHOTO.manali },
  { id: "scuba", type: "Water", title: "Scuba diving", place: "Havelock, Andaman", season: "Oct – May", level: "Try-dive to certified", img: PHOTO.beach },
  { id: "balloon", type: "Air", title: "Hot-air balloon", place: "Jaipur, Rajasthan", season: "Oct – Mar", level: "All ages", img: PHOTO.jaipur },
  { id: "snowtrek", type: "Snow", title: "Himalayan snow treks", place: "Himachal & Uttarakhand", season: "Dec – Apr", level: "Moderate", img: PHOTO.himalaya },
  { id: "camping", type: "Land", title: "Lakeside camping", place: "Mountain lakes across India", season: "Apr – Oct", level: "Easy", img: PHOTO.lake },
];

export const ADVENTURE_TYPES = ["All", "Water", "Air", "Land", "Snow"];

/** Words that mark a live trip as an adventure trip. */
export const ADVENTURE_KEYWORDS = ["adventure", "trek", "rafting", "paraglid", "scuba", "bungee", "camping", "expedition", "kayak", "climb", "ski", "safari", "bike"];

export const PARTNER_TYPES = [
  {
    id: "tour",
    title: "Tour Operators",
    short: "List packages & departures",
    desc: "List fixed departures and holiday packages. Get verified once and reach groups searching by destination and date.",
    cta: "List your packages",
    img: PHOTO.udaipur,
  },
  {
    id: "event",
    title: "Event Organisers",
    short: "Sell tickets for events",
    desc: "Publish festivals, concerts and meetups, sell tickets and manage check-ins from the same partner portal.",
    cta: "List an event",
    img: PHOTO.temple,
  },
  {
    id: "adventure",
    title: "Adventure Organisers",
    short: "Offer activities (coming soon)",
    desc: "Offer rafting, paragliding, treks and more. Register now and go live when adventure activities launch.",
    cta: "Register early",
    img: PHOTO.river,
  },
];

/** Cities offered in the manual location picker (with coordinates for nearby events). */
export const CITIES = [
  { city: "Bengaluru", state: "Karnataka", latitude: 12.9716, longitude: 77.5946 },
  { city: "Mumbai", state: "Maharashtra", latitude: 19.076, longitude: 72.8777 },
  { city: "Delhi", state: "Delhi", latitude: 28.6139, longitude: 77.209 },
  { city: "Hyderabad", state: "Telangana", latitude: 17.385, longitude: 78.4867 },
  { city: "Chennai", state: "Tamil Nadu", latitude: 13.0827, longitude: 80.2707 },
  { city: "Pune", state: "Maharashtra", latitude: 18.5204, longitude: 73.8567 },
  { city: "Kolkata", state: "West Bengal", latitude: 22.5726, longitude: 88.3639 },
  { city: "Ahmedabad", state: "Gujarat", latitude: 23.0225, longitude: 72.5714 },
  { city: "Jaipur", state: "Rajasthan", latitude: 26.9124, longitude: 75.7873 },
  { city: "Kochi", state: "Kerala", latitude: 9.9312, longitude: 76.2673 },
  { city: "Chandigarh", state: "Chandigarh", latitude: 30.7333, longitude: 76.7794 },
  { city: "Hubballi", state: "Karnataka", latitude: 15.3647, longitude: 75.124 },
];

/** Currency / country selector (change document, item 12). India is live; others come later. */
export const COUNTRIES = [
  { code: "IN", name: "India", currency: "INR", symbol: "₹", live: true },
  { code: "AE", name: "UAE", currency: "AED", symbol: "AED", live: false },
  { code: "SG", name: "Singapore", currency: "SGD", symbol: "S$", live: false },
  { code: "US", name: "United States", currency: "USD", symbol: "$", live: false },
];

/** Official accounts, as listed in the site's SEO config. */
export const SOCIAL_LINKS = [
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/mygrouptrip" },
  { id: "facebook", label: "Facebook", href: "https://www.facebook.com/MyGroupTripOfficial/" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/mygrouptrip" },
  { id: "x", label: "X (Twitter)", href: "https://twitter.com/mygrouptrip" },
];

/*
 * Shown only when the live API has no open community trips: trip ideas a
 * traveller can start hosting. Not listings: no host, dates, seats or price.
 */
export const COMMUNITY_IDEAS = [
  { id: "rafting", title: "Riverside camping & rafting weekend", place: "Rishikesh", length: "2–3 days", img: PHOTO.river },
  { id: "backwaters", title: "Slow week in the Kerala backwaters", place: "Alleppey & Munnar", length: "5–6 days", img: PHOTO.munnar },
  { id: "snow", title: "New Year in the snow", place: "Manali", length: "4–5 days", img: PHOTO.manali },
];

/* Shown only when the live API has no upcoming events: kinds of events people host. */
export const EVENT_KINDS = [
  { id: "music", title: "Music festivals", note: "Beach and hill-town gigs", img: PHOTO.beach },
  { id: "culture", title: "Cultural festivals", note: "Kite, harvest and temple fests", img: PHOTO.jaipur },
  { id: "nights", title: "Music & food nights", note: "Small-venue evenings", img: PHOTO.temple },
  { id: "walks", title: "Photo walks & meetups", note: "Ghats, forts and old cities", img: PHOTO.varanasi },
];
