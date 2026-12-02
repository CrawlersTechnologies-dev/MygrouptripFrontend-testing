import type { Metadata } from "next";
import StoriesGate from "./stories-gate";

/**
 * `/user/stories` — second authenticated screen converted, chosen because it
 * exercises a different shape from /user/trips: an infinite-scroll feed with its
 * own Redux slice rather than a list screen.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function StoriesPage() {
  return <StoriesGate />;
}
