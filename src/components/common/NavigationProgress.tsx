"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { finishNavigation, subscribeNavigation, getNavigationSnapshot, getServerNavigationSnapshot } from "@/lib/navigationProgress";
import styles from "./NavigationProgress.module.css";

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pending = useSyncExternalStore(subscribeNavigation, getNavigationSnapshot, getServerNavigationSnapshot);
  const route = pathname + (searchParams.size ? `?${searchParams.toString()}` : "");

  useEffect(() => { finishNavigation(route); }, [route]);
  useEffect(() => {
    const reset = () => finishNavigation();
    window.addEventListener("pageshow", reset);
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("pagehide", reset);
    };
  }, []);

  return (
    <div className={styles.root}>
      {pending && <div className={styles.track} role="progressbar" aria-label="Loading page"><div className={styles.bar} /></div>}
      <div role="status" aria-live="polite" className="sr-only">
        {pending ? "Loading page…" : ""}
      </div>
    </div>
  );
}
