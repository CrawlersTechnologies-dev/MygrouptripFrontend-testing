import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Shown on signed-in-only pages when the session could not be checked because the
 * server was unreachable. The saved session is kept, so retrying needs no new login.
 */
export default function SessionUnavailable() {
  const { refresh } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      await refresh();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      className="min-h-screen min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-background text-foreground p-4 text-center"
      role="alert"
    >
      <img src="/brand/logo-mark.png" alt="MyGroupTrip Logo" className="w-12 h-12 object-contain" width="48" height="48" />
      <div className="text-sm font-bold tracking-tight">We couldn&apos;t reach MyGroupTrip</div>
      <div className="text-xs text-muted-foreground max-w-xs">
        You&apos;re still signed in. Check your connection and try again.
      </div>
      <Button onClick={retry} disabled={retrying} data-testid="session-retry">
        {retrying ? "Retrying..." : "Try again"}
      </Button>
    </div>
  );
}
