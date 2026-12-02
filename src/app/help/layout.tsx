import type { Metadata } from "next";
import { buildStaticPageMetadata, StaticPageJsonLd } from "@/app/static-page-head";

export const metadata: Metadata = buildStaticPageMetadata("/help");

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaticPageJsonLd pagePath="/help" />
      {children}
    </>
  );
}
