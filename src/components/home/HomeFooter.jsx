import React from "react";
import { FaInstagram, FaFacebookF, FaXTwitter, FaLinkedinIn } from "react-icons/fa6";
import { AppLink as Link } from "@/components/AppRouter";
import LOGO from "@/components/ui/Logo";
import { partnerBaseUrl } from "@/lib/partnerGateway";
import { CountryPicker } from "./HomeHeader";
import { SOCIAL_LINKS } from "./homeData";

/* Light footer for the homepage (change document, item 11), with social links and the currency picker. */

const ICONS = { instagram: FaInstagram, facebook: FaFacebookF, linkedin: FaLinkedinIn, x: FaXTwitter };

const COLUMNS = [
  {
    title: "Travel",
    links: [
      ["Tour Packages", "/trips"],
      ["Community Trips", "/community-trips"],
      ["Events", "/events"],
      ["Adventure Trips", "/adventure-trips"],
      ["Weekend Trips", "/weekend-trips"],
      ["Trekking Trips", "/trekking-trips"],
      ["Road Trips", "/road-trips"],
      ["Holiday Packages", "/holiday-packages"],
    ],
  },
  {
    title: "Destinations",
    links: [
      ["All Destinations", "/destinations"],
      ["Manali Trips", "/destinations/manali"],
      ["Goa Getaways", "/destinations/goa"],
      ["Ladakh Expeditions", "/destinations/ladakh"],
      ["Kashmir Tours", "/destinations/kashmir"],
      ["Rishikesh Rafting", "/destinations/rishikesh"],
      ["Tour Operators", "/tour-operators"],
    ],
  },
  {
    title: "Travel guides",
    links: [
      ["Group Travel Blog", "/blog"],
      ["Trips from Bangalore", "/blog/group-trips-from-bangalore"],
      ["Bangalore to Goa Guide", "/blog/bangalore-to-goa-group-trip"],
      ["How to Plan a Group Trip", "/blog/how-to-plan-a-group-trip"],
      ["How Community Trips Work", "/blog/how-community-trips-work"],
    ],
  },
  {
    title: "Help & legal",
    links: [
      ["About Us", "/about-us"],
      ["Help & FAQ", "/help"],
      ["Community Guidelines", "/community-guidelines"],
      ["Terms & Conditions", "/terms-and-conditions"],
      ["Privacy Policy", "/privacy-policy"],
      ["Cancellation & Refund", "/cancellation-and-refund-policy"],
      ["Payment & Booking", "/payment-and-booking-policy"],
    ],
  },
];

export default function HomeFooter() {
  const partnerUrl = partnerBaseUrl();
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 md:grid-cols-6 lg:px-8">
        <div className="col-span-2 flex flex-col gap-4">
          <LOGO iconSize="h-7 w-auto max-w-[150px]" />
          <p className="max-w-xs text-sm leading-relaxed">
            Group travel across India: verified tour packages, free community trips, events and adventure activities.
          </p>
          <div className="flex gap-2">
            {SOCIAL_LINKS.map((s) => {
              const Icon = ICONS[s.id];
              return (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`MyGroupTrip on ${s.label}`}
                  className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#FF5A2C] hover:text-[#FF5A2C]"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-extrabold text-slate-900">For partners</span>
            <a href={partnerUrl} className="hover:text-[#E8481C]">Become a partner</a>
            <a href={`${partnerUrl}/login`} className="hover:text-[#E8481C]">Partner login</a>
            <Link to="/operator-terms" className="hover:text-[#E8481C]">Partner agreement</Link>
          </div>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2 text-sm">
            <span className="mb-1 font-extrabold text-slate-900">{col.title}</span>
            {col.links.map(([label, to]) => (
              <Link key={to} to={to} className="hover:text-[#E8481C]">{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} MyGroupTrip · Many paths. One journey.</span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-cookie-preferences"))}
              className="hover:text-[#E8481C]"
            >
              Cookie preferences
            </button>
            <CountryPicker dropUp />
          </div>
        </div>
      </div>
    </footer>
  );
}
