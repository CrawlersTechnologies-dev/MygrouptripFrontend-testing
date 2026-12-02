"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";
import type { StaticPagePath } from "@/lib/seo/staticPages";

/**
 * Client boundary shared by the eight canonical static/policy pages
 * (`/about-us`, `/help`, `/terms-and-conditions`, `/privacy-policy`,
 * `/cancellation-and-refund-policy`, `/payment-and-booking-policy`,
 * `/operator-terms`, `/community-guidelines`).
 *
 * ## Why the indirection
 *
 * `ssr: false` has to sit *above* `AppProviders`, not merely above the screen.
 * `AppProviders` mounts a `BrowserRouter` and reads `document.title` /
 * `window.location`, so server-rendering it throws
 * `ReferenceError: document is not defined` and fails the build during prerender.
 * Marking only the screen `ssr: false` is not enough, because the provider is an
 * ordinary import of a client component and Next still server-renders it.
 *
 * Each route therefore gets a tiny `static-content/<slug>-content.tsx` module —
 * provider, gate and screen together — which this file loads with `ssr: false`.
 * One gate for all eight, because the only thing that varies is the slug.
 *
 * ## Why one module per route
 *
 * `next/dynamic` needs a statically analysable import specifier, so the module
 * cannot be resolved from a template string. Hence the explicit map below rather
 * than a computed path.
 */
const lazy = (loader: () => Promise<unknown>) =>
  dynamic(loader as () => Promise<React.ComponentType>, {
    ssr: false,
    loading: () => <InitialLoader />,
  });

const CONTENT: Record<StaticPagePath, React.ComponentType> = {
  "/about-us": lazy(() => import("@/app/static-content/about-us-content")),
  "/help": lazy(() => import("@/app/static-content/help-content")),
  "/terms-and-conditions": lazy(() => import("@/app/static-content/terms-and-conditions-content")),
  "/privacy-policy": lazy(() => import("@/app/static-content/privacy-policy-content")),
  "/cancellation-and-refund-policy": lazy(
    () => import("@/app/static-content/cancellation-and-refund-policy-content")
  ),
  "/payment-and-booking-policy": lazy(
    () => import("@/app/static-content/payment-and-booking-policy-content")
  ),
  "/operator-terms": lazy(() => import("@/app/static-content/operator-terms-content")),
  "/community-guidelines": lazy(() => import("@/app/static-content/community-guidelines-content")),
};

export default function StaticPageGate({ pagePath }: { pagePath: StaticPagePath }) {
  const Content = CONTENT[pagePath];
  return <Content />;
}
