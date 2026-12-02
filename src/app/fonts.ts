import localFont from "next/font/local";

// Official Google Fonts variable files, bundled locally with their OFL licenses.
// No browser or build-time dependency on an external font stylesheet.
export const primaryFont = localFont({
  src: "./fonts/PlusJakartaSans-Variable.ttf",
  variable: "--font-plus-jakarta-sans",
  weight: "200 800",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const secondaryFont = localFont({
  src: "./fonts/DMSans-Variable.ttf",
  variable: "--font-dm-sans",
  weight: "100 1000",
  style: "normal",
  display: "swap",
  preload: false,
  fallback: ["Arial", "sans-serif"],
});
