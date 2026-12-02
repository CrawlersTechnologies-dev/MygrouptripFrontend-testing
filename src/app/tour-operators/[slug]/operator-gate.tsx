"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../../[...slug]/initial-loader";

const OperatorContent = dynamic(() => import("./operator-content"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function OperatorGate({ slug }: { slug: string }) {
  return <OperatorContent slug={slug} />;
}
