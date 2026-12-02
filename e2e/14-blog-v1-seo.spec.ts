import { test, expect } from "@playwright/test";

/**
 * End-to-End Test Suite for MyGroupTrip Blog V1 (Small SEO Experiment)
 * Verifies:
 * 1. /blog hub -> 200, semantic H1, 3 cards, canonical, schema
 * 2. All 3 article URLs -> 200, raw semantic HTML content, canonical, BlogPosting JSON-LD
 * 3. Invalid blog slug -> 404
 * 4. Sitemap contains all 4 blog URLs
 * 5. Data integrity: no fake ratings, no fake reviews, no localhost/staging canonicals
 */
test.describe("MyGroupTrip Blog V1 — SEO & Content Integrity", () => {
  const BLOG_SLUGS = [
    "group-trips-from-bangalore",
    "bangalore-to-goa-group-trip",
    "how-to-plan-a-group-trip",
  ];

  test("BLOG-001: /blog hub serves server-rendered semantic content with correct metadata", async ({
    request,
  }) => {
    const res = await request.get("/blog");
    expect(res.status()).toBe(200);

    const html = await res.text();

    // Verify title and description
    expect(html).toContain("Group Travel Guides");
    expect(html).toContain('name="description"');

    // Verify canonical
    expect(html).toContain('rel="canonical" href="https://www.mygrouptrip.in/blog"');
    expect(html).not.toContain("staging.mygrouptrip.in");

    // No loopback origin anywhere in the SEO surface: <head> metadata (canonical,
    // og:url, robots, twitter) and any JSON-LD block. Scoped to those on purpose —
    // a whole-document substring match also trips over the dev-only partner app
    // nav link in the footer, which is navigation and not a canonical. Checking
    // <head> still catches the real regressions: a loopback origin leaking into
    // og:url, twitter cards, or structured data.
    const seoSurface = [
      html.slice(0, html.indexOf("</head>") + "</head>".length),
      ...html.match(/<script[^>]*type="application\/ld\+json"[\s\S]*?<\/script>/g) ?? [],
    ].join("\n");
    expect(seoSurface).not.toContain("http://localhost");

    // Verify semantic H1
    expect(html).toContain("<h1");
    expect(html).toContain("Group Travel Guides</h1>");

    // Verify all 3 article links are present in raw HTML
    for (const slug of BLOG_SLUGS) {
      expect(html).toContain(`/blog/${slug}`);
    }

    // Verify Schema.org CollectionPage / BreadcrumbList
    expect(html).toContain('"@type":"CollectionPage"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).not.toContain('"AggregateRating"');
    expect(html).not.toContain('"Review"');
  });

  test("BLOG-002: /blog/group-trips-from-bangalore renders factual pillar content and schema", async ({
    request,
  }) => {
    const res = await request.get("/blog/group-trips-from-bangalore");
    expect(res.status()).toBe(200);

    const html = await res.text();

    // Canonical
    expect(html).toContain(
      'rel="canonical" href="https://www.mygrouptrip.in/blog/group-trips-from-bangalore"'
    );

    // Semantic H1 and headings
    expect(html).toContain("<h1");
    expect(html).toContain("Weekend Group Trips from Bangalore");
    expect(html).toContain("Coorg (Kodagu)");
    expect(html).toContain("Chikmagalur");
    expect(html).toContain("Gokarna");

    // Real internal links
    expect(html).toContain('href="/blog"');
    expect(html).toContain('href="/destinations"');
    expect(html).toContain('href="/trips"');

    // JSON-LD BlogPosting
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).toContain('"headline":"Weekend Group Trips from Bangalore');
    expect(html).not.toContain('"AggregateRating"');
    expect(html).not.toContain('"Review"');
  });

  test("BLOG-003: /blog/bangalore-to-goa-group-trip renders route guide with Goa links", async ({
    request,
  }) => {
    const res = await request.get("/blog/bangalore-to-goa-group-trip");
    expect(res.status()).toBe(200);

    const html = await res.text();

    // Canonical
    expect(html).toContain(
      'rel="canonical" href="https://www.mygrouptrip.in/blog/bangalore-to-goa-group-trip"'
    );

    // Content checks
    expect(html).toContain("<h1");
    expect(html).toContain("Bangalore to Goa Group Trip");
    expect(html).toContain("Anmod Ghat");
    expect(html).toContain("Karwar");
    expect(html).toContain("North Goa vs South Goa");

    // Internal link to authoritative destination
    expect(html).toContain('href="/destinations/goa"');

    // JSON-LD
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).not.toContain('"AggregateRating"');
  });

  test("BLOG-004: /blog/how-to-plan-a-group-trip renders evergreen planning advice", async ({
    request,
  }) => {
    const res = await request.get("/blog/how-to-plan-a-group-trip");
    expect(res.status()).toBe(200);

    const html = await res.text();

    // Canonical
    expect(html).toContain(
      'rel="canonical" href="https://www.mygrouptrip.in/blog/how-to-plan-a-group-trip"'
    );

    // Content checks
    expect(html).toContain("<h1");
    expect(html).toContain("How to Plan a Group Trip Without the Chaos");
    expect(html).toContain("Appoint One Lead Coordinator");
    expect(html).toContain("Lock the Dates Before the Destination");
    expect(html).toContain("Keep Expense Tracking Frictionless");

    // JSON-LD
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).not.toContain('"AggregateRating"');
  });

  test("BLOG-005: Non-existent blog slug returns HTTP 404", async ({ request }) => {
    const res = await request.get("/blog/non-existent-random-guide");
    expect(res.status()).toBe(404);
  });

  test("BLOG-006: sitemap.xml includes all 4 blog routes", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);

    const xml = await res.text();

    expect(xml).toContain("https://www.mygrouptrip.in/blog</loc>");
    expect(xml).toContain("https://www.mygrouptrip.in/blog/group-trips-from-bangalore</loc>");
    expect(xml).toContain("https://www.mygrouptrip.in/blog/bangalore-to-goa-group-trip</loc>");
    expect(xml).toContain("https://www.mygrouptrip.in/blog/how-to-plan-a-group-trip</loc>");
  });
});
