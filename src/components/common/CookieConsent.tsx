"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  getConsentSettings,
  acceptAllConsent,
  rejectOptionalConsent,
  setConsentSettings,
} from "@/lib/consentManager";
import { X, ChevronDown, ChevronUp, Lock } from "lucide-react";

/**
 * iOS-style Toggle Switch
 * Adapts to Light and Dark modes.
 * Coral when active (#FF5A5F), slate-300 (light) or slate-600 (dark) when inactive.
 */
function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange?: (val: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (!disabled && onChange) {
          onChange(!checked);
        }
      }}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-hidden ${checked
        ? "bg-[#FF5A5F]"
        : "bg-slate-300 dark:bg-slate-600"
        } ${disabled ? "opacity-90 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-5" : "translate-x-0.5"
          }`}
      />
    </button>
  );
}

export default function CookieConsent() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [hasOpenDialog, setHasOpenDialog] = useState(false);

  // Granular preference state
  const [performanceEnabled, setPerformanceEnabled] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  // Collapsible info accordions
  const [openInfo, setOpenInfo] = useState<Record<string, boolean>>({});

  const toggleInfo = (key: string) => {
    setOpenInfo((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Do not cover login, wishlist or other dialog controls with a second overlay.
  useEffect(() => {
    const update = () => setHasOpenDialog(Boolean(document.querySelector('[role="dialog"][data-state="open"], [role="dialog"][aria-modal="true"]')));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "aria-modal"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setMounted(true);
    const settings = getConsentSettings();
    if (!settings.hasChosen) {
      setVisible(true);
      setPerformanceEnabled(settings.analytics);
      setMarketingEnabled(settings.marketing);
    }

    // Allow any page or footer link to re-open the preferences modal at any time
    const handleOpenPreferences = () => {
      const current = getConsentSettings();
      setPerformanceEnabled(current.analytics);
      setMarketingEnabled(current.marketing);
      setVisible(true);
      setShowPreferences(true);
    };

    window.addEventListener("open-cookie-preferences", handleOpenPreferences);
    return () => {
      window.removeEventListener("open-cookie-preferences", handleOpenPreferences);
    };
  }, []);

  if (!mounted || !visible) return null;

  // Actions
  const handleAllowOptional = () => {
    acceptAllConsent();
    setPerformanceEnabled(true);
    setMarketingEnabled(true);
    setVisible(false);
    setShowPreferences(false);
  };

  const handleRejectOptional = () => {
    rejectOptionalConsent();
    setPerformanceEnabled(false);
    setMarketingEnabled(false);
    setVisible(false);
    setShowPreferences(false);
  };

  const handleSavePreferences = () => {
    setConsentSettings({
      analytics: performanceEnabled,
      marketing: marketingEnabled,
      preferences: true,
      hasChosen: true,
    });
    setVisible(false);
    setShowPreferences(false);
  };

  const allOptionalEnabled = performanceEnabled && marketingEnabled;

  const handleToggleAllOptional = (enabled: boolean) => {
    setPerformanceEnabled(enabled);
    setMarketingEnabled(enabled);
  };

  return (
    <>
      {/* ============================================================ */}
      {/* 1. FLOATING BOTTOM-LEFT COOKIE BANNER (Initial Card)         */}
      {/* ============================================================ */}
      {!showPreferences && !hasOpenDialog && (
        <aside
          aria-label="Cookies on MyGroupTrip"
          className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-4 right-4 sm:right-auto sm:bottom-6 sm:left-6 z-[9999] pointer-events-auto max-h-[60vh] overflow-y-auto rounded-2xl"
        >
          <div className="w-full sm:w-[410px] p-5 sm:p-6 bg-white dark:bg-[#1E232B] rounded-2xl shadow-[0_16px_50px_rgba(0,0,0,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] border border-slate-200/90 dark:border-slate-800 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
            {/* Header */}
            <div className="flex items-center gap-2.5">
              <span className="text-2xl select-none" role="img" aria-label="Cookie">
                🍪
              </span>
              <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Cookies on MyGroupTrip
              </h3>
            </div>

            {/* Description */}
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2.5">
              We use cookies and similar technologies to improve your experience, personalize
              content, and measure platform performance. Click &lsquo;Accept&rsquo; to agree,
              or manage your settings.
            </p>

            {/* Actions: Manage settings on left, ACCEPT on right */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-1">
              <button
                type="button"
                onClick={() => setShowPreferences(true)}
                className="text-xs sm:text-sm font-semibold text-[#FF5A5F] hover:text-[#E04B50] hover:underline cursor-pointer transition-colors"
              >
                Manage settings
              </button>

              <button type="button" onClick={handleRejectOptional} className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer">
                Reject optional
              </button>

              <button
                type="button"
                onClick={handleAllowOptional}
                className="px-7 py-2 rounded-full border-2 border-[#FF5A5F] text-[#FF5A5F] hover:bg-[#FF5A5F] hover:text-white font-bold text-xs uppercase tracking-wider transition-all duration-150 active:scale-95 cursor-pointer shadow-xs"
              >
                ACCEPT
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ============================================================ */}
      {/* 2. "YOUR PRIVACY" MODAL DIALOG (Manage Preferences)          */}
      {/* ============================================================ */}
      {showPreferences && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-privacy-modal-title"
          className="fixed inset-0 z-[10000] bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
        >
          <div className="w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1E232B] text-slate-900 dark:text-slate-100 shadow-2xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 scroll-thin relative transition-colors duration-200">
            {/* Top Close Button */}
            <button
              type="button"
              onClick={() => setShowPreferences(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
              aria-label="Close privacy preferences modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Heading */}
            <h2
              id="cookie-privacy-modal-title"
              className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-white pr-8"
            >
              Your Privacy
            </h2>

            {/* Intro Text */}
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-3 space-y-2">
              <p>
                MyGroupTrip uses cookies and similar technologies to operate the platform,
                keep it secure, understand how our services are used, and improve your experience.
              </p>
              <p>
                You can choose which optional cookies you allow. Essential cookies and similar
                technologies required for core platform functionality and security cannot be
                disabled through these settings.
              </p>
              <p>
                You can change your preferences at any time.
              </p>
              <p>
                For more information about how MyGroupTrip handles your information, please read
                our{" "}
                <Link
                  href="/privacy-policy"
                  className="text-[#FF5A5F] hover:underline font-semibold"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>

            {/* Subtle Divider */}
            <div className="border-t border-slate-200 dark:border-white/10 my-5" />

            {/* Cookie Categories List */}
            <div className="space-y-5">
              {/* Category 1: Essential Services */}
              <div className="flex items-start gap-3.5">
                <div className="pt-0.5 shrink-0">
                  <ToggleSwitch
                    checked={true}
                    disabled={true}
                    ariaLabel="Essential Services always required"
                  />
                </div>
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      Essential Services
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-md">
                      <Lock className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                      Always required
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    These technologies are necessary for MyGroupTrip to operate securely and
                    provide core functionality. They may be used for authentication, session
                    management, security, fraud prevention, and other essential platform functions.
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] italic">
                    Because these services are necessary for the platform to work, they cannot be
                    disabled through cookie preferences.
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleInfo("service")}
                      className="text-[#FF5A5F] hover:underline text-xs inline-flex items-center gap-1 font-medium cursor-pointer pt-0.5"
                    >
                      <span>More Information</span>
                      {openInfo.service ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openInfo.service && (
                      <div className="mt-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-[11px] text-slate-600 dark:text-slate-300 space-y-1 border border-slate-200/80 dark:border-white/5">
                        <p>• User authentication &amp; encrypted session tokens.</p>
                        <p>• 10-minute temporary seat-hold reservation locks.</p>
                        <p>• Payment gateway callback idempotency tokens &amp; CSRF protection.</p>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                    <strong>Purpose:</strong> Platform Functionality &amp; Security
                  </div>
                </div>
              </div>

              {/* Category 2: Performance & Analytics */}
              <div className="flex items-start gap-3.5">
                <div className="pt-0.5 shrink-0">
                  <ToggleSwitch
                    checked={performanceEnabled}
                    onChange={setPerformanceEnabled}
                    ariaLabel="Toggle performance and analytics cookies"
                  />
                </div>
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      Performance &amp; Analytics
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-md">
                      Optional
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    These technologies help us understand how people use MyGroupTrip, including
                    which pages and features are used and whether technical or performance problems
                    occur.
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    This information helps us measure performance, diagnose issues, and improve the
                    platform.
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] italic">
                    If you disable this category, MyGroupTrip will not use optional analytics
                    technologies covered by this preference.
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleInfo("perf")}
                      className="text-[#FF5A5F] hover:underline text-xs inline-flex items-center gap-1 font-medium cursor-pointer pt-0.5"
                    >
                      <span>More Information</span>
                      {openInfo.perf ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openInfo.perf && (
                      <div className="mt-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-[11px] text-slate-600 dark:text-slate-300 space-y-1 border border-slate-200/80 dark:border-white/5">
                        <p>• Anonymous first-party page view &amp; journey analytics.</p>
                        <p>• Frontend error tracking and diagnostic load times.</p>
                        <p>• Responsive device &amp; navigation telemetry.</p>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                    <strong>Purpose:</strong> Analytics, Performance &amp; Diagnostics
                  </div>
                </div>
              </div>

              {/* Category 3: Personalization & Marketing */}
              <div className="flex items-start gap-3.5">
                <div className="pt-0.5 shrink-0">
                  <ToggleSwitch
                    checked={marketingEnabled}
                    onChange={setMarketingEnabled}
                    ariaLabel="Toggle personalization and marketing cookies"
                  />
                </div>
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      Personalization &amp; Marketing
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-md">
                      Optional
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    These technologies may be used to understand the effectiveness of marketing
                    campaigns, measure referrals or attribution, and provide more relevant
                    promotional experiences where such functionality is used by MyGroupTrip.
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] italic">
                    If you disable this category, optional marketing and advertising technologies
                    covered by this preference will not be used.
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleInfo("marketing")}
                      className="text-[#FF5A5F] hover:underline text-xs inline-flex items-center gap-1 font-medium cursor-pointer pt-0.5"
                    >
                      <span>More Information</span>
                      {openInfo.marketing ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {openInfo.marketing && (
                      <div className="mt-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-[11px] text-slate-600 dark:text-slate-300 space-y-1 border border-slate-200/80 dark:border-white/5">
                        <p>• Campaign referral &amp; operator affiliate attribution.</p>
                        <p>• Seasonal group departure recommendations.</p>
                        <p>• Community trip invite attribution.</p>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                    <strong>Purpose:</strong> Marketing, Attribution &amp; Personalization
                  </div>
                </div>
              </div>

              {/* Category 4: Master Switch (Allow all optional cookies) */}
              <div className="flex items-start gap-3.5 pt-3 border-t border-slate-200 dark:border-white/10">
                <div className="pt-0.5 shrink-0">
                  <ToggleSwitch
                    checked={allOptionalEnabled}
                    onChange={handleToggleAllOptional}
                    ariaLabel="Allow all optional cookies"
                  />
                </div>
                <div className="flex-1 space-y-1 text-xs">
                  <div className="font-bold text-slate-900 dark:text-white text-sm">
                    Allow all optional cookies
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Use this setting to allow or disable all optional cookies and similar
                    technologies. Essential services required for MyGroupTrip to function securely
                    will remain enabled.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Divider */}
            <div className="border-t border-slate-200 dark:border-white/10 my-6" />

            {/* Modal Footer Actions: [Reject Optional] [Save Preferences] [Allow Optional] */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleRejectOptional}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs tracking-wide transition-all duration-150 active:scale-95 cursor-pointer text-center"
              >
                Reject Optional
              </button>

              <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-full border-2 border-[#FF5A5F] text-[#FF5A5F] hover:bg-[#FF5A5F]/10 font-bold text-xs tracking-wide transition-all duration-150 active:scale-95 cursor-pointer text-center"
                >
                  Save Preferences
                </button>

                <button
                  type="button"
                  onClick={handleAllowOptional}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#FF5A5F] hover:bg-[#E04B50] text-white font-bold text-xs tracking-wide transition-all duration-150 active:scale-95 shadow-md cursor-pointer text-center"
                >
                  Allow Optional
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
