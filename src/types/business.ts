import type { User } from "./user";

export type BusinessCategory = "TOUR_OPERATOR" | "EVENT_ORGANIZER";

export type LegalStructure =
  | "PROPRIETORSHIP"
  | "PARTNERSHIP"
  | "LLP"
  | "PVT_LTD"
  | "OTHER";

export type BusinessStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "NEEDS_CHANGES"
  | "APPROVED"
  | "SUSPENDED"
  | "BLOCKED"
  | "REJECTED";

export const AGENCY_STATUS = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  UNDER_REVIEW: "UNDER_REVIEW",
  NEEDS_CHANGES: "NEEDS_CHANGES",
  APPROVED: "APPROVED",
  SUSPENDED: "SUSPENDED",
  BLOCKED: "BLOCKED",
  REJECTED: "REJECTED",
  PENDING: "PENDING",
  NOT_APPLIED: "NOT_APPLIED",
} as const;

export const PERSISTED_AGENCY_STATUSES = [
  AGENCY_STATUS.APPROVED,
  AGENCY_STATUS.SUBMITTED,
  AGENCY_STATUS.UNDER_REVIEW,
  AGENCY_STATUS.NEEDS_CHANGES,
  AGENCY_STATUS.REJECTED,
  AGENCY_STATUS.PENDING,
  AGENCY_STATUS.BLOCKED,
  AGENCY_STATUS.SUSPENDED,
] as const;

export function isPersistedAgencyStatus(status?: string | null): boolean {
  if (!status) return false;
  const upper = status.toUpperCase();
  return (
    upper === AGENCY_STATUS.APPROVED ||
    upper === AGENCY_STATUS.SUBMITTED ||
    upper === AGENCY_STATUS.UNDER_REVIEW ||
    upper === AGENCY_STATUS.NEEDS_CHANGES ||
    upper === AGENCY_STATUS.REJECTED ||
    upper === AGENCY_STATUS.PENDING ||
    upper === AGENCY_STATUS.BLOCKED ||
    upper === AGENCY_STATUS.SUSPENDED
  );
}

export function isSubmittedOrApprovedStatus(status?: string | null): boolean {
  return isPersistedAgencyStatus(status);
}

export type BusinessMemberRole =
  | "OWNER"
  | "ADMIN"
  | "MANAGER"
  | "STAFF"
  | "FINANCE";

export type BusinessMemberStatus = "ACTIVE" | "INVITED" | "SUSPENDED";

export interface Business {
  business_id: string;
  business_category: BusinessCategory;
  legal_structure: LegalStructure;
  legal_name: string;
  brand_name: string;
  registration_number?: string | null;
  status: BusinessStatus;
  logo_url?: string | null;
  city?: string | null;
  state?: string | null;
  country: string;
  contact_email: string;
  contact_phone: string;
  website?: string | null;
  step_completed: number;
  rejection_reason?: string | null;
  review_notes?: string | null;
  submitted_at?: string | null;
  approved_at?: string | null;
  is_featured?: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessMember {
  id: string;
  business_id: string;
  user_id: string;
  role: BusinessMemberRole;
  status: BusinessMemberStatus;
  user?: User;
  business?: Business;
  created_at: string;
  updated_at?: string;
}

export interface BusinessKyc {
  kyc_id?: string;
  host_id?: string;
  business_id: string;
  legal_business_name?: string | null;
  pan_number?: string | null;
  pan_card_url?: string | null;
  pan_doc_url?: string | null;
  pan_status: "pending" | "verified" | "failed" | "not_submitted" | string;
  has_gstin?: boolean;
  gst_number?: string | null;
  gstin?: string | null;
  gst_doc_url?: string | null;
  gstin_doc_url?: string | null;
  gstin_status?: "pending" | "verified" | "failed" | "not_submitted" | string;
  verification_photos?: string[];
  verified_at?: string | null;
  status?: string;
}

export interface BusinessBankAccount {
  account_id: string;
  business_id: string;
  bank_name: string;
  bank_account_number: string;
  ifsc_code: string;
  account_holder_name: string;
  upi_id?: string | null;
  is_primary: boolean;
  verification_status: "pending" | "verified" | "failed";
  created_at: string;
}
