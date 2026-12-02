import React from "react";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Building2 } from "lucide-react";

/**
 * Reusable Official Agency Verification Badge
 */
export function AgencyBadge({
  label = "",
  size = "md",
  onClick = null,
  className = "",
  showIcon = true,
}) {
  const sizeStyles = {
    sm: "p-0.5",
    md: "p-1",
    lg: "p-1.5",
  };

  const iconSizes = {
    sm: "w-3.5 h-3.5",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  return (
    <span
      onClick={onClick}
      title="Verified Operator"
      className={`bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full shadow-2xs inline-flex items-center justify-center shrink-0 ${sizeStyles[size] || sizeStyles.md} ${label ? "px-2 py-0.5 gap-1 text-[11px] font-bold" : ""} ${onClick ? "cursor-pointer transition-transform hover:scale-105" : ""} ${className}`}
      data-testid="verified-agency-badge"
    >
      {showIcon && <ShieldCheck className={`${iconSizes[size] || iconSizes.md} shrink-0`} />}
      {label ? <span>{label}</span> : null}
    </span>
  );
}

/**
 * Reusable Agency Logo & Photo Avatar
 */
export function AgencyAvatar({
  name = "Tour Operator",
  logo = null,
  size = "md",
  showVerifiedRing = true,
  showVerifiedIcon = false,
  onClick = null,
  className = "",
}) {
  const sizeStyles = {
    xs: "w-6 h-6 rounded-full text-xs",
    sm: "w-8 h-8 rounded-xl text-xs",
    md: "w-12 h-12 sm:w-14 sm:h-14 rounded-2xl text-sm",
    lg: "w-16 h-16 sm:w-20 sm:h-20 rounded-2xl text-base",
    xl: "w-20 h-20 sm:w-24 sm:h-24 rounded-3xl text-lg",
  };

  const ringStyles = showVerifiedRing
    ? "ring-1 ring-emerald-500/40 border border-emerald-500/30"
    : "border border-border/80";

  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || "Agency"
  )}&background=059669&color=ffffff&bold=true`;

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-center justify-center bg-card shrink-0 overflow-hidden shadow-2xs select-none ${sizeStyles[size] || sizeStyles.md} ${ringStyles} ${onClick ? "cursor-pointer hover:scale-105 transition-transform" : ""} ${className}`}
      title={name}
      data-testid="agency-avatar"
    >
      {logo ? (
        <img
          src={logo}
          alt={name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = fallbackUrl;
          }}
        />
      ) : (
        <div className="w-full h-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
          <Building2 className="w-1/2 h-1/2" />
        </div>
      )}

      {showVerifiedIcon && (
        <div className="absolute bottom-0 right-0 bg-emerald-600 text-white rounded-full p-0.5 shadow-xs border border-white">
          <ShieldCheck className="w-2.5 h-2.5" />
        </div>
      )}
    </div>
  );
}

export default AgencyBadge;
