import type { Metadata } from "next";
import { buildStaticPageMetadata, StaticPageJsonLd } from "@/app/static-page-head";

export const metadata: Metadata = buildStaticPageMetadata("/cancellation-and-refund-policy");

export default function CancellationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaticPageJsonLd pagePath="/cancellation-and-refund-policy" />
      {children}
    </>
  );
}
