"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const PaymentHistoryScreen = dynamic(() => import("@/screens/settings/PaymentHistoryPage"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function PaymentHistoryClient() {
  return <PaymentHistoryScreen />;
}
