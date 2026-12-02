# MyGroupTrip typography

Source: [Figma typography](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2034-1193).

## Fonts

- Plus Jakarta Sans: primary/core UI. Google Fonts variable TTF, locally bundled with OFL license.
- DM Sans: secondary/dense information. Google Fonts variable TTF, locally bundled with OFL license; optical-size axis fixed at 14 to match Figma.
- Articullare: licensed accent webfont **not supplied**. Its classes fall back to Plus Jakarta Sans when Articullare is unavailable on the device. Do not treat the fallback as an approved visual match.

Font imports: src/app/fonts.ts. Primary font is preloaded; secondary loads when used. No external font stylesheet or build-time download is required.

## Classes

- `display-xl`: Display XL, primary family. Mobile 44/52, tablet 56/64, desktop 64/72 px; weight 700 (emphasized 800).
- `display-lg`: Display L, primary family. Mobile 40/48, tablet 48/56, desktop 56/64 px; weight 700 (emphasized 800).
- `display-md`: Display M, primary family. Mobile 34/42, tablet 40/48, desktop 48/56 px; weight 700 (emphasized 800).
- `heading-h1`: Heading H1, primary family. Mobile 32/40, tablet 36/44, desktop 40/48 px; weight 700 (emphasized 800).
- `heading-h2`: Heading H2, primary family. Mobile 26/34, tablet 28/36, desktop 32/40 px; weight 700 (emphasized 800).
- `heading-h3`: Heading H3, primary family. Mobile 22/30, tablet 22/30, desktop 24/32 px; weight 700 (emphasized 800).
- `heading-h4`: Heading H4, primary family. Mobile 18/26, tablet 20/28, desktop 20/28 px; weight 600 (emphasized 700).
- `body-lg`: Body Large, primary family. Mobile 16/24, tablet 18/28, desktop 18/28 px; weight 400 (emphasized 500).
- `body-md`: Body Medium, primary family. Mobile 16/24, tablet 16/24, desktop 16/24 px; weight 400 (emphasized 500).
- `body-sm`: Body Small, primary family. Mobile 14/20, tablet 14/20, desktop 14/20 px; weight 400 (emphasized 500).
- `label-lg`: Label Large, primary family. Mobile 16/24, tablet 16/24, desktop 16/24 px; weight 600 (emphasized 700).
- `label-md`: Label Medium, primary family. Mobile 14/20, tablet 14/20, desktop 14/20 px; weight 600 (emphasized 700).
- `label-sm`: Label Small, primary family. Mobile 12/16, tablet 12/16, desktop 12/16 px; weight 600 (emphasized 700).
- `caption`: Caption, primary family. Mobile 12/16, tablet 12/16, desktop 12/16 px; weight 500 (emphasized 600).
- `secondary-body`: Secondary Body, secondary family. Mobile 16/24, tablet 16/24, desktop 16/24 px; weight 400 (emphasized 500).
- `secondary-body-sm`: Secondary Body Small, secondary family. Mobile 14/20, tablet 14/20, desktop 14/20 px; weight 400 (emphasized 500).
- `secondary-label`: Secondary Label, secondary family. Mobile 14/20, tablet 14/20, desktop 14/20 px; weight 600 (emphasized 700).
- `secondary-caption`: Secondary Caption, secondary family. Mobile 12/16, tablet 12/16, desktop 12/16 px; weight 500 (emphasized 600).
- `stylized-display`: Stylized Display, stylized family. Mobile 34/42, tablet 40/48, desktop 48/56 px; weight 400 (emphasized 400).
- `stylized-heading`: Stylized Heading, stylized family. Mobile 26/34, tablet 28/36, desktop 32/40 px; weight 400 (emphasized 400).
- `stylized-accent`: Stylized Accent, stylized family. Mobile 22/30, tablet 22/30, desktop 24/32 px; weight 400 (emphasized 400).

Use `type-emphasized` alongside a role class. Use `font-primary`, `font-secondary`, or `font-stylized` when selecting only a family; legacy `font-brand`, `font-display`, and `font-sans` map to primary.

Breakpoints: mobile <768px; tablet 768–1279px; desktop >=1280px. Sizes use rem so browser font preferences and zoom remain available. Choose semantic HTML independently from the visual class.

The Figma login cards use `MGT/Standard/Heading/H3` (24/32px on all devices), not the responsive H3 scale. Keep the same `heading-h3` class and add `data-type-scale="standard"` to opt into the shared standard H3 tokens. Other H3 instances retain their responsive values.

## Compatibility and scope

- `body` aliases Body Medium; `body-xl` and `subtitle` alias Body Large.
- Existing H1–H4 classes now follow the Figma scale.
- H5/H6 remain compatibility helpers, mapped to Label Large/Small; Figma does not define additional H5/H6 styles.
- Existing color behavior is preserved. No color tokens, button heights, or page layouts changed.
- Page-specific arbitrary Tailwind text sizes were not blanket-replaced. Apply the shared role classes as those screens are individually migrated.

## Review and verification

Development-only preview: /typography-preview. It is noindexed and returns 404 in production.

Change sample text, toggle emphasized weights, and resize to 375/767/768/1279/1280/1440px. Articullare samples are explicitly marked as pending.

Focused tests: `npx playwright test e2e/04-brand-color-system.spec.ts e2e/typography-system.spec.ts`.
Typecheck: `npm run lint`. Production build: `npm run build`.
