import { DestinationInfo } from "@/types/marketplace";

export const allIndiaDestinations: Record<string, DestinationInfo> = {
  goa: {
    slug: "goa",
    name: "Goa",
    region: "Coastal",
    state: "West Coast",
    cover: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
    tagline: "Tropical Beaches, Dudhsagar Waterfalls & Portuguese Villas",
    touristSpots: ["Baga & Calangute Beach", "Dudhsagar Waterfalls", "Fort Aguada & Chapora", "Fontainhas Latin Quarter", "Palolem & Agonda Beach", "Catamaran Cruise & Water Sports"],
    overview:
      "India's sun-kissed coastal paradise with pristine palm-fringed beaches, Portuguese heritage architecture in Fontainhas, water sports, beachside shacks, and vibrant group community nightlife.",
    bestSeason: "October to May (Peak vibe: Nov - Feb)",
    altitude: "Sea level",
    transport: "Flights to Dabolim / Mopa (GOX), Sleeper Bus from Mumbai / Bangalore",
    faqs: [
      {
        q: "Do Goa group trips cover North and South Goa?",
        a: "Departures clearly specify whether they focus on North Goa (Anjuna, Vagator beach parties & water sports) or South Goa (Palolem, Agonda peaceful beaches & heritage).",
      },
    ],
  },
  manali: {
    slug: "manali",
    name: "Manali",
    region: "Himalayas",
    state: "Himachal Pradesh",
    cover: "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=1200&q=80",
    tagline: "Rohtang Snow Pass, Solang Valley & Atal Tunnel",
    touristSpots: ["Solang Valley", "Rohtang Pass", "Atal Tunnel", "Old Manali", "Hadimba Temple", "Jogini Waterfalls"],
    overview:
      "India's premier mountain hub in the Beas River valley. Famous for Solang Valley adventure sports, high-altitude snow at Rohtang Pass & Atal Tunnel, riverside camps, and pine forest hiking trails.",
    bestSeason: "September to June (Snow: Dec - Feb, Greenery: Apr - Jun)",
    altitude: "2,050 meters (6,726 ft)",
    transport: "Overnight Volvo bus from Delhi / Chandigarh, AC Tempo Travellers",
    faqs: [
      {
        q: "What is the best way to reach Manali for group trips?",
        a: "Most group departures organize direct AC Volvo buses or Tempo Travellers starting from New Delhi / Chandigarh, taking approximately 12–14 hours overnight.",
      },
      {
        q: "Are Solang Valley permits and guide charges included in the trip price?",
        a: "Yes, verified tour operators explicitly list all entry permits, hotel stays, and group guide transfers in the trip inclusions before you book.",
      },
    ],
  },
  ladakh: {
    slug: "ladakh",
    name: "Ladakh",
    region: "Himalayas",
    state: "Union Territory",
    cover: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=80",
    tagline: "Pangong Tso, Khardung La Pass & Nubra Sand Dunes",
    touristSpots: ["Pangong Tso Lake", "Khardung La Pass (17,982 ft)", "Nubra Valley Hunder Dunes", "Magnetic Hill", "Thiksey Monastery", "Shanti Stupa"],
    overview:
      "The Land of High Passes featuring dramatic barren Himalayan mountains, turquoise alpine lakes like Pangong Tso, double-humped camel dunes in Nubra, and world-famous motorcycle expedition roads.",
    bestSeason: "May to September (Road passes open: Jun - Sep)",
    altitude: "3,500 – 5,300 meters",
    transport: "Flights to Leh (IXL) or 4x4 SUV / Bike convoy via Manali / Srinagar highway",
    faqs: [
      {
        q: "Is acclimatization required for Ladakh group tours?",
        a: "Yes. All verified operator itineraries include mandatory 24-48 hour acclimatization in Leh before traveling to Khardung La or Pangong Lake to prevent acute mountain sickness.",
      },
    ],
  },
  kashmir: {
    slug: "kashmir",
    name: "Kashmir",
    region: "Himalayas",
    state: "Jammu & Kashmir",
    cover: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=80",
    tagline: "Dal Lake Shikaras, Gulmarg Gondola & Betaab Valley",
    touristSpots: ["Dal Lake Houseboats", "Gulmarg Gondola Cable Car", "Betaab & Aru Valley", "Sonamarg Glacier", "Shalimar & Nishat Mughal Gardens", "Pahalgam Pine Meadows"],
    overview:
      "Paradise on Earth featuring serene Dal Lake houseboats, Asia's highest cable car at Gulmarg, snow-clad Pir Panjal ranges, Betaab Valley pine forests, and golden saffron fields.",
    bestSeason: "All year (Spring tulips: Apr - May, Summer: Jun - Aug, Snow skiing: Dec - Feb)",
    altitude: "1,585 – 3,950 meters",
    transport: "Flight to Srinagar (SXR), AC Tempo Traveller for valley circuits",
    faqs: [
      {
        q: "What does a typical Kashmir group tour cover?",
        a: "Departures typically cover Srinagar Dal Lake houseboat stay, Gulmarg Gondola phase 1 & 2, Pahalgam Aru & Betaab valley, and Sonamarg glacier drive.",
      },
    ],
  },
  rishikesh: {
    slug: "rishikesh",
    name: "Rishikesh",
    region: "Himalayas",
    state: "Uttarakhand",
    cover: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    tagline: "Ganges River Rafting, Cliff Camping & Ganga Aarti",
    touristSpots: ["Shivpuri River Rafting", "Laxman Jhula & Ram Jhula", "Triveni Ghat Aarti", "Beatles Ashram", "Neer Garh Waterfall", "Bungee Jump Zone"],
    overview:
      "The Yoga Capital of the World along the holy Ganges, Rishikesh is famed for thrilling white water river rafting, bungee jumping, riverside beach camping, and spiritual evening Ganga Aarti.",
    bestSeason: "September to May (Rafting peak: Oct - Nov & Mar - May)",
    altitude: "372 meters (1,220 ft)",
    transport: "Train / Flight to Dehradun (Jolly Grant), 5-hour drive from Delhi NCR",
    faqs: [
      {
        q: "Is white water rafting safe for beginners in group trips?",
        a: "Group rafting sessions are organized according to local river safety regulations and river grade guidelines.",
      },
    ],
  },
  jaipur: {
    slug: "jaipur",
    name: "Jaipur",
    region: "Deserts & Heritage",
    state: "Rajasthan",
    cover: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80",
    tagline: "Amer Fort, Hawa Mahal & Royal Rajput Palaces",
    touristSpots: ["Amer Fort", "Hawa Mahal", "Nahargarh Sunset Point", "City Palace", "Jal Mahal", "Panna Meena Stepwell"],
    overview:
      "The Pink City of Rajasthan renowned for majestic Amer Fort, Hawa Mahal, Nahargarh sunset viewpoints over the city, authentic Rajasthani thalis, and colorful bazaar handicraft markets.",
    bestSeason: "October to March",
    altitude: "431 meters (1,414 ft)",
    transport: "Direct flights, superfast trains from Delhi NCR (4-hour drive via expressway)",
    faqs: [
      {
        q: "What does a Jaipur group weekend trip cover?",
        a: "Typically covers Amer Fort guided tour, stepwell photoshoot at Panna Meena Ka Kund, Nahargarh sunset, and street food crawls.",
      },
    ],
  },
  udaipur: {
    slug: "udaipur",
    name: "Udaipur",
    region: "Deserts & Heritage",
    state: "Rajasthan",
    cover: "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=1200&q=80",
    tagline: "City of Lakes, Lake Pichola Sunset Cruises & City Palace",
    touristSpots: ["Lake Pichola Boat Cruise", "City Palace Udaipur", "Jag Mandir Island", "Sajjangarh Monsoon Palace", "Bagore Ki Haveli Dance", "Saheliyon Ki Bari"],
    overview:
      "The Venice of the East, famed for royal palaces flanking Lake Pichola, sunset boat rides past the floating Lake Palace, Bagore Ki Haveli folk dance shows, and rooftop dining overlooking the water.",
    bestSeason: "September to March",
    altitude: "598 meters (1,962 ft)",
    transport: "Flights to Maharana Pratap Airport (UDR), overnight train / Volvo bus from Mumbai, Delhi, Ahmedabad",
    faqs: [
      {
        q: "Are Lake Pichola sunset boat rides included in Udaipur group packages?",
        a: "Yes, verified tour operators include private or group boat cruises around Lake Pichola and Jag Mandir Island.",
      },
    ],
  },
  jaisalmer: {
    slug: "jaisalmer",
    name: "Jaisalmer",
    region: "Deserts & Heritage",
    state: "Rajasthan",
    cover: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80",
    tagline: "Golden Fort, Thar Desert Dune Camping & Camel Safaris",
    touristSpots: ["Sam Sand Dunes", "Golden Jaisalmer Fort", "Thar Desert Camp Bonfire", "Patwon Ki Haveli", "Gadisar Lake", "Kuldhara Ghost Village"],
    overview:
      "The Golden City crowned by the living Jaisalmer Fort, sweeping Sam Sand Dunes in the Thar Desert, traditional Kalbelia folk performances around luxury desert campsites, and camel / quad bike safaris.",
    bestSeason: "October to March (Desert Festival: Feb)",
    altitude: "225 meters (738 ft)",
    transport: "Direct train from Delhi/Jaipur, or 4-5 hour drive from Jodhpur Airport (JDH)",
    faqs: [
      {
        q: "What is included in Thar Desert group camping?",
        a: "Includes Swiss desert tent accommodation, camel sunset safari, dune bashing, evening bonfire with folk music, Rajasthani buffet dinner, and stargazing.",
      },
    ],
  },
  munnar: {
    slug: "munnar",
    name: "Munnar",
    region: "South India",
    state: "Kerala",
    cover: "https://images.unsplash.com/photo-1637066742971-726bee8d9f56?auto=format&fit=crop&w=1200&q=80",
    tagline: "Rolling Tea Plantations, Kolukkumalai Peak & Cloud Beds",
    touristSpots: ["Kolukkumalai Sunrise Safari", "Eravikulam National Park", "Mattupetty Dam", "Top Station Viewpoint", "Tea Gardens & Factory", "Attukal Waterfalls"],
    overview:
      "Kerala's emerald hill station surrounded by sprawling tea plantations, cascading waterfalls, misty mountain roads, and the world's highest organic tea garden at Kolukkumalai Peak.",
    bestSeason: "September to May (Post-monsoon freshness: Sep - Nov)",
    altitude: "1,600 meters (5,200 ft)",
    transport: "4-hour scenic drive from Kochi International Airport (COK)",
    faqs: [
      {
        q: "How does the Kolukkumalai 4x4 sunrise jeep safari work?",
        a: "Jeep departures start around 4:30 AM from Suryanelli, driving through rugged offroad terrain to reach Kolukkumalai peak before sunrise for stunning cloud-bed views.",
      },
    ],
  },
  ooty: {
    slug: "ooty",
    name: "Ooty & Nilgiris",
    region: "South India",
    state: "Tamil Nadu",
    cover: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80",
    tagline: "Nilgiri Mountain Toy Train, Pykara Lake & Tea Valleys",
    touristSpots: ["UNESCO Nilgiri Toy Train", "Doddabetta Peak", "Pykara Waterfalls & Lake", "Botanical & Rose Gardens", "Avalanche Lake", "Pine Forest Shooting Point"],
    overview:
      "The Queen of Hill Stations in the Blue Mountains, boasting UNESCO Nilgiri Mountain Toy Train rides, tea factory visits, Dodabetta peak vistas, and quiet pine forest walks in Pykara.",
    bestSeason: "October to June",
    altitude: "2,240 meters (7,350 ft)",
    transport: "3-hour drive from Coimbatore Airport (CJB), or overnight bus from Bangalore/Chennai",
    faqs: [
      {
        q: "Is Nilgiri toy train ticketing handled by the tour operator?",
        a: "Yes, group itineraries including the toy train ride between Ooty and Coonoor arrange tickets in advance as part of the tour package.",
      },
    ],
  },
  pondicherry: {
    slug: "pondicherry",
    name: "Pondicherry",
    region: "Coastal",
    state: "Tamil Nadu Coast",
    cover: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80",
    tagline: "French White Town, Promenade Beach & Auroville Matrimandir",
    touristSpots: ["French White Town Heritage Walk", "Promenade Beach Rock Walkway", "Auroville Matrimandir", "Paradise Beach Island Ferry", "Serenity Beach Surfing", "French Bakeries & Cafes"],
    overview:
      "India's French Riviera featuring pastel-colored colonial villas in White Town, scenic Promenade Beach walkways, experimental spiritual community at Auroville, and seaside surfing schools.",
    bestSeason: "October to March",
    altitude: "Sea level",
    transport: "3-hour drive from Chennai Airport (MAA) via East Coast Road (ECR)",
    faqs: [
      {
        q: "What makes Pondicherry ideal for group weekend trips?",
        a: "Pondicherry is very walkable, featuring easy bicycle and scooter rentals to explore French heritage streets, beachfront cafes, and boat trips to Paradise Beach.",
      },
    ],
  },
  hampi: {
    slug: "hampi",
    name: "Hampi",
    region: "Deserts & Heritage",
    state: "Karnataka",
    cover: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1200&q=80",
    tagline: "UNESCO Vijayanagara Ruins, Stone Chariot & Matanga Hill",
    touristSpots: ["Virupaksha Temple", "Vijaya Vittala Stone Chariot", "Matanga Hill Sunrise", "Coracle Boat Ride on Tungabhadra", "Lotus Mahal & Elephant Stables", "Sanapur Lake Bouldering"],
    overview:
      "A UNESCO World Heritage marvel of ancient Vijayanagara Empire ruins scattered across surreal giant boulder landscapes, sacred temples, and scenic Tungabhadra river sunsets.",
    bestSeason: "October to March",
    altitude: "467 meters (1,532 ft)",
    transport: "Overnight train / bus from Bangalore, Hyderabad, or Goa to Hospet",
    faqs: [
      {
        q: "How many days are needed to explore Hampi in a group?",
        a: "A 2 to 3 day itinerary is ideal to cover both the Sacred/Royal Temple Centre and the bohemian Hippie Island / Sanapur Lake side across the river.",
      },
    ],
  },
  meghalaya: {
    slug: "meghalaya",
    name: "Meghalaya (Shillong)",
    region: "North East",
    state: "Meghalaya",
    cover: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80",
    tagline: "Double Decker Root Bridges, Dawki Clear Waters & Waterfalls",
    touristSpots: ["Double Decker Living Root Bridge", "Dawki Umngot Crystal River", "Nohkalikai Falls (Tallest Plunge)", "Cherrapunji Monoliths", "Mawsmai Limestone Caves", "Mawlynnong Cleanest Village"],
    overview:
      "The Abode of Clouds featuring UNESCO double-decker living root bridges in Nongriat, transparent boat rides on the Umngot River in Dawki, Nohkalikai Falls, and limestone caves in Mawsmai.",
    bestSeason: "October to May",
    altitude: "1,496 meters (4,908 ft)",
    transport: "Drive from Guwahati Airport (GAU) to Shillong and Cherrapunji",
    faqs: [
      {
        q: "How many steps are there in the Double Decker Living Root Bridge trek?",
        a: "The hike from Tyrna village down to Nongriat involves approximately 3,500 stone steps each way. Group guides pace the trek with swimming breaks at Rainbow Falls.",
      },
    ],
  },
  varanasi: {
    slug: "varanasi",
    name: "Varanasi (Kashi)",
    region: "Spiritual & Cultural",
    state: "Uttar Pradesh",
    cover: "https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=1200&q=80",
    tagline: "Ancient Ganges Ghats, Evening Maha Aarti & Sarnath",
    touristSpots: ["Dashashwamedh Ghat Evening Aarti", "Kashi Vishwanath Temple", "Sunrise Boat Tour on Ganges", "Assi Ghat Morning Yoga", "Sarnath Buddhist Stupas", "Manikarnika Heritage Ghat"],
    overview:
      "One of the oldest continuously inhabited cities on earth. Witness the world-renowned evening Ganga Aarti at Dashashwamedh Ghat, sunrise rowing boat tours past historic riverfront palaces, and the spiritual lanes of Kashi.",
    bestSeason: "October to March (Dev Deepavali in Nov)",
    altitude: "80 meters (265 ft)",
    transport: "Flights to Lal Bahadur Shastri Airport (VNS), direct Vande Bharat train from Delhi",
    faqs: [
      {
        q: "What is the best time for boat rides in Varanasi?",
        a: "Early morning at sunrise (5:30 AM – 7:00 AM) starting from Assi Ghat to Manikarnika Ghat offers the most tranquil view of morning prayers and heritage architecture.",
      },
    ],
  },
};

export const getDestinationBySlug = (slug: string): DestinationInfo | null => {
  if (!slug) return null;
  return allIndiaDestinations[slug.toLowerCase()] || null;
};

export const getAllDestinationsList = (): DestinationInfo[] => {
  return Object.values(allIndiaDestinations);
};
