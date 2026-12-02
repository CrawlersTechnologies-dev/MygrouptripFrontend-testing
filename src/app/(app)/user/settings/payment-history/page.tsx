import type { Metadata } from "next";
import { redirect } from "next/navigation";

/**
 * Legacy `/user/settings/payment-history` route.
 * Redirects to top-level `/user/payment-history`.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function LegacyPaymentHistoryPageRoute() {
  redirect("/user/payment-history");
}
