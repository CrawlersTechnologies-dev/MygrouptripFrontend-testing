"use client";

import React from "react";
import Link from "next/link";
import AppFooter from "../AppFooter";
import LOGO from "../ui/Logo";
import { useAuth } from "../../contexts/AuthContext";
import { PARTNER_BASE_URL } from "../../constants";

/* ============================================
   FOOTER (Master Footer Architecture)
   ============================================ */
export default function LandingFooter() {
  const { openAuthModal } = useAuth();
  return (
    <footer className="border-t border-border bg-[#FAF7F2] dark:bg-[#0B1220] text-muted-foreground">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-2 md:grid-cols-5 gap-8">
        {/* Brand Col */}
        <div className="col-span-2 md:col-span-1">
          <LOGO iconSize="h-6 w-auto max-w-[130px]" />
          <p className="caption font-semibold text-primary mt-2">
            Many paths. One journey.
          </p>
          <p className="body text-muted-foreground mt-3 max-w-xs leading-relaxed text-xs sm:text-sm">
            Verified group departures from trusted tour operators and peer community journeys across India.
          </p>
        </div>

        {/* 1. Explore Trips */}
        <div>
          <h4 className="heading-h6 text-foreground dark:text-white mb-3">Explore Trips</h4>
          <ul className="space-y-2 body text-muted-foreground text-xs sm:text-sm">
            <li><Link href="/trips" className="hover:text-primary transition-colors">Tour Packages</Link></li>
            <li><Link href="/community-trips" className="hover:text-primary transition-colors">Community Trips</Link></li>
            <li><Link href="/group-tours" className="hover:text-primary transition-colors">Group Tours</Link></li>
            <li><Link href="/holiday-packages" className="hover:text-primary transition-colors">Holiday Packages</Link></li>
            <li><Link href="/weekend-trips" className="hover:text-primary transition-colors">Weekend Trips</Link></li>
            <li><Link href="/trekking-trips" className="hover:text-primary transition-colors">Trekking Trips</Link></li>
            <li><Link href="/adventure-trips" className="hover:text-primary transition-colors">Adventure Trips</Link></li>
            <li><Link href="/road-trips" className="hover:text-primary transition-colors">Road Trips</Link></li>
          </ul>
        </div>

        {/* 2. Top Destinations */}
        <div>
          <h4 className="heading-h6 text-foreground dark:text-white mb-3">Destinations</h4>
          <ul className="space-y-2 body text-muted-foreground text-xs sm:text-sm">
            <li><Link href="/destinations" className="hover:text-primary transition-colors">All Destinations</Link></li>
            <li><Link href="/destinations/manali" className="hover:text-primary transition-colors">Manali Trips</Link></li>
            <li><Link href="/destinations/goa" className="hover:text-primary transition-colors">Goa Getaways</Link></li>
            <li><Link href="/destinations/ladakh" className="hover:text-primary transition-colors">Ladakh Expeditions</Link></li>
            <li><Link href="/destinations/kashmir" className="hover:text-primary transition-colors">Kashmir Tours</Link></li>
            <li><Link href="/destinations/rishikesh" className="hover:text-primary transition-colors">Rishikesh Rafting</Link></li>
            <li><Link href="/tour-operators" className="hover:text-primary transition-colors">Tour Operators</Link></li>
          </ul>
        </div>

        {/* 3. Travel Guides & For Partners */}
        <div>
          <h4 className="heading-h6 text-foreground dark:text-white mb-3">Travel Guides</h4>
          <ul className="space-y-2 body text-muted-foreground text-xs sm:text-sm mb-6">
            <li><Link href="/blog" className="hover:text-primary transition-colors font-semibold text-foreground dark:text-white">Group Travel Blog</Link></li>
            <li><Link href="/blog/group-trips-from-bangalore" className="hover:text-primary transition-colors">Trips from Bangalore</Link></li>
            <li><Link href="/blog/bangalore-to-goa-group-trip" className="hover:text-primary transition-colors">Bangalore to Goa Guide</Link></li>
            <li><Link href="/blog/how-to-plan-a-group-trip" className="hover:text-primary transition-colors">How to Plan a Group Trip</Link></li>
            <li><Link href="/blog/how-community-trips-work" className="hover:text-primary transition-colors">How Community Trips Work</Link></li>
          </ul>

          <h4 className="heading-h6 text-foreground dark:text-white mb-3">For Partners</h4>
          <ul className="space-y-2 body text-muted-foreground text-xs sm:text-sm">
            <li><a href={`${PARTNER_BASE_URL}`} className="hover:text-primary transition-colors">Become a Partner</a></li>
            <li><Link href="/operator-terms" className="hover:text-primary transition-colors">Partner Agreement</Link></li>
          </ul>
        </div>

        {/* 4. Trust & Legal */}
        <div>
          <h4 className="heading-h6 text-foreground dark:text-white mb-3">Trust &amp; Legal</h4>
          <ul className="space-y-2 body text-muted-foreground text-xs sm:text-sm">
            <li><Link href="/about-us" className="hover:text-primary transition-colors">About Us</Link></li>
            <li><Link href="/help" className="hover:text-primary transition-colors">Help &amp; FAQ</Link></li>
            <li><Link href="/community-guidelines" className="hover:text-primary transition-colors">Community Guidelines</Link></li>
            <li><Link href="/terms-and-conditions" className="hover:text-primary transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
            <li><Link href="/cancellation-and-refund-policy" className="hover:text-primary transition-colors">Cancellation &amp; Refund</Link></li>
            <li><Link href="/payment-and-booking-policy" className="hover:text-primary transition-colors">Payment &amp; Booking</Link></li>
            <li>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("open-cookie-preferences"));
                  }
                }}
                className="hover:text-primary transition-colors cursor-pointer text-left text-xs sm:text-sm text-muted-foreground"
              >
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>
      </div>



      <AppFooter variant="app" />
    </footer>
  );
}
