import type { Metadata } from "next";
import { buildStaticPageMetadata, StaticPageJsonLd } from "@/app/static-page-head";

export const metadata: Metadata = buildStaticPageMetadata("/community-guidelines");

export default function CommunityGuidelinesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaticPageJsonLd pagePath="/community-guidelines" />
      {children}
    </>
  );
}
