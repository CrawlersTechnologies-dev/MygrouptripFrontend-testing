import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { primaryFont, secondaryFont } from "./fonts";
import Providers from "./providers";
import NavbarControl, { PublicBottomNavControl } from "./navbar-control";
import FooterControl from "./footer-control";
import { isStagingBuild } from "@/lib/seo/stagingEnv";
import { SEO_CONFIG } from "@/lib/seo/seoConfig";

// The Vite entrypoint chain was:
//   main.jsx -> @/index.css
//   App.jsx  -> @/App.css, @/index.css (duplicate), @/styles/landing.css
// Effective order: index.css -> App.css -> landing.css.
// index.css in turn pulls in leaflet, styles/typography.css and
// styles/components.css. Next.js requires global CSS at the root layout,
// so the whole chain is owned here and the duplicate is dropped from App.jsx.
import "@/index.css";
import "@/App.css";
import "@/styles/landing.css";

/**
 * Preserves the Vite head's anti-flash dark mode, staging anti-indexing guard,
 * manifest, favicon sizes, Apple touch icon, PWA metadata, noscript content,
 * and PerformanceServerTiming suppressor. The Figma font families are now
 * self-hosted through fonts.ts, replacing the external font links/preconnects.
 */

const SITE_URL = "https://www.mygrouptrip.in";

const TITLE = "MyGroupTrip | Discover, Plan & Book Group Trips";

const DESCRIPTION =
  "MyGroupTrip is a group travel platform for discovering, planning, booking, and experiencing trips together. Explore verified trips from tour operators, create or join community trips, and use tools to plan and coordinate your journey with your group.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: SEO_CONFIG.keywords,
  authors: [{ name: "MyGroupTrip" }],
  robots: isStagingBuild()
    ? { index: false, follow: false, nocache: true }
    : {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/fav-48.png", sizes: "48x48", type: "image/png" },
      { url: "/fav-96.png", sizes: "96x96", type: "image/png" },
      { url: "/fav-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
  // NOTE: `appleWebApp` is deliberately NOT used. It always emits
  // apple-mobile-web-app-status-bar-style="default", which would take
  // precedence over the "black-translucent" declared in <head> and silently
  // regress the Vite app's PWA appearance. All Apple/PWA tags are declared
  // explicitly in <head> instead.
  openGraph: {
    type: "website",
    siteName: "MyGroupTrip",
    title: TITLE,
    description: DESCRIPTION,
    images: ["https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2"],
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["https://www.mygrouptrip.in/brand/favicon-squircle.png?v=2"],
  },
  other: {
    "google-site-verification": "llpo9q3A1dPASpAU275PKTmvPfaLwU2NWaTSVOpTHSQ",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4F46E5",
};

/**
 * Anti-flash dark mode. Must run synchronously BEFORE first paint, otherwise
 * light-mode users see a white flash before ThemeManager applies `.dark`.
 * Customer pages are always light (Option B); only /admin and the trip workspace
 * may go dark — keep this regex in step with allowsDarkMode() in ThemeManager.
 * Kept inline (not bundled) so it is never deferred behind a network request.
 */
const ANTI_FLASH_DARK_MODE = `(function(){try{var p=location.pathname;if(!(p.indexOf('/admin')===0||/^\\/(?:app|user)\\/trips\\/(?!new$)[^/]+$/.test(p)))return;var t=localStorage.getItem('theme');var isDark=t==='dark'||(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(isDark)document.documentElement.classList.add('dark');}catch(e){}})();`;

/**
 * Staging-only anti-indexing guard.
 *
 * The original inline script (which parsed the DOM and rewrote the robots meta
 * after load) has been REMOVED and replaced by two server-side mechanisms that
 * actually reach crawlers:
 *   - `isStagingBuild()` in the metadata below, evaluated at build time, fixes
 *     the robots meta tag in the HTML itself.
 *   - middleware.ts, evaluated per request, sets `X-Robots-Tag` when the Host
 *     header is a staging hostname.
 * See src/lib/seo/stagingEnv.ts for why both are needed.
 */

/** Suppresses the browser console noise Next.js triggers for PerformanceServerTiming. */
const PERF_TIMING_SUPPRESSOR = `window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault();}},true);`;

/**
 * Styles for the pre-hydration shell. Intentionally inline and ahead of the
 * stylesheet bundle: this markup paints before any CSS is fetched.
 */
const INITIAL_LOADER_CSS = `
.app-initial-loader{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;min-height:100dvh;background-color:#FFFFFF;color:#0F172A;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:16px;box-sizing:border-box;user-select:none;-webkit-user-select:none;}
html.dark .app-initial-loader{background-color:#0B1220;color:#F8FAFC;}
.app-loader-icon-wrap{position:relative;width:52px;height:52px;display:flex;align-items:center;justify-content:center;margin-bottom:18px;}
.app-loader-spinner{position:absolute;inset:-6px;border-radius:50%;border:3px solid rgba(255,97,58,0.18);border-top-color:#FF613A;animation:mgt-spin 0.9s cubic-bezier(0.4,0,0.2,1) infinite;}
html.dark .app-loader-spinner{border-color:rgba(255,97,58,0.22);border-top-color:#FF613A;}
.app-loader-logo{width:44px;height:44px;object-fit:contain;animation:mgt-pulse 2s ease-in-out infinite;}
.app-loader-title{font-size:16px;font-weight:700;letter-spacing:-0.02em;}
.app-loader-sub{margin-top:5px;font-size:12px;color:#64748B;font-weight:500;}
html.dark .app-loader-sub{color:#94A3B8;}
@keyframes mgt-spin{to{transform:rotate(360deg);}}
@keyframes mgt-pulse{0%,100%{transform:scale(1);opacity:1;}50%{transform:scale(0.96);opacity:0.88;}}
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: the anti-flash script below mutates
    // <html class> before React hydrates. That is intentional.
    <html
      lang="en"
      className={`${primaryFont.variable} ${secondaryFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: ANTI_FLASH_DARK_MODE }}
        />
        <style dangerouslySetInnerHTML={{ __html: INITIAL_LOADER_CSS }} />

        {/* PWA / Apple meta.
            Declared here rather than via `metadata.appleWebApp`, which cannot
            express black-translucent and would emit a competing
            status-bar-style="default". */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="MyGroupTrip" />
        <meta name="mobile-web-app-capable" content="yes" />

        {/* Fonts are imported above and self-hosted by next/font/local. */}

        <script
          dangerouslySetInnerHTML={{ __html: PERF_TIMING_SUPPRESSOR }}
        />
      </head>
      <body>
        <noscript>
          <h1>MyGroupTrip — Group Travel Platform</h1>
          <p>Please enable JavaScript to use the MyGroupTrip platform.</p>
        </noscript>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <Providers>
            <NavbarControl />
            {children}
            <FooterControl />
            <PublicBottomNavControl />
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
