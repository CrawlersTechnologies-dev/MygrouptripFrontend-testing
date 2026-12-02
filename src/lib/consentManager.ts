/**
 * MyGroupTrip — Global Consent Manager
 *
 * Implements privacy-preserving consent management using secure cookies and in-memory state.
 * Never stores mgt_consent_settings in localStorage to uphold strict storage hygiene.
 */

export interface ConsentSettings {
  necessary: boolean;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  hasChosen: boolean;
  timestamp?: number;
}

const STORAGE_KEY = "mgt_consent_settings";
const COOKIE_KEY = "mgt_cookie_consent";

function writeConsentCookie(value: string): void {
  if (typeof document !== "undefined") {
    // 1-year persistence across sessions
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
  }
}

function readConsentCookie(): Partial<ConsentSettings> | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_KEY}=`));
  if (!match) return null;
  try {
    const raw = decodeURIComponent(match.split("=")[1] || "");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const DEFAULT_CONSENT: ConsentSettings = {
  necessary: true,
  preferences: true,
  analytics: false,
  marketing: false,
  hasChosen: false,
};
let inMemoryConsent: ConsentSettings = { ...DEFAULT_CONSENT };

export function getConsentSettings(): ConsentSettings {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch { }

    const saved = readConsentCookie();
    if (saved) {
      inMemoryConsent = {
        necessary: true,
        preferences: saved.preferences ?? true,
        analytics: saved.analytics === true,
        marketing: saved.marketing === true,
        hasChosen: true,
        timestamp: saved.timestamp,
      };
    } else {
      inMemoryConsent = { ...DEFAULT_CONSENT };
    }
  }
  return inMemoryConsent;
}

export function setConsentSettings(settings: Partial<ConsentSettings>): ConsentSettings {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch { }
  }

  inMemoryConsent = {
    necessary: true,
    preferences: settings.preferences ?? inMemoryConsent.preferences,
    analytics: settings.analytics ?? inMemoryConsent.analytics,
    marketing: settings.marketing ?? inMemoryConsent.marketing,
    hasChosen: true,
    timestamp: Date.now(),
  };

  writeConsentCookie(JSON.stringify({
    analytics: inMemoryConsent.analytics,
    marketing: inMemoryConsent.marketing,
    preferences: inMemoryConsent.preferences,
    timestamp: inMemoryConsent.timestamp,
  }));

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("mgt_consent_changed", { detail: inMemoryConsent }));
  }

  // If analytics was rejected, purge optional tracking keys from local storage
  if (!inMemoryConsent.analytics) {
    try {
      localStorage.removeItem("mgt_anonymous_id");
      localStorage.removeItem("mgt_first_touch");
      localStorage.removeItem("mgt_last_touch");
    } catch { }
  }

  return inMemoryConsent;
}

export function acceptAllConsent(): ConsentSettings {
  return setConsentSettings({
    preferences: true,
    analytics: true,
    marketing: true,
    hasChosen: true,
  });
}

export function rejectOptionalConsent(): ConsentSettings {
  return setConsentSettings({
    preferences: true,
    analytics: false,
    marketing: false,
    hasChosen: true,
  });
}

export function hasAnalyticsConsent(): boolean {
  // Read persisted consent synchronously before any tracker effect can run.
  const settings = getConsentSettings();
  return settings.hasChosen && settings.analytics;
}
