import React from "react";
import SEOHead from "@/components/SEOHead";

/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags `generateMetadata` already emitted in the
 * server HTML — so the server route has to switch it off. The default keeps the
 * original behaviour for any remaining SPA caller.
 */
export default function CommunityGuidelines({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title="Community Guidelines | Safe & Respectful Travel | MyGroupTrip"
          description="Our community code of conduct ensuring inclusive and respectful group travel experiences for all adventurers on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/community-guidelines"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/community-guidelines#webpage",
                url: "https://www.mygrouptrip.in/community-guidelines",
                name: "Community Guidelines | Safe & Respectful Travel | MyGroupTrip",
                description: "Our community code of conduct ensuring inclusive and respectful group travel experiences for all adventurers on MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/community-guidelines#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Community Guidelines & Traveler Code of Conduct", item: "https://www.mygrouptrip.in/community-guidelines" }
                ]
              }
            ]
          }}
        />
      )}

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        <div className="space-y-2 rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] p-6 sm:p-8">
          <span className="text-sm font-extrabold text-[#E8481C]">Community Trust & Safety</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
            Community Guidelines
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: September 2026</p>
          <p className="text-xs text-muted-foreground">
            MyGroupTrip is operated by <strong>Mahendra Nevora Technologies Private Limited</strong>.
          </p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          {/* Section 1: Non-Commercial Cost-Sharing Ethos */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              1. Non-Commercial Cost-Sharing Ethos
            </h2>
            <p>
              MyGroupTrip Community Trips are built for travel enthusiasts, backpackers, road-trippers, and weekend explorers who wish to travel together and share expenses.
            </p>
            <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 text-foreground space-y-2">
              <div className="font-bold text-sm text-primary">Peer-to-Peer Foundation</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Community trips are organized by peer travelers, not commercial agencies. Trip expenses (fuel, highway tolls, campsite fees, shared groceries) should be split transparently among participants without commercial profit markups.
              </p>
            </div>
          </section>

          {/* Section 2: Organizer Responsibilities */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              2. Community Organizer Responsibilities
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Transparent Coordination:</strong> Clearly describe the trip pace, terrain, vehicle capacity, expected budget, and necessary fitness requirements.
              </li>
              <li>
                <strong>Fair Member Selection:</strong> When screening join requests, do not discriminate based on race, religion, gender, ethnicity, or sexual orientation.
              </li>
              <li>
                <strong>Expense Accounting:</strong> Maintain fair accounting of shared trip expenditures and use the platform's group expense tracking tools where available.
              </li>
              <li>
                <strong>Prompt Communication:</strong> Keep approved participants informed about departure points, equipment checklists, and schedule adjustments.
              </li>
            </ul>
          </section>

          {/* Section 3: Participant Responsibilities */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              3. Participant Responsibilities
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Punctuality & Reliability:</strong> Arrive on time at agreed meeting points and departure hubs. Late arrivals jeopardize group logistics.
              </li>
              <li>
                <strong>Prompt Cost Settlement:</strong> Settle shared expense allocations promptly with your group organizer.
              </li>
              <li>
                <strong>Respecting Group Cohesion:</strong> Group trips require flexibility and cooperation. Be considerate of diverse travel styles, dietary preferences, and energy levels.
              </li>
            </ul>
          </section>

          {/* Section 4: Safety, Respect & Zero-Tolerance Standards */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              4. Safety, Respect & Zero-Tolerance Standards
            </h2>
            <p>
              To maintain a safe and welcoming community, we enforce a strict <strong>zero-tolerance policy</strong> for:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Harassment, bullying, unwanted advances, or non-consensual photography.</li>
              <li>Hate speech, abusive language, or threatening conduct in group chats or in person.</li>
              <li>Operating vehicles while intoxicated or under the influence of illegal substances during road trips or convoy drives.</li>
              <li>Misrepresenting commercial agency tours as informal community trips to evade operator KYC or passenger safety requirements.</li>
            </ul>
          </section>

          {/* Section 5: Leave No Trace & Responsible Travel */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              5. Responsible Travel & "Leave No Trace"
            </h2>
            <p>
              We are passionate about preserving India's fragile ecological and cultural landscapes:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Always carry out your trash, particularly single-use plastics and packaging in mountain and forest ecosystems.</li>
              <li>Respect local communities, traditions, sacred sites, and indigenous customs.</li>
              <li>Do not harass wildlife or venture into unauthorized restricted zones without required local permits.</li>
            </ul>
          </section>

          {/* Section 6: Reporting Violations & Moderation */}
          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">
              6. Reporting Violations &amp; Community Moderation
            </h2>
            <p>
              If a community member or organizer violates these guidelines, behaves abusively, or misrepresents a trip:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Report the trip or message directly through the platform&apos;s report utility.</li>
              <li>Or email our safety and support team directly at <a href="mailto:support@mygrouptrip.in" className="text-primary hover:underline font-medium">support@mygrouptrip.in</a> with screenshots or event details.</li>
            </ol>
            <p className="mt-2">
              Our safety and moderation team reviews reports promptly and reserves the right to remove listings, revoke community hosting privileges, and suspend offending accounts.
            </p>
            <div className="p-5 rounded-2xl border border-border bg-card space-y-2 text-xs sm:text-sm mt-4">
              <p className="font-bold text-foreground">MyGroupTrip Community Trust &amp; Safety</p>
              <p>Email: <a href="mailto:support@mygrouptrip.in" className="text-primary font-medium hover:underline">support@mygrouptrip.in</a></p>
              <p>Help Center: <a href="/help" className="text-primary font-medium hover:underline">mygrouptrip.in/help</a></p>
              <p className="pt-2 text-xs text-muted-foreground border-t border-border/60">
                Operated by <strong>Mahendra Nevora Technologies Private Limited</strong>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
