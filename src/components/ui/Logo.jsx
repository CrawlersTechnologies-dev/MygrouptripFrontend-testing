"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LOGO({
  className = "",
  iconSize = "h-[1.5rem] sm:h-10 md:h-[1.86rem] w-auto",
  textSize = "text-xl sm:text-2xl",
  showIcon = true,
  showText = true,
  showDot = false,
  variant = "full", // "full" | "mark" | "custom"
  theme = "auto",   // "auto" | "light" | "dark" | "03"
  to,
  href,
}) {
  const pathname = usePathname();
  const isInsideApp = Boolean(pathname?.startsWith("/app"));
  const defaultTarget = isInsideApp ? "/user/trips" : "/";
  const targetPath = href || to || defaultTarget;

  let content;

  if (variant === "mark" || (!showText && showIcon)) {
    content = (
      <img
        src="/brand/logo-mark.png"
        alt="MyGroupTrip"
        className={`${iconSize} object-contain shrink-0 transition-transform duration-200 hover:scale-105 pointer-events-none`}
        data-testid="brand-logo-mark"
      />
    );
  } else if (variant === "custom") {
    content = (
      <div className="flex items-center gap-2 pointer-events-none">
        {showIcon && (
          <img
            src="/logo_transparent.png"
            alt="MyGroupTrip"
            className={`${iconSize} object-contain shrink-0`}
          />
        )}
        {showText && (
          <span className="font-brand font-bold tracking-tight text-foreground flex items-center">
            MyGroupTrip
            {showDot && <span className="text-primary">.</span>}
          </span>
        )}
      </div>
    );
  } else if (theme === "03" || theme === "dark") {
    // Force user favorite Primary Logo 03 (Coral emblem + Cream text for dark surfaces)
    content = (
      <img
        src="/brand/primary-logo-03.png"
        alt="MyGroupTrip"
        className={`${iconSize} object-contain shrink-0 transition-opacity duration-200 hover:opacity-90 pointer-events-none`}
        data-testid="brand-logo-img"
      />
    );
  } else if (theme === "light") {
    // Force Primary Logo 01 (Coral emblem + Charcoal text for light surfaces)
    content = (
      <img
        src="/brand/primary-logo-01.png"
        alt="MyGroupTrip"
        className={`${iconSize} object-contain shrink-0 transition-opacity duration-200 hover:opacity-90 pointer-events-none`}
        data-testid="brand-logo-img"
      />
    );
  } else {
    // Airbnb-style auto responsive: Primary-01 on light canvas, Primary-03 on dark mode
    content = (
      <div className="flex items-center pointer-events-none">
        <img
          src="/brand/primary-logo-01.png"
          alt="MyGroupTrip"
          className={`dark:hidden ${iconSize} object-contain shrink-0 transition-opacity duration-200 hover:opacity-90`}
          data-testid="brand-logo-img"
        />
        <img
          src="/brand/primary-logo-03.png"
          alt="MyGroupTrip"
          className={`hidden dark:block ${iconSize} object-contain shrink-0 transition-opacity duration-200 hover:opacity-90`}
          data-testid="brand-logo-img-dark"
        />
      </div>
    );
  }

  if (!targetPath) {
    return (
      <div
        className={`inline-flex items-center ${className}`}
        data-testid="brand-link"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      href={targetPath}
      className={`inline-flex items-center cursor-pointer transition-opacity hover:opacity-90 ${className}`}
      data-testid="brand-link"
    >
      {content}
    </Link>
  );
}

