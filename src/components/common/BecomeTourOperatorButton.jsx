import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Building2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { PARTNER_BASE_URL } from "@/constants";

export function partnerHomeUrl() {
  const partnerUrl = (PARTNER_BASE_URL || "").replace(/\/+$/, "");
  return partnerUrl ? `${partnerUrl}/` : "/";
}

/**
 * Reusable "Become a Tour Operator" action button.
 * Intelligently transforms into "Operator Dashboard" if the user is already an approved operator,
 * or "Continue Setup" if in onboarding, matching industry-leading patterns (e.g. Airbnb host toggle).
 */
export default function BecomeTourOperatorButton({
  className = "",
  onClick,
  size = "sm",
  fullWidth = false,
  variant = "subtle",
  children,
  ...props
}) {
  const { user } = useAuth();
  const workspace = useWorkspace();
  const isApprovedAgency = workspace?.isApprovedAgency || false;
  const agencyProfile = workspace?.agencyProfile || null;

  const isOperator = Boolean(isApprovedAgency || user?.account_type === "TOUR_OPERATOR" || user?.host_type === "business");
  const isIncomplete = !isApprovedAgency && Boolean(
    agencyProfile?.status === "DRAFT" ||
    agencyProfile?.status === "SUBMITTED" ||
    user?.host_profile?.status === "draft"
  );

  const destination = partnerHomeUrl();

  const defaultLabel = isApprovedAgency
    ? "Partner Dashboard"
    : isIncomplete
      ? "Continue Operator Setup"
      : "Become a Partner";

  const Icon = isApprovedAgency ? Building2 : ShieldCheck;

  const baseVariant =
    variant === "solid"
      ? "btn-tour-operator"
      : variant === "partner"
        ? "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
        : "btn-tour-operator-subtle";
  const sizeClass = size === "md" ? "btn-md" : size === "lg" ? "btn-lg" : "btn-sm";
  const widthClass = fullWidth ? "w-full justify-center" : "";

  return (
    <a
      href={destination}
      onClick={onClick}
      className={`btn ${baseVariant} ${sizeClass} ${widthClass} inline-flex items-center gap-2 font-semibold transition-all ${className}`.trim()}
      {...props}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{children || defaultLabel}</span>
    </a>
  );
}
