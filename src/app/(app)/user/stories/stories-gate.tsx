"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../../../[...slug]/initial-loader";

/**
 * Client boundary for /user/stories. See ../../../home-gate.tsx for why the
 * indirection exists (`ssr: false` is only legal inside a Client Component).
 */
const StoriesContent = dynamic(() => import("./stories-content"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function StoriesGate() {
  return <StoriesContent />;
}
