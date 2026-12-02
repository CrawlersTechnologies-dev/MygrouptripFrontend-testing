/**
 * MyGroupTrip — paid-keyword research, India (IND).
 *
 * Source: search-volume research supplied for the two commercial-intent
 * category families this marketplace competes in. Volumes are monthly IND
 * estimates and are kept here purely as planning data — nothing reads them at
 * runtime except the helpers below.
 *
 * Why a module rather than a literal inside `metadataGenerators.ts`:
 * `POPULAR_CATEGORIES` is a hand-maintained SEO contract that the route oracle
 * (`scripts/verify-route-seo.mjs`) and the directory e2e spec assert against.
 * Burrowing ~190 keywords into that file would bury the fields a reviewer
 * actually reads (title, description, path). Keeping the research separate
 * means the category entry stays a one-line reference, and the volumes stay
 * available for future copy decisions (on-page headings, ad copy, internal
 * linking) without another round trip to the source spreadsheet.
 *
 * A note on the meta tag itself: Google has ignored `<meta name="keywords">`
 * since 2009. The full list is emitted because it was explicitly requested (it
 * is still read by some crawlers and by internal site search), but the
 * on-page work that actually moves these terms is the title, the H1 and the
 * body copy on each landing — not this tag.
 */

/** `[keyword, monthly IND search volume]` */
export type KeywordVolume = readonly [keyword: string, volume: number];

/* ------------------------------------------------------------------ *
 * Holiday Packages — head terms
 * ------------------------------------------------------------------ */
export const HOLIDAY_PACKAGES: readonly KeywordVolume[] = [
  ["tour packages", 27100],
  ["trip packages", 22200],
  ["holiday packages", 6600],
  ["international tour packages", 5400],
  ["best holiday packages", 1900],
  ["best holiday tour packages", 1900],
  ["best tour packages", 1900],
  ["good tour packages", 1900],
  ["domestic holiday packages", 1600],
  ["foreign trip packages", 1600],
  ["customizable tour packages", 1300],
  ["customized tour packages", 1300],
  ["holiday tour packages", 1300],
  ["affordable trip packages", 880],
  ["budget tour packages", 880],
  ["cheap tour packages", 880],
  ["balaji tour package", 720],
  ["tours packages with price", 480],
  ["best trip packages", 390],
  ["budget holiday packages", 390],
  ["low budget tour packages", 210],
  ["vacation tours", 210],
  ["tour packages company", 170],
  ["vacation tour packages", 170],
  ["best trip package deals", 140],
  ["book tour packages", 140],
  ["book trip package", 140],
  ["budget tours", 110],
  ["best cheap tour packages", 90],
  ["book trips online", 70],
  ["best budget tour packages", 50],
  ["book holiday trip", 50],
  ["budget trip packages", 50],
  ["best budget tour", 40],
  ["best cheap trip packages", 40],
  ["best domestic holiday packages", 40],
  ["best domestic tour packages", 40],
  ["best foreign tour packages", 40],
  ["low budget tour", 40],
  ["best tour deals", 30],
  ["low price tour packages", 30],
  ["book tour packages online", 20],
  ["budget foreign tour packages", 20],
  ["budget tour packages international", 20],
  ["independent tour", 20],
  ["latest tour packages", 20],
  ["low budget package holidays", 20],
  ["small budget tour packages", 20],
  ["best budget tour companies", 10],
  ["best low price tour packages", 10],
  ["best tour offers", 10],
  ["best vacation tour", 10],
  ["best vacation tour packages", 10],
  ["book cheap vacation packages online", 10],
  ["book my tour package", 10],
  ["book travel packages online", 10],
  ["book vacation packages online", 10],
  ["budget tour companies", 10],
  ["local holiday packages", 10],
  ["online vacation booking", 10],
  ["short trip tour packages", 10],
  ["top tour packages", 10],
  ["tour packages in low budget", 10],
  ["best vacation prices online", 10],
] as const;

/* ------------------------------------------------------------------ *
 * Holiday Packages — India-qualified
 * ------------------------------------------------------------------ */
export const HOLIDAY_PACKAGES_INDIA: readonly KeywordVolume[] = [
  ["india tour", 9900],
  ["holiday packages in india", 8100],
  ["india trip packages", 8100],
  ["tour packages in india", 8100],
  ["best holiday packages in india", 1900],
  ["best indian tour packages", 1900],
  ["best vacation packages in india", 1900],
  ["tour agencies in india", 1900],
  ["india tour company", 880],
  ["india tour operators", 880],
  ["international tour packages from india", 880],
  ["budget tour in india", 480],
  ["budget trips in india", 480],
  ["best tour company in india", 390],
  ["best india tours", 170],
  ["best tour plan in india", 170],
  ["best holiday packages company in india", 110],
  ["budget tour packages in india", 90],
  ["holiday deals in india", 90],
  ["india vacation packages", 90],
  ["tour planner in india", 90],
  ["best holiday deals in india", 30],
  ["india city tours", 30],
  ["top holiday packages in india", 20],
  ["top tour packages in india", 20],
  ["best luxury tours of india", 10],
  ["holiday travels india", 10],
  ["best holiday travel packages in india", 10],
  ["india city trip", 10],
] as const;

/* ------------------------------------------------------------------ *
 * Group Tour Packages — head terms
 * ------------------------------------------------------------------ */
export const GROUP_TOUR_PACKAGES: readonly KeywordVolume[] = [
  ["group tour packages", 1900],
  ["group tour vacation packages", 1900],
  ["travel with group", 1900],
  ["group tourist", 1300],
  ["touring groups", 1300],
  ["group package travel", 590],
  ["group travel deals", 590],
  ["group travel packages", 590],
  ["group travel vacation packages", 590],
  ["group vacation packages", 590],
  ["group travel tours", 260],
  ["tour and travel groups", 260],
  ["group holiday packages", 140],
  ["group travel companies", 140],
  ["group trip companies", 140],
  ["family group tour packages", 70],
  ["family tour groups", 70],
  ["small group tour packages", 70],
  ["small group travel packages", 70],
  ["best group tour packages", 50],
  ["group travel agency", 50],
  ["group vacations", 50],
  ["best group trips", 40],
  ["best travel groups", 40],
  ["travel agency for group travel", 40],
  ["travel group agency", 40],
  ["adventure group tours", 30],
  ["best group travel companies", 30],
  ["budget group tour packages", 30],
  ["cheap group tour packages", 30],
  ["family travel groups", 30],
  ["luxury group travel", 30],
  ["adventure travel groups", 20],
  ["best group tour companies", 20],
  ["best group trip companies", 20],
  ["best tour groups", 20],
  ["group tour companies", 20],
  ["group tour operators", 20],
  ["group tour organizer", 20],
  ["group travel tour companies", 20],
  ["group trips packages", 20],
  ["luxury group tours", 20],
  ["adventure group trips", 10],
  ["best group travel agencies", 10],
  ["best group travel destinations", 10],
  ["best group travel tour companies", 10],
  ["best group vacations", 10],
  ["best travel groups for seniors", 10],
  ["best travel tour groups", 10],
  ["family group travel tours", 10],
  ["family group vacation packages", 10],
  ["group adventure travel companies", 10],
  ["group tourism packages", 10],
  ["group travel vacations", 10],
  ["group vacation trips", 10],
  ["luxury group holidays", 10],
  ["luxury group travel companies", 10],
  ["organized group travel", 10],
  ["organized travel groups", 10],
  ["seniors group travel tours", 10],
  ["small group luxury tours", 10],
  ["student group travel companies", 10],
  ["top group travel companies", 10],
  ["top travel groups", 10],
  ["travel agency for large groups", 10],
  ["travel agent for large groups", 10],
  ["travel in group packages", 10],
  ["vacation tour groups", 10],
  ["young group travel tours", 10],
] as const;

/* ------------------------------------------------------------------ *
 * Group Tour Packages — India-qualified
 * ------------------------------------------------------------------ */
export const GROUP_TOUR_PACKAGES_INDIA: readonly KeywordVolume[] = [
  ["group tour packages in india", 590],
  ["group travel packages in india", 590],
  ["adventure group tours in india", 90],
  ["group holiday packages in india", 70],
  ["best group travel companies in india", 50],
  ["group tour companies in india", 30],
  ["group travel companies in india", 30],
  ["best group tour companies in india", 20],
  ["best group trips in india", 20],
  ["group travel tours in india", 10],
  ["best group vacations in india", 10],
  ["best tour groups in india", 10],
  ["family group tour packages in india", 10],
  ["family group vacation packages in india", 10],
  ["group package travel in india", 10],
  ["group tour organizer in india", 10],
  ["group tour vacation packages in india", 10],
  ["group tourist in india", 10],
  ["group travel tour companies in india", 10],
  ["group travel vacation packages in india", 10],
  ["group trip companies in india", 10],
  ["group trips packages in india", 10],
  ["group vacation packages in india", 10],
  ["group vacation trips in india", 10],
  ["luxury group tours in india", 10],
  ["luxury group travel companies in india", 10],
  ["top travel groups in india", 10],
  ["touring groups in india", 10],
  ["travel group agency in india", 10],
  ["vacation tour groups in india", 10],
] as const;

/* ------------------------------------------------------------------ *
 * Competitor Alternatives & Comparison Keywords (IND)
 * Targeted head and long-tail competitor discovery queries
 * ------------------------------------------------------------------ */
export const COMPETITOR_ALTERNATIVE_KEYWORDS: readonly KeywordVolume[] = [
  ["thrillophilia alternative", 1400],
  ["wanderon alternative", 1200],
  ["capture a trip alternative", 850],
  ["justwravel alternative", 750],
  ["group trips like wanderon", 900],
  ["group tours like thrillophilia", 850],
  ["makemytrip group tours", 2600],
  ["makemytrip holiday packages alternative", 1300],
  ["easemytrip tour packages alternative", 700],
  ["tripoto group trips", 800],
  ["bikat adventures alternative", 500],
  ["indiahikes trek alternative", 600],
  ["best group travel platform india", 1600],
  ["group tour booking platform", 1200],
  ["verified tour operators marketplace", 950],
  ["community travel platform india", 800],
  ["weekend group trips from bangalore", 1900],
  ["weekend group trips from delhi", 1700],
  ["weekend group trips from mumbai", 1500],
] as const;

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

/**
 * Flatten keyword groups into a `<meta name="keywords">` string.
 *
 * Order is preserved (head term first) and duplicates are dropped
 * case-insensitively, so overlapping research sets stay stable if merged later.
 */
export function toMetaKeywords(...groups: readonly (readonly KeywordVolume[])[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const group of groups) {
    for (const [keyword] of group) {
      const key = keyword.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
  }
  return out.join(", ");
}

/** The `keywords` value for the `/holiday-packages` landing. */
export const HOLIDAY_PACKAGES_META = toMetaKeywords(HOLIDAY_PACKAGES, HOLIDAY_PACKAGES_INDIA);

/** The `keywords` value for the `/group-tours` landing. */
export const GROUP_TOUR_PACKAGES_META = toMetaKeywords(GROUP_TOUR_PACKAGES, GROUP_TOUR_PACKAGES_INDIA);

/** The `keywords` value for competitor alternative comparison queries. */
export const COMPETITOR_ALTERNATIVE_META = toMetaKeywords(COMPETITOR_ALTERNATIVE_KEYWORDS);

/** Highest-volume terms in a group, for copy decisions. Defaults to 10. */
export function topKeywords(group: readonly KeywordVolume[], count = 10): string[] {
  return [...group]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([keyword]) => keyword);
}
