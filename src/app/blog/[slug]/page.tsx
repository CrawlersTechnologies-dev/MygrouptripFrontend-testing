import { safeJsonLd } from "@/lib/seo/jsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllBlogPosts, getBlogPostBySlug } from "@/data/blog.data";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";
import { buildCanonicalUrl } from "@/lib/seo/canonicalUtils";
import { generateBlogPostSchema } from "@/lib/seo/schemaGenerators";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import { Calendar, Clock, ArrowLeft, ArrowRight, Compass, MapPin } from "lucide-react";
import { CommunityTripHeroShowcase } from "@/components/landingpage/CommunityTripsSection";
import { CommunityTripFeatures } from "@/components/landingpage/CommunityTripFeatures";

export const revalidate = 3600; // 1 hour ISR for editorial articles

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Guide Not Found | MyGroupTrip",
      description: "The requested group travel guide could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildCanonicalUrl(`/blog/${post.slug}`);

  return {
    title: post.metaTitle,
    description: post.metaDescription,
    alternates: {
      canonical,
      languages: { "en-IN": canonical, "x-default": canonical },
    },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: SEO_CONFIG.siteName,
      title: post.metaTitle,
      description: post.metaDescription,
      images: [post.coverImage],
      locale: SEO_CONFIG.defaultMarket.locale.replace("-", "_"),
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
    },
    twitter: {
      card: "summary_large_image",
      title: post.metaTitle,
      description: post.metaDescription,
      images: [post.coverImage],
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

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const canonical = buildCanonicalUrl(`/blog/${post.slug}`);
  const schema = generateBlogPostSchema({
    title: post.title,
    description: post.metaDescription,
    slug: post.slug,
    coverImage: post.coverImage,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    authorName: post.author.name,
  });

  return (
    <main className="min-h-screen bg-background text-foreground pb-20">
      <meta name="twitter:url" content={canonical} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b border-border/80 bg-muted/20 py-3.5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumbs" className="text-xs text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1.5 list-none p-0 m-0">
              <li>
                <Link href="/" className="hover:text-foreground hover:underline transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/blog" className="hover:text-foreground hover:underline transition-colors">
                  Travel Guides
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-foreground font-medium truncate max-w-[200px] sm:max-w-md">
                {post.title}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Article Header */}
        <header className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              {post.readingTimeMinutes} min read
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(post.publishedAt).toLocaleDateString("en-IN", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.03em] text-slate-900 leading-[1.15]">
            {post.title}
          </h1>

          <p className="text-base sm:text-xl text-muted-foreground leading-relaxed font-normal">
            {post.excerpt}
          </p>

          <div className="pt-3 flex items-center justify-between border-t border-border/80">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                MGT
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">{post.author.name}</div>
                <div className="text-xs text-muted-foreground">{post.author.role}</div>
              </div>
            </div>
            {post.relatedDestinationSlug && (
              <Link
                href={`/destinations/${post.relatedDestinationSlug}`}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Explore {post.relatedDestinationName || "Destination"}</span>
              </Link>
            )}
          </div>

          {/* Featured Image */}
          <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-muted border border-border/80 shadow-sm mt-6">
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>
        </header>

        {/* Interactive Hero Showcase for How Community Trips Work editorial guide */}
        {post.slug === "how-community-trips-work" && (
          <section className="my-6 not-prose" aria-label="Interactive Community Trips Showcase">
            <CommunityTripHeroShowcase />
          </section>
        )}

        {/* Article Content Sections */}
        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-foreground/90 font-sans">
          {post.sections.map((section) => {
            const HeadingTag = section.level === "h2" ? "h2" : "h3";
            const headingClasses =
              section.level === "h2"
                ? "text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-[-0.02em] text-slate-900 pt-4 border-t border-border/40"
                : "text-lg sm:text-xl font-extrabold text-slate-900 pt-2";

            return (
              <section key={section.id} id={section.id} className="space-y-4">
                <HeadingTag className={headingClasses}>{section.heading}</HeadingTag>

                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-base sm:text-lg leading-relaxed text-foreground/90">
                    {p}
                  </p>
                ))}

                {section.bulletPoints && section.bulletPoints.length > 0 && (
                  <ul className="space-y-2.5 my-4 list-disc pl-5 sm:pl-6 text-base sm:text-lg text-foreground/90">
                    {section.bulletPoints.map((bp, bpIdx) => (
                      <li key={bpIdx} className="leading-relaxed">
                        {bp}
                      </li>
                    ))}
                  </ul>
                )}

                {section.callout && (
                  <aside className="my-6 p-5 sm:p-6 rounded-2xl border border-primary/30 bg-primary/5 space-y-2">
                    <div className="text-sm font-bold text-primary tracking-wide">
                      💡 {section.callout.title}
                    </div>
                    <p className="text-sm sm:text-base text-foreground/90 leading-relaxed m-0">
                      {section.callout.text}
                    </p>
                  </aside>
                )}

                {post.slug === "how-community-trips-work" && section.id === "features-built-for-groups" && (
                  <div className="not-prose my-8">
                    <CommunityTripFeatures />
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Dynamic Contextual Internal Links Section */}
        <section aria-label="Explore Related Links" className="pt-8 border-t border-border/80 space-y-4">
          <h3 className="text-lg font-extrabold text-slate-900">
            Explore Related Group Travel Resources
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {post.slug !== "group-trips-from-bangalore" && (
              <Link
                href="/blog/group-trips-from-bangalore"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
              >
                Weekend Trips from Bangalore
              </Link>
            )}
            {post.slug !== "bangalore-to-goa-group-trip" && (
              <Link
                href="/blog/bangalore-to-goa-group-trip"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
              >
                Bangalore to Goa Route Guide
              </Link>
            )}
            {post.slug !== "how-to-plan-a-group-trip" && (
              <Link
                href="/blog/how-to-plan-a-group-trip"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
              >
                How to Plan a Group Trip
              </Link>
            )}
            {post.slug !== "how-community-trips-work" && (
              <Link
                href="/blog/how-community-trips-work"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
              >
                How Community Trips Work
              </Link>
            )}
            <Link
              href="/destinations/goa"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
            >
              Goa Travel Guide
            </Link>
            <Link
              href="/trips"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
            >
              All Group Departures
            </Link>
            <Link
              href="/community-trips"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-card border border-border hover:border-primary/40 text-foreground transition-colors"
            >
              Community Trips Directory
            </Link>
          </div>
        </section>

        {/* Commercial CTA Card */}
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-background p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>Verified Group Departures</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Looking for organized group departures?
            </h3>
            <p className="text-sm text-muted-foreground">
              Connect with verified travel operators, compare trip itineraries, and join fellow travelers.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/trips"
              className="px-5 py-2.5 rounded-xl font-bold text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              Explore Trips
            </Link>
          </div>
        </div>

        {/* Back Link */}
        <div className="pt-6 border-t border-border/80 flex items-center justify-between">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Travel Guides
          </Link>
        </div>
      </article>
    </main>
  );
}
