import React, { useState } from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { CheckCircle2, Building2 } from "lucide-react";
import { getOperatorPublicSlug } from "@/lib/utils";

/**
 * Common Agency / Tour Operator Brand Badge
 * Displays Operator Logo + Bold Name + Verified Icon
 * Clicking opens the public Operator Store (/tour-operators/:slug).
 */
export default function AgencyBadge({
  name = "",
  logo = "",
  isVerified = true,
  slug = "",
  agencyId = "",
  size = "md", // "sm" | "md" | "lg"
  onClick = null,
  showLink = true,
  className = "",
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const operatorSlug =
    slug ||
    getOperatorPublicSlug({
      display_name: name,
      agency_name: name,
      name,
      id: agencyId,
    });

  const targetLink = `/tour-operators/${operatorSlug}`;

  const sizeClasses = {
    sm: {
      avatar: "w-5 h-5",
      text: "text-xs font-bold",
      icon: "w-3.5 h-3.5",
      gap: "gap-1.5",
    },
    md: {
      avatar: "w-6 h-6",
      text: "text-xs sm:text-sm font-bold",
      icon: "w-4 h-4",
      gap: "gap-2",
    },
    lg: {
      avatar: "w-8 h-8",
      text: "text-sm sm:text-base font-bold",
      icon: "w-4.5 h-4.5",
      gap: "gap-2.5",
    },
  }[size] || {
    avatar: "w-6 h-6",
    text: "text-xs sm:text-sm font-bold",
    icon: "w-4 h-4",
    gap: "gap-2",
  };

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
    }
  };

  const content = (
    <div className={`inline-flex items-center ${sizeClasses.gap} max-w-full group/agency ${className}`}>
      {/* Circular Operator Logo */}
      <div
        className={`${sizeClasses.avatar} rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-border flex items-center justify-center shrink-0 shadow-2xs`}
      >
        {logo && !imgFailed ? (
          <img
            src={logo}
            alt={name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover rounded-full"
          />
        ) : (
          <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
        )}
      </div>

      {/* Operator Name */}
      <span className={`${sizeClasses.text} text-foreground group-hover/agency:underline truncate`}>
        {name}
      </span>

      {/* Verified Badge Icon (Blue Circle Check) */}
      {isVerified && (
        <span className="shrink-0 text-primary flex items-center">
          <CheckCircle2 className={`${sizeClasses.icon} text-primary fill-primary/10 stroke-[2.2]`} />
        </span>
      )}
    </div>
  );

  if (showLink) {
    return (
      <Link
        to={targetLink}
        onClick={handleClick}
        className="focus:outline-none inline-block max-w-full cursor-pointer"
        title={`Visit ${name} Store`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="focus:outline-none inline-block max-w-full cursor-pointer text-left"
    >
      {content}
    </button>
  );
}
