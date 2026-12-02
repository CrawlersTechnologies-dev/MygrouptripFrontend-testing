import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Trash2, ShieldCheck, Mail, AlertTriangle, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Account & Data Deletion Instructions | MyGroupTrip",
  description:
    "Learn how to request deletion of your MyGroupTrip account and personal data. Clear instructions for self-service in-app deletion and manual email requests.",
  alternates: {
    canonical: "https://www.mygrouptrip.in/data-deletion",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function DataDeletionPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        {/* Header */}
        <div className="space-y-2 border-b border-border pb-6">
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
            <Trash2 className="w-4 h-4" />
            <span>User Privacy & Data Rights</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight text-foreground">
            Account & Data Deletion Instructions
          </h1>
          <p className="text-xs text-muted-foreground">
            In compliance with Google OAuth Verification, Apple App Store Guidelines, and India Digital Personal Data Protection Act.
          </p>
        </div>

        <div className="space-y-8 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {/* Overview */}
          <section className="space-y-3">
            <p>
              At MyGroupTrip, you have the right to request the permanent deletion of your account, profile, and associated personal information. You can execute this either directly through your account settings or by submitting an offline request if you no longer have access to your device.
            </p>
          </section>

          {/* Option 1: In-App Self-Service Deletion */}
          <section className="space-y-3 p-5 rounded-2xl border border-border bg-card">
            <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</span>
              Method 1: In-App Self-Service Deletion (Logged-In Users)
            </h2>
            <p>
              If you have access to your MyGroupTrip account, you can initiate immediate deactivation directly from the web or mobile application:
            </p>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Log in to your account at <Link href="/login" className="text-primary hover:underline font-medium">mygrouptrip.in/login</Link>.</li>
              <li>Navigate to <strong>Settings</strong> from the user menu or visit <Link href="/user/settings" className="text-primary hover:underline font-medium">Account Settings</Link>.</li>
              <li>Scroll down to the <strong>Account Management</strong> section and select <strong>Delete Account</strong>.</li>
              <li>Select your reason for deletion, check the acknowledgment box, and confirm your decision.</li>
              <li>Your account will immediately enter a <strong>30-day grace period</strong> and log you out.</li>
            </ol>
          </section>

          {/* Option 2: Manual Request for Non-Logged-in Users */}
          <section className="space-y-3 p-5 rounded-2xl border border-border bg-card">
            <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</span>
              Method 2: Manual Erasure Request (For Users Who Uninstalled or Cannot Log In)
            </h2>
            <p>
              If you have uninstalled the application or cannot access your account credentials, you may request manual deletion by contacting our privacy team:
            </p>
            <div className="p-4 rounded-xl border border-border/80 bg-muted/40 space-y-2">
              <div className="flex items-center gap-2 font-bold text-foreground text-xs sm:text-sm">
                <Mail className="w-4 h-4 text-primary" />
                <span>Email our Privacy Desk: <a href="mailto:support@mygrouptrip.in" className="text-primary hover:underline">support@mygrouptrip.in</a></span>
              </div>
              <p className="text-xs">
                Please send the email from your registered email address with the subject line <code>"Data Deletion Request - [Your Registered Phone/Email]"</code>. Our team will verify account ownership and process the deletion within 30 business days.
              </p>
            </div>
          </section>

          {/* Option 3: Revoking Third-Party OAuth Access */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              3. Revoking Google OAuth Permissions
            </h2>
            <p>
              If you signed in using Google Identity Services and wish to revoke MyGroupTrip’s token permissions independently:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Visit your Google Account Settings at <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">myaccount.google.com/connections</a>.</li>
              <li>Locate <strong>MyGroupTrip</strong> under third-party apps with account access.</li>
              <li>Click <strong>See details</strong> and select <strong>Delete all connections that you have with MyGroupTrip</strong>.</li>
            </ul>
          </section>

          {/* Section 4: Deletion Timeline & Data Retained */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              4. Deletion Timeline & Statutory Exceptions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Permanently Purged (After 30 Days)</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                  <li>Full profile credentials and encrypted password hash</li>
                  <li>Profile avatar, personal bio, and emergency contact details</li>
                  <li>Unsent and pending booking inquiries</li>
                  <li>Device identifiers and marketing attribution tags</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Statutorily Retained Records</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                  <li>Completed booking tax invoices and GST receipts (retained for statutory periods under applicable Indian tax laws)</li>
                  <li>Banking settlement audit trails for resolved financial transactions</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 5: Grievance Desk */}
          <section className="space-y-3 pt-4 border-t border-border">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              5. Questions or Verification Assistance
            </h2>
            <p>
              For further questions regarding our data retention practices or privacy terms, review our complete{" "}
              <Link href="/privacy-policy" className="text-primary hover:underline font-medium">
                Privacy Policy
              </Link>{" "}
              or email our Grievance Desk at <a href="mailto:support@mygrouptrip.in" className="text-primary hover:underline font-medium">support@mygrouptrip.in</a>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
