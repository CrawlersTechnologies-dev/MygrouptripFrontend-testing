import React from "react";
import { getCategoryConfig } from "@/constants/eventCategories";
import { Badge } from "@/components/ui/badge";

export function CategoryBadge({ category, className = "", size = "md" }) {
  const config = getCategoryConfig(category);
  const Icon = config.icon;

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-3.5 h-3.5",
    lg: "w-4 h-4",
  };

  return (
    <Badge
      variant="outline"
      className={`font-semibold border flex items-center gap-1.5 ${config.color} ${className}`}
    >
      <Icon className={iconSizes[size] || iconSizes.md} />
      <span>{config.label}</span>
    </Badge>
  );
}
