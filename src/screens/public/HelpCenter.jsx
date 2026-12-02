import React, { useMemo, useState } from "react";
import SEOHead from "@/components/SEOHead";
import {
  Search,
  Mail,
  ChevronDown,
  CreditCard,
  RotateCcw,
  Users2,
  Building2,
  UserCog,
  Siren,
  FileText,
  ArrowRight,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PARTNER_BASE_URL } from "@/constants";
import { COMPANY, GRIEVANCE_OFFICER } from "@/lib/legal/companyInfo";

const linkClass = "text-primary font-semibold hover:underline";

/**
 * Answers stay short and point to the policy that holds the rule, so the
 * Help Center never repeats (or contradicts) the legal pages.
 * `text` is the plain-text version used for search.
 */
const TOPICS = [
  {
    id: "bookings",
    label: "Bookings & payments",
    icon: CreditCard,
    items: [
      {
        q: "How do I book a trip?",
        text: "Choose a departure and number of seats, then pay at checkout. Seats are held while you pay. Your booking is confirmed once payment succeeds, and you get a Booking ID and boarding pass in My Bookings.",
        a: (
          <>
            Choose a departure and the number of seats, then pay at checkout. Your seats are held for you while you pay. Once payment succeeds, the booking is confirmed and your Booking ID and boarding pass appear in <strong>My Bookings</strong>. See the <a href="/payment-and-booking-policy" className={linkClass}>Payment &amp; Booking Policy</a>.
          </>
        ),
      },
      {
        q: "Which payment methods can I use?",
        text: "UPI, debit and credit cards, and net banking through RBI-authorised payment partners. MyGroupTrip never stores card numbers, CVV or UPI PIN.",
        a: (
          <>
            UPI, debit and credit cards, and net banking, processed by RBI-authorised payment partners. {COMPANY.brand} never sees or stores your card number, CVV or UPI PIN.
          </>
        ),
      },
      {
        q: "Money was debited but I have no booking. What now?",
        text: "If payment is confirmed the booking activates automatically; otherwise the full amount is reversed. Payment and Booking Policy failed pending duplicate payments.",
        a: (
          <>
            Wait a few minutes: if the payment is confirmed, your booking activates automatically. If not, the full amount is returned to you. Timelines are in the <a href="/payment-and-booking-policy" className={linkClass}>Payment &amp; Booking Policy</a> under failed, pending and duplicate payments.
          </>
        ),
      },
      {
        q: "How do I get a GST invoice?",
        text: "Email support with your Booking ID.",
        a: (
          <>
            Email <a href={`mailto:${COMPANY.supportEmail}`} className={linkClass}>{COMPANY.supportEmail}</a> with your Booking ID.
          </>
        ),
      },
    ],
  },
  {
    id: "cancellations",
    label: "Cancellations & refunds",
    icon: RotateCcw,
    items: [
      {
        q: "How do I cancel my booking?",
        text: "Cancel from My Bookings where available, or email support with your Booking ID from your registered email.",
        a: (
          <>
            Use <strong>My Bookings</strong> where the option is available, or email <a href={`mailto:${COMPANY.supportEmail}`} className={linkClass}>{COMPANY.supportEmail}</a> from your registered email address with your Booking ID.
          </>
        ),
      },
      {
        q: "How much will I get back?",
        text: "It depends on the trip's cancellation policy and how many days before departure you cancel. Cancellation and Refund Policy refund table.",
        a: (
          <>
            It depends on the trip&apos;s cancellation policy and how many days before departure you cancel. The refund table is in our <a href="/cancellation-and-refund-policy" className={linkClass}>Cancellation &amp; Refund Policy</a>.
          </>
        ),
      },
      {
        q: "What if the operator cancels or changes my trip?",
        text: "Your rights when an operator cancels or significantly changes a trip are in the Cancellation and Refund Policy.",
        a: (
          <>
            Your rights in that case, including refunds and alternative dates, are set out in the <a href="/cancellation-and-refund-policy" className={linkClass}>Cancellation &amp; Refund Policy</a>.
          </>
        ),
      },
      {
        q: "When will my refund reach my account?",
        text: "Refund timelines are in the Cancellation and Refund Policy. Track status in My Bookings.",
        a: (
          <>
            You can track it in <strong>My Bookings</strong>. Timelines are in the <a href="/cancellation-and-refund-policy" className={linkClass}>Cancellation &amp; Refund Policy</a>.
          </>
        ),
      },
    ],
  },
  {
    id: "community",
    label: "Community Trips",
    icon: Users2,
    items: [
      {
        q: "What is a Community Trip?",
        text: "A trip you organise for your own group of friends, family or club, with group chat, checklists, polls, expense splitting and live location.",
        a: (
          <>
            A trip you organise for your own group of friends, family or club, with group chat, checklists, polls, an expense splitter and live location. How Community Trips work is covered in our <a href="/terms-and-conditions" className={linkClass}>Terms &amp; Conditions</a> and <a href="/community-guidelines" className={linkClass}>Community Guidelines</a>.
          </>
        ),
      },
      {
        q: "Who can see my live location?",
        text: "Only members of the trip you share with, and only while you allow location access. Privacy Policy.",
        a: (
          <>
            Only members of the trip you are sharing with, and only while you allow location access on your device. See the <a href="/privacy-policy" className={linkClass}>Privacy Policy</a>.
          </>
        ),
      },
      {
        q: "Does the expense splitter send money?",
        text: "No. It records who paid what; participants settle among themselves.",
        a: <>No. It records who paid what so the group can settle up among themselves.</>,
      },
    ],
  },
  {
    id: "operators",
    label: "For tour operators",
    icon: Building2,
    items: [
      {
        q: "Who runs the trips I book?",
        text: "Independent tour operators verified by MyGroupTrip. Their name is shown on each trip page. Terms and Conditions.",
        a: (
          <>
            Independent tour operators that have passed {COMPANY.brand} verification. The operator is named on every trip page and booking. Our role is explained in the <a href="/terms-and-conditions" className={linkClass}>Terms &amp; Conditions</a>.
          </>
        ),
      },
      {
        q: "How do I list my trips as an operator?",
        text: "Sign up on the Partner Portal and complete business verification. Tour Operator Agreement.",
        a: (
          <>
            Sign up on the <a href={PARTNER_BASE_URL} className={linkClass}>Partner Portal</a> and complete business verification. Once approved you can publish departures. Read the <a href="/operator-terms" className={linkClass}>Tour Operator Agreement</a> first.
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    label: "Account & privacy",
    icon: UserCog,
    items: [
      {
        q: "I am not receiving the OTP.",
        text: "Check the mobile number or email, check spam, wait a minute and request a new OTP. Never share your OTP.",
        a: <>Check that the number or email is correct, look in your spam folder, wait a minute and request a new OTP. Never share your OTP with anyone, including people claiming to be from {COMPANY.brand}.</>,
      },
      {
        q: "How do I delete my account?",
        text: "Account Settings, Delete Account. Data Deletion page.",
        a: (
          <>
            Go to <strong>Account Settings → Delete Account</strong>. What happens next is explained on the <a href="/data-deletion" className={linkClass}>Data Deletion</a> page.
          </>
        ),
      },
    ],
  },
];

const POLICIES = [
  { href: "/terms-and-conditions", label: "Terms & Conditions" },
  { href: "/payment-and-booking-policy", label: "Payment & Booking Policy" },
  { href: "/cancellation-and-refund-policy", label: "Cancellation & Refund Policy" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/community-guidelines", label: "Community Guidelines" },
  { href: "/operator-terms", label: "Tour Operator Agreement" },
];

const SUBJECTS = ["Booking or payment", "Cancellation or refund", "Community Trip", "Operator or partner", "Account or privacy", "Complaint", "Other"];

/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags `generateMetadata` already emitted in the
 * server HTML — so the server route has to switch it off. The default keeps the
 * original behaviour for any remaining SPA caller.
 */
export default function HelpCenter({ withSEO = true }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [openFaq, setOpenFaq] = useState(null);
  const [form, setForm] = useState({ subject: SUBJECTS[0], bookingId: "", message: "" });

  const visibleTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOPICS.filter((t) => topic === "all" || t.id === topic)
      .map((t) => ({
        ...t,
        items: q ? t.items.filter((i) => `${i.q} ${i.text}`.toLowerCase().includes(q)) : t.items,
      }))
      .filter((t) => t.items.length > 0);
  }, [query, topic]);

  // There is no support inbox API: the form composes an email in the user's own mail app.
  const mailtoHref = useMemo(() => {
    const subject = `${form.subject}${form.bookingId.trim() ? ` – Booking ${form.bookingId.trim()}` : ""}`;
    const body = `${form.message.trim()}${form.bookingId.trim() ? `\n\nBooking ID: ${form.bookingId.trim()}` : ""}`;
    return `mailto:${COMPANY.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [form]);

  const chipClass = (active) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
      active ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border hover:border-primary/50"
    }`;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title="Help Center & FAQ | MyGroupTrip Support"
          description="Find answers to frequently asked questions about booking group trips, payments, cancellations, tour operators, and group coordination on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/help"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/help#webpage",
                url: "https://www.mygrouptrip.in/help",
                name: "Help Center & FAQ | MyGroupTrip Support",
                description: "Find answers to frequently asked questions about booking group trips, payments, cancellations, tour operators, and group coordination on MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/help#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Help Center & Frequently Asked Questions", item: "https://www.mygrouptrip.in/help" }
                ]
              }
            ]
          }}
        />
      )}
      <main className="flex-1 w-full">
        {/* Hero + search */}
        <section className="border-b border-border bg-gradient-to-b from-primary/10 via-primary/5 to-transparent">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 text-center space-y-5">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-900">How can we help?</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Search common questions or browse by topic.</p>
            <div className="relative max-w-2xl mx-auto">
              <Search className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                inputMode="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. refund, OTP, cancel, invoice"
                aria-label="Search help articles"
                className="h-12 pl-11 pr-10 rounded-2xl bg-card border-border text-sm shadow-xs"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button type="button" onClick={() => setTopic("all")} className={chipClass(topic === "all")}>All topics</button>
              {TOPICS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTopic(t.id)} className={chipClass(topic === t.id)}>
                  <t.icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* FAQs */}
          <section id="faqs" className="lg:col-span-2 space-y-8" aria-label="Frequently asked questions">
            {visibleTopics.length === 0 ? (
              <div className="p-8 rounded-3xl border border-dashed border-border text-center space-y-2">
                <p className="font-bold text-foreground">No answers match &ldquo;{query}&rdquo;</p>
                <p className="text-sm text-muted-foreground">Try another word, or write to us using the form below.</p>
              </div>
            ) : (
              visibleTopics.map((t) => (
                <div key={t.id} className="space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
                    <t.icon className="w-4 h-4" />
                    {t.label}
                  </h2>
                  <div className="rounded-3xl border border-border bg-card divide-y divide-border overflow-hidden">
                    {t.items.map((item) => {
                      const key = `${t.id}:${item.q}`;
                      const isOpen = openFaq === key || Boolean(query.trim());
                      return (
                        <div key={key}>
                          <button
                            type="button"
                            onClick={() => setOpenFaq(openFaq === key ? null : key)}
                            aria-expanded={isOpen}
                            className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-semibold text-foreground hover:bg-muted/40 transition-colors"
                          >
                            <span>{item.q}</span>
                            <ChevronDown className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180 text-primary" : ""}`} />
                          </button>
                          {isOpen ? (
                            <div className="px-5 pb-5 -mt-1 text-sm text-muted-foreground leading-relaxed">{item.a}</div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}

            {/* Contact form */}
            <div id="contact" className="p-6 sm:p-8 rounded-3xl border border-border bg-card space-y-5">
              <div>
                <h2 className="text-xl font-black font-display text-foreground">Still need help?</h2>
                <p className="text-sm text-muted-foreground mt-1">Tell us what happened. This opens your email app with the details filled in, addressed to {COMPANY.supportEmail}.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-foreground">Topic</span>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-foreground">Booking ID <span className="text-muted-foreground font-normal">(if any)</span></span>
                  <Input value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })} placeholder="e.g. 1234567890123456" className="h-10 rounded-xl text-sm" />
                </label>
              </div>
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-foreground">Message</span>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Describe your question or issue"
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </label>
              <Button asChild className="rounded-xl font-semibold gap-2" disabled={!form.message.trim()}>
                <a href={form.message.trim() ? mailtoHref : undefined} aria-disabled={!form.message.trim()} className={form.message.trim() ? "" : "pointer-events-none opacity-50"}>
                  <Mail className="w-4 h-4" />
                  Write email
                </a>
              </Button>
            </div>
          </section>

          {/* Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 self-start">
            <div className="p-6 rounded-3xl border border-border bg-card space-y-3">
              <h2 className="font-bold text-foreground">Contact support</h2>
              <a href={`mailto:${COMPANY.supportEmail}`} className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline break-all">
                <Mail className="w-4 h-4 shrink-0" />
                {COMPANY.supportEmail}
              </a>
              <p className="text-xs text-muted-foreground leading-relaxed">
                For bookings, refunds, operator questions and complaints. Include your Booking ID if you have one.
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Grievance Officer: <a href={`mailto:${GRIEVANCE_OFFICER.email}`} className={linkClass}>{GRIEVANCE_OFFICER.email}</a>
              </p>
            </div>

            <div className="p-6 rounded-3xl border border-rose-500/30 bg-rose-500/5 space-y-2">
              <h2 className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400">
                <Siren className="w-4 h-4" />
                In an emergency
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Call <a href="tel:112" className="font-bold text-foreground hover:underline">112</a> first. The in-app SOS alerts your trip members; it does not reach police or ambulance services.
              </p>
            </div>

            <div className="p-6 rounded-3xl border border-border bg-card space-y-3">
              <h2 className="flex items-center gap-2 font-bold text-foreground">
                <FileText className="w-4 h-4 text-primary" />
                Policies
              </h2>
              <ul className="space-y-1">
                {POLICIES.map((p) => (
                  <li key={p.href}>
                    <a href={p.href} className="group flex items-center justify-between gap-2 py-1.5 text-sm text-muted-foreground hover:text-primary">
                      {p.label}
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
