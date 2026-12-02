import type { Metadata } from "next";
import { buildDirectoryMetadata, DirectoryJsonLd, type DirectoryPage } from "@/app/directory-head";
import DirectorySemanticContent from "@/components/seo/DirectorySemanticContent";
import EventsGate from "./events-gate";

export const revalidate = 900; // 15 minutes ISR

const PAGE: DirectoryPage = {
  path: "/events",
  title: "Events, Meetups & Travel Gatherings | MyGroupTrip",
  description:
    "Discover upcoming travel events, community meetups, and experiential workshops across Destinations on MyGroupTrip.",
  breadcrumb: "Events",
  keywords: "travel events, group travel meetups, travel workshops, outdoor gatherings, mygrouptrip events",
};

export const metadata: Metadata = buildDirectoryMetadata(PAGE);

export default function EventsPage() {
  return (
    <>
      <DirectoryJsonLd page={PAGE} />
      {/* Server-Rendered Semantic SEO HTML for crawlers and initial paint */}
      <DirectorySemanticContent
        title={PAGE.title}
        headline="Discover Travel Events & Community Gatherings"
        description={PAGE.description}
        breadcrumb={PAGE.breadcrumb}
        path={PAGE.path}
      />
      {/* Interactive client application layer */}
      <EventsGate />
    </>
  );
}
