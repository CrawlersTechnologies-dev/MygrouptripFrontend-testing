import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllBlogPosts } from "@/data/blog.data";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { generateBlogHubSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import { Calendar, Clock, ArrowRight, Compass, Users } from "lucide-react";

export const revalidate = 3600; // 1 hour ISR for editorial hub

const TITLE = "Group Travel Guides & Weekend Trip Planning | MyGroupTrip";
const DESCRIPTION =
  "Practical, road-tested guides for planning trips with friends, colleagues, and groups. Explore weekend getaways from Bangalore, Goa road trips, and group planning playbooks.";
const PATH = "/blog";

export function generateMetadata(): Metadata {
  const canonical = buildCanonicalUrl(PATH);

  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: TITLE,
      description: DESCRIPTION,
      images: [SEO_CONFIG.defaultOgImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
    },
    twitter: {
      card: "summary_large_image",
      title: TITLE,
      description: DESCRIPTION,
      images: [SEO_CONFIG.defaultOgImage],
    },
    robots: isStagingBuild()
      ? { index: false, follow: false, nocache: true }
      : {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
  };
}

export default function BlogHubPage() {
  const posts = getAllBlogPosts();
  const canonical = buildCanonicalUrl(PATH);
  const schema = generateBlogHubSchema();

  return (
    <main className="min-h-screen bg-white pb-20 font-sans text-slate-900">
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />

      {/* Hero / Header Section */}
      <section className="border-b border-slate-200 bg-[#F3F6FB] py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumbs" className="text-xs text-muted-foreground">
            <ol className="flex items-center gap-1.5 list-none p-0 m-0">
              <li>
                <Link href="/" className="hover:text-foreground hover:underline transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-foreground font-medium">Travel Guides</li>
            </ol>
          </nav>

          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Users className="w-3.5 h-3.5" />
              <span>Group Travel Editorial</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-900">
              Group Travel Guides
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              Practical, road-tested guides to help friends, colleagues, and travel groups plan better
              adventures together. Real routes, transit comparisons, budgeting advice, and coordination playbooks.
            </p>
          </div>
        </div>
      </section>

      {/* Articles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col bg-card border border-border/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all hover:border-primary/40 duration-200"
            >
              <Link href={`/blog/${post.slug}`} className="block relative aspect-[16/10] overflow-hidden bg-muted">
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-bold bg-background/90 text-foreground backdrop-blur-md shadow-sm border border-border/60">
                  {post.category}
                </span>
              </Link>

              <div className="flex-1 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {post.readingTimeMinutes} min read
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(post.publishedAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold font-display text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                    <Link href={`/blog/${post.slug}`}>
                      {post.title}
                    </Link>
                  </h2>

                  <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>

                <div className="pt-4 border-t border-border/60 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {post.author.name}
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                    aria-label={`Read full guide: ${post.title}`}
                  >
                    Read Guide
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Commercial Discovery & Destination CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-muted/40 p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>Explore Group Departures</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-foreground">
              Ready to Plan Your Next Group Trip?
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Discover verified tour operator departures, compare group packages, or explore curated weekend
              destinations across India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/destinations"
              className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-muted/80 hover:bg-muted text-foreground border border-border transition-colors"
            >
              Explore Destinations
            </Link>
            <Link
              href="/trips"
              className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              Browse Upcoming Trips
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
