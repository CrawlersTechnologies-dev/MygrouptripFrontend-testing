import type { Metadata } from "next";
import { buildStaticPageMetadata, StaticPageJsonLd } from "@/app/static-page-head";

export const metadata: Metadata = buildStaticPageMetadata("/operator-terms");

export default function OperatorTermsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaticPageJsonLd pagePath="/operator-terms" />
      {children}
    </>
  );
}
