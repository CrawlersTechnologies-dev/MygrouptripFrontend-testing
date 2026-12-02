import React from "react";
import { Loader2 } from "lucide-react";

/**
 * InitialPageLoader - Smooth, branded loading fallback UI for React Suspense & route transitions.
 */
export default function InitialPageLoader({ message = "Loading MyGroupTrip..." }) {
  return (
    <div
      className="min-h-screen min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground transition-colors duration-200 p-4"
      role="status"
      aria-label={message}
    >
      <div className="relative flex items-center justify-center mb-5">
        <img
          src="/brand/logo-mark.png"
          alt="MyGroupTrip Logo"
          className="w-12 h-12 object-contain animate-pulse"
          width="48"
          height="48"
        />
        <div className="absolute -inset-2.5 rounded-full border-[3px] border-[#FF613A]/20 border-t-[#FF613A] animate-spin shadow-sm" />
      </div>

      <div className="text-sm font-bold tracking-tight text-foreground">
        MyGroupTrip
      </div>
      <div className="text-xs text-muted-foreground mt-1 font-medium">
        {message}
      </div>
    </div>
  );
}
