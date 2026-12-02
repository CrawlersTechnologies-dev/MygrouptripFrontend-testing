# Route inventory — `mygrouptrip_web`

Pre-migration baseline generated from `src/App.jsx` on branch `feat/nextjs-migration`
(base: `feat/chat-time-formatting-and-trip-settings`).

**This file is the no-loss safety net.** After the Next.js migration every entry
below must still resolve.

Total `<Route>` elements: **111** — 109 with a `path`, 2 index routes.

## Route table

| # | Line | Path | Index | Component |
|---|---|---|---|---|
| 1 | 112 | `/` | — | PublicRoute |
| 2 | 114 | `/login` | — | PublicRoute |
| 3 | 115 | `/register` | — | PublicRoute |
| 4 | 116 | `/forgot-password` | — | PublicRoute |
| 5 | 117 | `/verify-otp` | — | PublicRoute |
| 6 | 118 | `/reset-password` | — | PublicRoute |
| 7 | 121 | `/agency-trips` | — | Navigate |
| 8 | 122 | `/trips` | — | PublicTripsExplore |
| 9 | 123 | `/destinations` | — | DestinationsDirectory |
| 10 | 124 | `/destinations/:destination` | — | DestinationGuide |
| 11 | 125 | `/tour-operators` | — | TourOperatorsDirectory |
| 12 | 126 | `/community-trips` | — | PublicCommunityTrips |
| 13 | 127 | `/community-trips/:slug` | — | TripOverview |
| 14 | 128 | `/community-trips/:slug/overview` | — | TripOverview |
| 15 | 129 | `/help` | — | HelpCenter |
| 16 | 130 | `/contact` | — | Navigate |
| 17 | 131 | `/faq` | — | Navigate |
| 18 | 132 | `/support` | — | Navigate |
| 19 | 133 | `/help-center` | — | Navigate |
| 20 | 134 | `/about` | — | Navigate |
| 21 | 135 | `/about-us` | — | About |
| 22 | 136 | `/terms` | — | Navigate |
| 23 | 137 | `/terms-and-conditions` | — | Termsandconditions |
| 24 | 138 | `/privacy` | — | Navigate |
| 25 | 139 | `/privacy-policy` | — | Privacypolicy |
| 26 | 140 | `/cancellation-and-refund-policy` | — | CancellationRefundPolicy |
| 27 | 141 | `/payment-and-booking-policy` | — | PaymentBookingPolicy |
| 28 | 142 | `/operator-terms` | — | OperatorTerms |
| 29 | 143 | `/community-guidelines` | — | CommunityGuidelines |
| 30 | 144 | `/events/my-tickets` | — | Navigate |
| 31 | 147 | `/join` | — | JoinTrip |
| 32 | 149 | `/travel-agencies` | — | TourOperatorsDirectory |
| 33 | 150 | `/travel-agencies/:slug` | — | PublicAgencyProfile |
| 34 | 153 | `/group-tours` | — | CategoryTripsLanding |
| 35 | 154 | `/weekend-trips` | — | CategoryTripsLanding |
| 36 | 155 | `/trekking-trips` | — | CategoryTripsLanding |
| 37 | 156 | `/adventure-trips` | — | CategoryTripsLanding |
| 38 | 157 | `/road-trips` | — | CategoryTripsLanding |
| 39 | 160 | `/tour-operator/login` | — | PartnerRedirect |
| 40 | 161 | `/tour-operator/register` | — | PartnerRedirect |
| 41 | 162 | `/tour-operator` | — | PartnerRedirect |
| 42 | 163 | `/operator/login` | — | PartnerRedirect |
| 43 | 164 | `/operator/register` | — | PartnerRedirect |
| 44 | 165 | `/operator/onboarding` | — | PartnerRedirect |
| 45 | 166 | `/operator/manage` | — | PartnerRedirect |
| 46 | 167 | `/operator` | — | PartnerRedirect |
| 47 | 171 | `/:operatorSlug/:tripSlug` | — | TripOverview |
| 48 | 172 | `/:operatorSlug/:tripSlug/overview` | — | TripOverview |
| 49 | 173 | `/tour-operators/:slug` | — | PublicAgencyProfile |
| 50 | 174 | `/agency/:slug` | — | PublicAgencyProfile |
| 51 | 175 | `/hosts/:agency_id` | — | PublicAgencyProfile |
| 52 | 176 | `/trips/:operatorSlug/:tripSlug` | — | TripOverview |
| 53 | 177 | `/trips/:operatorSlug/:tripSlug/overview` | — | TripOverview |
| 54 | 178 | `/trips/:tripId` | — | TripOverview |
| 55 | 179 | `/trips/:tripId/overview` | — | TripOverview |
| 56 | 182 | `/events` | — | EventsExplore |
| 57 | 183 | `/events/:event_id` | — | EventDetail |
| 58 | 186 | `/app` | — | ProtectedRoute |
| 59 | 194 | _(index)_ | yes | Navigate |
| 60 | 195 | `home` | — | Navigate |
| 61 | 196 | `trips` | — | Trips |
| 62 | 197 | `trips/new` | — | CreateTrip |
| 63 | 198 | `trips/edit/:trip_id` | — | CreateTrip |
| 64 | 199 | `trips/:tripId/overview` | — | TripOverview |
| 65 | 200 | `trips/:tripId` | — | TripDetail |
| 66 | 201 | `trips/:tripId/map` | — | TripMapFullscreen |
| 67 | 202 | `stories` | — | TripStories |
| 68 | 203 | `stories/new` | — | NewPost |
| 69 | 204 | `stories/edit/:postId` | — | NewPost |
| 70 | 205 | `stories/:postId` | — | PostDetail |
| 71 | 207 | `gallery` | — | Gallery |
| 72 | 208 | `gallery/:tripId` | — | TripGallery |
| 73 | 210 | `events` | — | EventsExplore |
| 74 | 211 | `events/my-tickets` | — | MyTickets |
| 75 | 212 | `events/:event_id` | — | EventDetail |
| 76 | 214 | `agency/:agency_id` | — | PublicAgencyProfile |
| 77 | 215 | `tour-operators` | — | TourOperatorsDirectory |
| 78 | 216 | `tour-operators/:agency_id` | — | PublicAgencyProfile |
| 79 | 217 | `hosts/:agency_id` | — | PublicAgencyProfile |
| 80 | 218 | `destinations` | — | DestinationsDirectory |
| 81 | 219 | `destinations/:destination` | — | DestinationGuide |
| 82 | 220 | `community-trips` | — | PublicCommunityTrips |
| 83 | 221 | `community-trips/:slug` | — | PublicCommunityTrips |
| 84 | 222 | `explore` | — | PublicTripsExplore |
| 85 | 223 | `my-bookings` | — | TravelerAgencyBookings |
| 86 | 224 | `my-agency-bookings` | — | Navigate |
| 87 | 225 | `payment-history` | — | Navigate |
| 88 | 226 | `payments` | — | Navigate |
| 89 | 227 | `profile` | — | Profile |
| 90 | 228 | `settings` | — | Settings |
| 91 | 229 | `settings/payment-history` | — | PaymentHistoryPage |
| 92 | 230 | `settings/payments` | — | Navigate |
| 93 | 234 | `/admin` | — | ProtectedRoute |
| 94 | 242 | _(index)_ | yes | Navigate |
| 95 | 243 | `dashboard` | — | AdminDashboard |
| 96 | 244 | `analytics` | — | AdminAnalytics |
| 97 | 245 | `users` | — | AdminUsers |
| 98 | 246 | `trips` | — | AdminTrips |
| 99 | 247 | `agencies` | — | AdminAgencies |
| 100 | 248 | `agency-kyc` | — | AdminAgencies |
| 101 | 249 | `hosts` | — | AdminHosts |
| 102 | 250 | `kyc` | — | AdminKyc |
| 103 | 251 | `events` | — | AdminEvents |
| 104 | 252 | `tickets` | — | AdminTickets |
| 105 | 253 | `payments` | — | AdminPayments |
| 106 | 254 | `payouts` | — | AdminPayments |
| 107 | 255 | `support` | — | AdminAuditLogs |
| 108 | 256 | `audit-logs` | — | AdminAuditLogs |
| 109 | 257 | `deletions` | — | AdminDeletions |
| 110 | 258 | `settings` | — | AdminSettings |
| 111 | 262 | `*` | — | NotFound |

## Layout routes (nested children)

- `/app` — layout wrapper; index redirects to `/user/trips`
- `/admin` — layout wrapper; index redirects to `/admin/dashboard`

## Routes by surface

**Public / SEO surface**

- `/`
- `/trips`
- `/destinations`
- `/destinations/:destination`
- `/community-trips`
- `/community-trips/:slug`
- `/community-trips/:slug/overview`
- `/tour-operators`
- `/help`
- `/:operatorSlug/:tripSlug`
- `/:operatorSlug/:tripSlug/overview`
- `/trips/:operatorSlug/:tripSlug`
- `/trips/:operatorSlug/:tripSlug/overview`
- `/trips/:tripId`
- `/trips/:tripId/overview`

**Authentication**

- `/login`
- `/register`
- `/forgot-password`
- `/verify-otp`
- `/reset-password`

**Redirects / aliases**

- `/agency-trips`
- `/contact`
- `/faq`
- `/support`
- `/help-center`

**Authenticated app (layout + children)**

- `/app`

**Admin (layout + children)**

- `/admin`

**Other dynamic / legacy**

- `/about`
- `/about-us`
- `/terms`
- `/terms-and-conditions`
- `/privacy`
- `/privacy-policy`
- `/cancellation-and-refund-policy`
- `/payment-and-booking-policy`
- `/operator-terms`
- `/community-guidelines`
- `/events/my-tickets`
- `/join`
- `/travel-agencies`
- `/travel-agencies/:slug`
- `/group-tours`
- `/weekend-trips`
- `/trekking-trips`
- `/adventure-trips`
- `/road-trips`
- `/tour-operator/login`
- `/tour-operator/register`
- `/tour-operator`
- `/operator/login`
- `/operator/register`
- `/operator/onboarding`
- `/operator/manage`
- `/operator`
- `/tour-operators/:slug`
- `/agency/:slug`
- `/hosts/:agency_id`
- `/events`
- `/events/:event_id`
- `home`
- `trips`
- `trips/new`
- `trips/edit/:trip_id`
- `trips/:tripId/overview`
- `trips/:tripId`
- `trips/:tripId/map`
- `stories`
- `stories/new`
- `stories/edit/:postId`
- `stories/:postId`
- `gallery`
- `gallery/:tripId`
- `events`
- `events/my-tickets`
- `events/:event_id`
- `agency/:agency_id`
- `tour-operators`
- `tour-operators/:agency_id`
- `hosts/:agency_id`
- `destinations`
- `destinations/:destination`
- `community-trips`
- `community-trips/:slug`
- `explore`
- `my-bookings`
- `my-agency-bookings`
- `payment-history`
- `payments`
- `profile`
- `settings`
- `settings/payment-history`
- `settings/payments`
- `dashboard`
- `analytics`
- `users`
- `trips`
- `agencies`
- `agency-kyc`
- `hosts`
- `kyc`
- `events`
- `tickets`
- `payments`
- `payouts`
- `support`
- `audit-logs`
- `deletions`
- `settings`
- `*`
