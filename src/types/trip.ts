import type { User } from "./user";

export type CommunityTripVisibility = "PRIVATE" | "PUBLIC";

export type CommunityTripStatus = "PLANNING" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export type TripMemberRole = "LEADER" | "MEMBER";

export interface Trip {
  trip_id: string;
  leader_id: string;
  name: string;
  description?: string;
  visibility: CommunityTripVisibility;
  status: CommunityTripStatus;
  start_location: string;
  start_lat: number;
  start_lng: number;
  destination: string;
  dest_lat: number;
  dest_lng: number;
  travel_date: string;
  travel_time: string;
  vehicle_type: string;
  cover_url?: string | null;
  is_featured?: boolean;
  leader?: User;
  members?: TripMember[];
  created_at: string;
  updated_at: string;
}

export interface TripMember {
  trip_id: string;
  user_id: string;
  role: TripMemberRole;
  status: "ACTIVE" | "DELAYED" | "ARRIVED" | "NOT_GOING";
  joined_at: string;
  user?: User;
}
