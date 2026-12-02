# MYGROUPTRIP CANONICAL DATA MODEL (Prisma Schema v1.0)

```prisma
// =============================================================================
// ENUMS
// =============================================================================

enum PlatformRole {
  USER
  ADMIN
}

enum CommunityTripVisibility {
  PRIVATE
  PUBLIC
}

enum CommunityTripStatus {
  PLANNING
  ACTIVE
  COMPLETED
  CANCELLED
}

enum BusinessCategory {
  TOUR_OPERATOR
  EVENT_ORGANIZER
}

enum LegalStructure {
  PROPRIETORSHIP
  PARTNERSHIP
  LLP
  PVT_LTD
  OTHER
}

enum BusinessStatus {
  DRAFT
  SUBMITTED
  UNDER_REVIEW
  NEEDS_CHANGES
  APPROVED
  SUSPENDED
  BLOCKED
  REJECTED
}

enum BusinessMemberRole {
  OWNER
  ADMIN
  MANAGER
  STAFF
  FINANCE
}

enum BusinessMemberStatus {
  ACTIVE
  INVITED
  SUSPENDED
}

enum TourStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum DepartureStatus {
  OPEN
  SOLD_OUT
  COMPLETED
  CANCELLED
}

enum BookingStatus {
  PENDING_PAYMENT
  CONFIRMED
  CANCELLED
  REFUNDED
}

enum PaymentStatus {
  CREATED
  PAID
  FAILED
  REFUNDED
}

enum PayoutStatus {
  PENDING
  ON_HOLD
  ELIGIBLE
  PROCESSING
  COMPLETED
  FAILED
}

// =============================================================================
// 1. CORE IDENTITY
// =============================================================================

model User {
  user_id               String          @id @default(uuid())
  phone                 String?
  email                 String          @unique
  name                  String
  picture               String          @default("")
  role                  PlatformRole    @default(USER)
  created_at            DateTime        @default(now())
  updated_at            DateTime        @updatedAt

  // Relationships
  business_memberships  BusinessMember[]
  led_trips             Trip[]          @relation("TripLeader")
  trip_memberships      TripMember[]
  bookings              Booking[]
  seat_holds            SeatHold[]
  guide_profile         GuideProfile?
  sent_conversations    AgencyConversationMessage[]
}

// =============================================================================
// 2. COMMUNITY GROUP TRIPS
// =============================================================================

model Trip {
  trip_id               String                  @id @default(uuid())
  leader_id             String
  name                  String
  description           String                  @default("")
  visibility            CommunityTripVisibility @default(PRIVATE)
  status                CommunityTripStatus     @default(PLANNING)
  start_location        String
  start_lat             Float
  start_lng             Float
  destination           String
  dest_lat              Float
  dest_lng              Float
  travel_date           String
  travel_time           String
  vehicle_type          String                  @default("Car")
  cover_url             String?
  is_featured           Boolean                 @default(false)
  created_at            DateTime                @default(now())
  updated_at            DateTime                @updatedAt

  leader                User                    @relation("TripLeader", fields: [leader_id], references: [user_id], onDelete: Cascade)
  members               TripMember[]

  @@index([leader_id])
  @@index([visibility, status])
  @@map("trips")
}

model TripMember {
  trip_id               String
  user_id               String
  role                  String                  @default("MEMBER") // LEADER | MEMBER
  status                String                  @default("ACTIVE")
  joined_at             DateTime                @default(now())

  trip                  Trip                    @relation(fields: [trip_id], references: [trip_id], onDelete: Cascade)
  user                  User                    @relation(fields: [user_id], references: [user_id], onDelete: Cascade)

  @@id([trip_id, user_id])
  @@map("trip_members")
}

// =============================================================================
// 3. COMMERCIAL BUSINESS & TEAM
// =============================================================================

model Business {
  business_id           String                  @id @default(uuid())
  business_category     BusinessCategory        @default(TOUR_OPERATOR)
  legal_structure       LegalStructure          @default(PROPRIETORSHIP)
  legal_name            String
  brand_name            String
  registration_number   String?
  status                BusinessStatus          @default(DRAFT)
  logo_url              String?
  city                  String?
  state                 String?
  country               String                  @default("India")
  contact_email         String
  contact_phone         String
  website               String?
  step_completed        Int                     @default(1)
  rejection_reason      String?
  review_notes          String?
  submitted_at          DateTime?
  approved_at           DateTime?
  is_featured           Boolean                 @default(false)
  created_at            DateTime                @default(now())
  updated_at            DateTime                @updatedAt

  members               BusinessMember[]
  kyc                   BusinessKyc?
  bank_accounts         BusinessBankAccount[]
  tours                 Tour[]
  events                Event[]
  payouts               Payout[]
  review_history        BusinessReviewHistory[]
  conversations         AgencyConversation[]

  @@index([status])
  @@index([business_category])
  @@map("businesses")
}

model BusinessMember {
  id                    String                  @id @default(uuid())
  business_id           String
  user_id               String
  role                  BusinessMemberRole      @default(OWNER)
  status                BusinessMemberStatus    @default(ACTIVE)
  created_at            DateTime                @default(now())
  updated_at            DateTime                @updatedAt

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  user                  User                    @relation(fields: [user_id], references: [user_id], onDelete: Cascade)

  @@unique([business_id, user_id])
  @@index([user_id])
  @@index([business_id])
  @@map("business_members")
}

model BusinessKyc {
  kyc_id                String                  @id @default(uuid())
  business_id           String                  @unique
  pan_number            String?
  pan_card_url          String?
  pan_status            String                  @default("pending") // pending | verified | failed
  has_gstin             Boolean                 @default(false)
  gst_number            String?
  gst_doc_url           String?
  verification_photos   String[]                @default([])
  verified_at           DateTime?

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)

  @@map("business_kyc")
}

model BusinessBankAccount {
  account_id           String                  @id @default(uuid())
  business_id          String
  bank_name            String
  bank_account_number  String
  ifsc_code            String
  account_holder_name  String
  upi_id               String?
  is_primary           Boolean                 @default(false)
  verification_status  String                  @default("pending")
  created_at           DateTime                @default(now())

  business             Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  payouts              Payout[]

  @@map("business_bank_accounts")
}

model BusinessReviewHistory {
  history_id           String                  @id @default(uuid())
  business_id          String
  admin_id             String
  admin_name           String
  action               String                  // approve | reject | request_changes | suspend
  notes                String?                 @default("")
  created_at           DateTime                @default(now())

  business             Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)

  @@map("business_review_history")
}

// =============================================================================
// 4. TOUR MARKETPLACE & DEPARTURES
// =============================================================================

model Tour {
  tour_id               String                  @id @default(uuid())
  business_id           String
  title                 String
  slug                  String                  @unique
  summary               String
  description           String
  duration_days         Int                     @default(1)
  duration_nights       Int                     @default(0)
  start_city            String
  destination_city      String
  cover_image_url       String
  gallery_images        String[]                @default([])
  itinerary             Json
  inclusions            String[]                @default([])
  exclusions            String[]                @default([])
  cancellation_policy   String
  is_featured           Boolean                 @default(false)
  status                TourStatus              @default(PUBLISHED)
  created_at            DateTime                @default(now())
  updated_at            DateTime                @updatedAt

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  departures            Departure[]

  @@index([business_id])
  @@map("tours")
}

model Departure {
  departure_id          String                  @id @default(uuid())
  tour_id               String
  start_date            DateTime
  end_date              DateTime
  price_paise           BigInt                  // E.g. ₹14,999 = 1499900 paise
  total_seats           Int
  booked_seats          Int                     @default(0)
  status                DepartureStatus         @default(OPEN)
  created_at            DateTime                @default(now())

  tour                  Tour                    @relation(fields: [tour_id], references: [tour_id], onDelete: Cascade)
  seat_holds            SeatHold[]
  booking_items         BookingItem[]
  guide_assignments     GuideAssignment[]

  @@index([tour_id, start_date])
  @@map("departures")
}

model SeatHold {
  hold_id               String                  @id @default(uuid())
  departure_id          String
  user_id               String
  seats_count           Int                     @default(1)
  expires_at            DateTime                // 10-Minute Lock TTL
  created_at            DateTime                @default(now())

  departure             Departure               @relation(fields: [departure_id], references: [departure_id], onDelete: Cascade)
  user                  User                    @relation(fields: [user_id], references: [user_id], onDelete: Cascade)

  @@index([departure_id, expires_at])
  @@map("seat_holds")
}

// =============================================================================
// 5. EVENT MARKETPLACE & TICKETING
// =============================================================================

model Event {
  event_id              String                  @id @default(uuid())
  business_id           String
  title                 String
  slug                  String                  @unique
  description           String
  cover_image_url       String
  location_name         String
  city                  String
  start_time            DateTime
  end_time              DateTime
  is_featured           Boolean                 @default(false)
  created_at            DateTime                @default(now())

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  ticket_types          EventTicketType[]

  @@index([business_id])
  @@map("events")
}

model EventTicketType {
  ticket_type_id        String                  @id @default(uuid())
  event_id              String
  name                  String                  // "Early Bird", "General Access", "VIP"
  price_paise           BigInt
  capacity              Int
  sold_count            Int                     @default(0)
  created_at            DateTime                @default(now())

  event                 Event                   @relation(fields: [event_id], references: [event_id], onDelete: Cascade)
  booking_items         BookingItem[]

  @@map("event_ticket_types")
}

// =============================================================================
// 6. UNIFIED BOOKINGS, PAYMENTS & SETTLEMENTS
// =============================================================================

model Booking {
  booking_id            String                  @id @default(uuid())
  user_id               String
  booking_reference     String                  @unique
  status                BookingStatus           @default(PENDING_PAYMENT)
  total_price_paise     BigInt
  created_at            DateTime                @default(now())

  user                  User                    @relation(fields: [user_id], references: [user_id], onDelete: Cascade)
  items                 BookingItem[]
  payment               PaymentTransaction?
  tickets               AttendeeTicket[]

  @@index([user_id])
  @@map("bookings")
}

model BookingItem {
  booking_item_id       String                  @id @default(uuid())
  booking_id            String
  departure_id          String?
  event_ticket_type_id  String?
  quantity              Int                     @default(1)
  unit_price_paise      BigInt
  total_price_paise     BigInt

  booking               Booking                 @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)
  departure             Departure?              @relation(fields: [departure_id], references: [departure_id], onDelete: SetNull)
  ticket_type           EventTicketType?        @relation(fields: [event_ticket_type_id], references: [ticket_type_id], onDelete: SetNull)

  @@index([booking_id])
  @@map("booking_items")
}

model AttendeeTicket {
  ticket_id             String                  @id @default(cuid())
  booking_id            String
  qr_code_hash          String                  @unique
  attendee_name         String
  attendee_email        String?
  checked_in            Boolean                 @default(false)
  checked_in_at         DateTime?
  created_at            DateTime                @default(now())

  booking               Booking                 @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)

  @@map("attendee_tickets")
}

model PaymentTransaction {
  transaction_id        String                  @id @default(cuid())
  booking_id            String                  @unique
  razorpay_order_id     String                  @unique
  razorpay_payment_id   String?                 @unique
  razorpay_signature    String?
  amount_paise          BigInt
  status                PaymentStatus           @default(CREATED)
  created_at            DateTime                @default(now())

  booking               Booking                 @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)

  @@map("payment_transactions")
}

model Payout {
  payout_id             String                  @id @default(cuid())
  business_id           String
  bank_account_id       String?
  source_type           String                  // "TOUR_DEPARTURE" | "EVENT"
  source_id             String                  // departure_id or event_id
  gross_amount_paise    BigInt
  commission_paise      BigInt
  net_payout_paise      BigInt
  status                PayoutStatus            @default(PENDING)
  utr                   String?
  processed_at          DateTime?
  created_at            DateTime                @default(now())

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  bank_account          BusinessBankAccount?    @relation(fields: [bank_account_id], references: [account_id], onDelete: SetNull)

  @@unique([source_type, source_id])
  @@map("payouts")
}

// =============================================================================
// 7. TOUR GUIDE DOMAIN (Scalable Extension)
// =============================================================================

model GuideProfile {
  guide_id              String                  @id @default(cuid())
  user_id               String                  @unique
  bio                   String
  languages             String[]                @default([])
  certifications        String[]                @default([])
  experience_years      Int                     @default(0)
  is_verified           Boolean                 @default(false)
  created_at            DateTime                @default(now())

  user                  User                    @relation(fields: [user_id], references: [user_id], onDelete: Cascade)
  availabilities        GuideAvailability[]
  assignments           GuideAssignment[]

  @@map("guide_profiles")
}

model GuideAvailability {
  availability_id       String                  @id @default(cuid())
  guide_id              String
  date                  DateTime
  is_available          Boolean                 @default(true)

  guide                 GuideProfile            @relation(fields: [guide_id], references: [guide_id], onDelete: Cascade)

  @@unique([guide_id, date])
  @@map("guide_availabilities")
}

model GuideAssignment {
  assignment_id         String                  @id @default(cuid())
  guide_id              String
  departure_id          String
  assigned_by           String
  role_note             String?
  created_at            DateTime                @default(now())

  guide                 GuideProfile            @relation(fields: [guide_id], references: [guide_id], onDelete: Cascade)
  departure             Departure               @relation(fields: [departure_id], references: [departure_id], onDelete: Cascade)

  @@unique([guide_id, departure_id])
  @@map("guide_assignments")
}

// =============================================================================
// 8. CUSTOMER INQUIRIES & CHATS
// =============================================================================

model AgencyConversation {
  conversation_id       String                  @id @default(cuid())
  customer_id           String
  business_id           String
  status                String                  @default("active")
  last_message_text     String?                 @default("")
  last_message_at       DateTime                @default(now())
  created_at            DateTime                @default(now())

  business              Business                @relation(fields: [business_id], references: [business_id], onDelete: Cascade)
  messages              AgencyConversationMessage[]

  @@unique([customer_id, business_id])
  @@map("agency_conversations")
}

model AgencyConversationMessage {
  message_id            String                  @id @default(cuid())
  conversation_id       String
  sender_id             String
  sender_role           String                  // "CUSTOMER" | "OPERATOR"
  message               String
  created_at            DateTime                @default(now())

  conversation          AgencyConversation      @relation(fields: [conversation_id], references: [conversation_id], onDelete: Cascade)
  sender                User                    @relation(fields: [sender_id], references: [user_id], onDelete: Cascade)

  @@map("agency_conversation_messages")
}
```
