import type { Metadata } from "next";
import { buildStaticPageMetadata, StaticPageJsonLd } from "@/app/static-page-head";

export const metadata: Metadata = buildStaticPageMetadata("/payment-and-booking-policy");

export default function PaymentLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaticPageJsonLd pagePath="/payment-and-booking-policy" />
      {children}
    </>
  );
}
