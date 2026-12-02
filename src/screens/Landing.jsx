import React from "react";
import MyGroupTrip from "../components/landingpage/MyGroupTrip";
import SEOHead from "@/components/SEOHead";
import { generateHomeMetadata } from "@/lib/seo/metadataGenerators";

export default function Landing() {
  const meta = generateHomeMetadata();

  return (
    <>
      <SEOHead
        title={meta.title}
        description={meta.description}
        keywords={meta.keywords}
        canonical={meta.canonical}
        ogType={meta.ogType}
        ogImage={meta.ogImage}
        schema={meta.schema}
      />
      <MyGroupTrip />
    </>
  );
}
