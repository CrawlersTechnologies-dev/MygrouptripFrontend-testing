"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const emptySubscribe = () => () => { };

/**
 * ClientOnly wrapper using React 18/19's native useSyncExternalStore.
 *
 * Renders `fallback` during SSR and synchronously commits `children`
 * upon client hydration without asynchronous ticks or mutable module flags.
 */
export default function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isHydrated) {
    return <>{fallback}</>;
  }

  return <div className="page-transition-wrap">{children}</div>;
}
