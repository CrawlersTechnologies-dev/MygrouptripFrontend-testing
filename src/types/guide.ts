import type { User } from "./user";
import type { Departure } from "./departure";

export interface GuideProfile {
  guide_id: string;
  user_id: string;
  bio: string;
  languages: string[];
  certifications: string[];
  experience_years: number;
  is_verified: boolean;
  user?: User;
  availabilities?: GuideAvailability[];
  assignments?: GuideAssignment[];
  created_at: string;
}

export interface GuideAvailability {
  availability_id: string;
  guide_id: string;
  date: string;
  is_available: boolean;
}

export interface GuideAssignment {
  assignment_id: string;
  guide_id: string;
  departure_id: string;
  assigned_by: string;
  role_note?: string | null;
  guide?: GuideProfile;
  departure?: Departure;
  created_at: string;
}
