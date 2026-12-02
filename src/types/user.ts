export type PlatformRole = "USER" | "HOST" | "ADMIN" | "user" | "host" | "admin";

export type HostProfessionalType = "TOUR_OPERATOR" | "EVENT_HOST" | string;

export type HostLifecycleStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_CHANGES"
  | "APPROVED"
  | "SUSPENDED"
  | "REJECTED"
  | "BLOCKED"
  | string;

export interface HostProfileSummary {
  host_id: string;
  display_name?: string | null;
  legal_business_name?: string | null;
  professional_type: HostProfessionalType;
  status: HostLifecycleStatus;
  logo_url?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  rejection_reason?: string | null;
}

export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  role: PlatformRole;
  phone?: string | null;
  bio?: string;
  location?: string;
  travel_style?: string[];
  is_verified?: boolean;
  host_profile?: HostProfileSummary | null;
  created_at: string;
  updated_at?: string;

  // Legacy fallback compatibility fields
  account_type?: string;
  is_approved_agency?: boolean;
  is_approved_event_host?: boolean;
  host_status?: string | null;
  host_id?: string | null;
  professional_type?: string | null;
}

export interface UserSession {
  user: User;
  token: string;
}

