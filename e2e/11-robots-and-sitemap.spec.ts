import { test, expect } from "@playwright/test";

/**
 * End-to-end tests for dynamic robots.txt and sitemap.xml architecture (Phase B).
 * Validates crawl hygiene, canonical boundaries, staging protection, and XML validity.
 */
test.describe("Dynamic robots.txt and sitemap.xml (SEO-CRAWL)", () => {
  test("ROBOTS-001: /robots.txt serves compliant production crawl directives", async ({ page }) => {
    const response = await page.request.get("/robots.txt");
    expect(response.status()).toBe(200);

    const contentType = response.headers()["content-type"] || "";
    expect(contentType).toContain("text/plain");

    const body = await response.text();

    // Production rules
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Allow: /");
    expect(body).toContain("Disallow: /user/");
    expect(body).toContain("Disallow: /admin/");
    expect(body).toContain("Disallow: /api/");

    // Facet query bloat protection
    expect(body).toContain("Disallow: /*?*sort=");
    expect(body).toContain("Disallow: /*?*filter=");
    expect(body).toContain("Disallow: /*?*search=");

    // Auth routes must NOT be blocked in robots.txt so Googlebot can read page-level noindex
    expect(body).not.toContain("Disallow: /login");
    expect(body).not.toContain("Disallow: /register");
    expect(body).not.toContain("Disallow: /join");

    // Canonical origin & sitemap link
    expect(body).toContain("Host: https://www.mygrouptrip.in");
    expect(body).toContain("Sitemap: https://www.mygrouptrip.in/sitemap.xml");
  });

  test("ROBOTS-002: Staging Host serves blanket Disallow and X-Robots-Tag", async ({ page }) => {
    const response = await page.request.get("/robots.txt", {
      headers: {
        host: "staging.mygrouptrip.in",
      },
    });
    expect(response.status()).toBe(200);

    const headers = response.headers();
    expect(headers["x-robots-tag"] || "").toContain("noindex");

    const body = await response.text();
    expect(body).toContain("Disallow: /");
    expect(body).not.toContain("Sitemap: https://www.mygrouptrip.in");
  });

  test("SITEMAP-001: /sitemap.xml serves valid XML sitemap with canonical URLs", async ({ page }) => {
    const response = await page.request.get("/sitemap.xml");
    expect(response.status()).toBe(200);

    const contentType = response.headers()["content-type"] || "";
    expect(contentType.includes("xml")).toBe(true);

    const body = await response.text();
    expect(body).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(body).toContain("<urlset");

    // Core canonical pages
    expect(body).toContain("<loc>https://www.mygrouptrip.in</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/trips</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/community-trips</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/destinations</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/tour-operators</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/events</loc>");

    // Curated category landings
    expect(body).toContain("<loc>https://www.mygrouptrip.in/group-tours</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/holiday-packages</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/weekend-trips</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/trekking-trips</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/adventure-trips</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/road-trips</loc>");

    // Legal & Support pages
    expect(body).toContain("<loc>https://www.mygrouptrip.in/about-us</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/help</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/terms-and-conditions</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/privacy-policy</loc>");

    // Curated destinations
    expect(body).toContain("<loc>https://www.mygrouptrip.in/destinations/goa</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/destinations/manali</loc>");
    expect(body).toContain("<loc>https://www.mygrouptrip.in/destinations/ladakh</loc>");

    // Strictly exclude private, auth, and redirect aliases
    expect(body).not.toContain("/user/");
    expect(body).not.toContain("/admin/");
    expect(body).not.toContain("/login");
    expect(body).not.toContain("/register");
    expect(body).not.toContain("/join");
    expect(body).not.toContain("<loc>https://www.mygrouptrip.in/about</loc>");
    expect(body).not.toContain("<loc>https://www.mygrouptrip.in/faq</loc>");
    expect(body).not.toContain("<loc>https://www.mygrouptrip.in/contact</loc>");
  });

  test("SITEMAP-002: Staging Host returns 404 for sitemap", async ({ page }) => {
    const response = await page.request.get("/sitemap.xml", {
      headers: {
        host: "staging.mygrouptrip.in",
      },
    });
    expect(response.status()).toBe(404);

    const headers = response.headers();
    expect(headers["x-robots-tag"] || "").toContain("noindex");
  });
});
