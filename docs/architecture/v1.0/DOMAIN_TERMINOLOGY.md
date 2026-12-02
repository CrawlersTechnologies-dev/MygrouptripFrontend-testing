# MYGROUPTRIP CANONICAL DOMAIN TERMINOLOGY (v1.0)

> [!IMPORTANT]
> ## MYGROUPTRIP CANONICAL DOMAIN RULE
> 
> **`User.role` represents ONLY global platform authority.**
> 
> **Allowed Global Roles:**
> - `USER`
> - `ADMIN`
> 
> **The word `HOST` MUST NOT be used as a platform role.**
> 
> - A person who creates a community trip is called: **`TRIP LEADER`**
> - A commercial organization is called: **`BUSINESS`**
> - A business selling tours is: **`TOUR_OPERATOR`**
> - A business organizing events is: **`EVENT_ORGANIZER`**
> - A person working for a business is: **`BUSINESS_MEMBER`**
> 
> **Business authorization is determined by:**
> $$\text{Business.status} + \text{BusinessMember.status} + \text{BusinessMember.role}$$
> 
> **Community trip authorization is determined by:**
> $$\text{Trip.leader_id} + \text{TripMember relationship}$$
> 
> - **Never derive business authorization from `User.role`.**
> - **Never derive trip leadership from `User.role`.**
> - **Never set or check `User.role = HOST`.**

---

## 1. Domain Concept Separation Table

| Concept Layer | Canonical Final Name | Deprecated Legacy Names (DO NOT USE) | Database Model / Field | Purpose & Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Global Identity** | **User** | `traveler`, `account` | `User.user_id` | Authenticated human person on MyGroupTrip. |
| **Platform Privilege** | **Platform Role** | `role: 'host'`, `UserRole` | `User.role` (`USER` \| `ADMIN`) | Global administrative authority only. |
| **Community Trip Creator** | **Trip Leader** | `host`, `INDIVIDUAL_HOST`, `trip host` | `Trip.leader_id` | Contextual leader of a non-commercial group trip. |
| **Community Trip Member** | **Trip Member** | `traveler`, `participant` | `TripMember.user_id` | Member of a private/public community group trip. |
| **Commercial Organization** | **Business** | `HostProfile`, `Agency`, `agency profile` | `Business.business_id` | Registered commercial legal entity. |
| **Business Category** | **Business Category** | `professional_type`, `type` | `Business.business_category` (`TOUR_OPERATOR` \| `EVENT_ORGANIZER`) | Commercial operating domain. |
| **Legal Entity Form** | **Legal Structure** | `business_type` | `Business.legal_structure` (`PROPRIETORSHIP` \| `PARTNERSHIP` \| `LLP` \| `PVT_LTD`) | Legal registration structure. |
| **Business Staff/Owner** | **Business Member** | `AgencyMember`, `staff` | `BusinessMember.role` (`OWNER` \| `ADMIN` \| `MANAGER` \| `STAFF` \| `FINANCE`) | Scoped role within a specific business team. |
| **Tour Catalog Item** | **Tour** | `Trip` (Commercial), `AgencyTrip` | `Tour.tour_id` | Product template (itinerary, inclusions, route). |
| **Scheduled Calendar Run** | **Departure** | `Trip` (Departure), `date` | `Departure.departure_id` | Specific calendar departure with seat inventory. |
| **Commercial Event** | **Event** | `CommunityEvent`, `event` | `Event.event_id` | Ticketed festival, meetup, or workshop. |
| **Ticket Tier** | **Ticket Type** | `EventTicketType`, `ticket` | `EventTicketType.ticket_type_id` | VIP, Early Bird, General Pass tier with capacity. |
| **Commercial Purchase** | **Booking** | `PaymentOrder`, `TripBooking` | `Booking.booking_id` | Unified customer commercial reservation. |
| **Line Item** | **Booking Item** | *None* | `BookingItem.item_id` | Line item referencing Departure or Ticket Type. |
| **Operator Settlement** | **Payout** | `Payout` (Host payout) | `Payout.payout_id` | Net funds transferred to business bank account in Paise. |
| **Commercial Guide** | **Guide Profile** | `GUIDE` (role) | `GuideProfile.guide_id` | Independent or operator-assigned expert profile. |

---

## 2. Forbidden Terminology Checklist

- ❌ **`user.role === 'host'`** $\rightarrow$ **FORBIDDEN**. Use `User.role === 'USER'` or `'ADMIN'`.
- ❌ **`isApprovedTravelAgency(user)`** $\rightarrow$ **FORBIDDEN**. Check `business.status === 'APPROVED'`.
- ❌ **`INDIVIDUAL_HOST`** $\rightarrow$ **FORBIDDEN**. Non-commercial trip creators are `Trip Leader`.
- ❌ **`TRAVEL_AGENCY`** $\rightarrow$ **FORBIDDEN**. Use `TOUR_OPERATOR`.
- ❌ **`HostProfile`** $\rightarrow$ **MIGRATE** to `Business`.
- ❌ **`HostKyc`** $\rightarrow$ **MIGRATE** to `BusinessKyc`.
- ❌ **`HostBankAccount`** $\rightarrow$ **MIGRATE** to `BusinessBankAccount`.
- ❌ **`host_id`** $\rightarrow$ **MIGRATE** to `business_id`.
