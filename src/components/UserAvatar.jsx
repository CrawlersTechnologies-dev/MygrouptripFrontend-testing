import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-lg",
  "2xl": "w-28 h-28 sm:w-36 sm:h-36 text-2xl sm:text-3xl",
};

/**
 * Standardized UserAvatar component.
 * - Defaults to authenticated Redux user if no user or src prop is passed.
 * - If an explicit user/participant object or src is passed, resolves that user's picture/initials.
 * - Always keeps current user's profile avatar separate from other chat/trip participants.
 */
export default function UserAvatar({
  user: explicitUser,
  src: explicitSrc,
  name: explicitName,
  size = "md",
  className = "",
  fallbackClassName = "",
  onClick,
  alt,
  ...props
}) {
  const authUser = useSelector((state) => state.auth?.user);
  const targetUser = explicitUser !== undefined ? explicitUser : authUser;

  const imgSrc =
    explicitSrc ||
    targetUser?.picture ||
    targetUser?.avatar ||
    targetUser?.avatar_url ||
    targetUser?.photo_url ||
    "";

  const rawName =
    explicitName ||
    targetUser?.name ||
    targetUser?.display_name ||
    targetUser?.full_name ||
    targetUser?.username ||
    "";

  const initials = (rawName || "U")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <Avatar
      className={`shrink-0 overflow-hidden border border-border/80 bg-muted select-none ${sizeClass} ${className}`}
      onClick={onClick}
      {...props}
    >
      {imgSrc ? (
        <AvatarImage
          src={imgSrc}
          alt={alt || rawName || "Avatar"}
          className="w-full h-full object-cover"
        />
      ) : null}
      <AvatarFallback
        className={`bg-primary text-primary-foreground font-bold flex items-center justify-center ${fallbackClassName}`}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
