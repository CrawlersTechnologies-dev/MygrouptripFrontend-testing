import type { Metadata } from "next";
import PaymentHistoryClient from "./payment-history-client";

/**
 * `/user/payment-history` — the traveller's payment history.
 *
 * Dedicated top-level account route under the `/app` shell.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function PaymentHistoryPageRoute() {
  return <PaymentHistoryClient />;
}
