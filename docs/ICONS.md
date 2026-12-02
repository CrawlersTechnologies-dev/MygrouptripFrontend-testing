# MGT icons

Use Material UI **Outlined** icons for standard interface actions. The login is the first migrated area; this is not a global replacement of every existing icon.

```tsx
import { MgtIcon } from '@/components/ui/mgt-icon';

<Button variant="ghost" size="icon" aria-label="Close">
  <MgtIcon name="close" size={18} />
</Button>
```

`MgtIcon` adds the shared `mgt-icon` class. Colour inherits the surrounding MGT semantic token, including light/dark and error states. Do not pass MUI palette colours such as `primary` or `error`: those are not the MGT palette. Icon size is explicit and independent of typography or legacy button SVG utilities.

The login uses `close` (18px), `phone` / `email` (16px), `visibility` / `visibility-off` (17px), `refresh` (14px) and `chevron-down` (12px). The shared default is 20px; supported sizes are 12, 14, 16, 17, 18, 20 and 24px. Use the same size across themes and breakpoints unless the design specifies otherwise.

Decorative icons are hidden from assistive technology and never focusable. Label the containing button. For a standalone meaningful icon, pass `titleAccess`; this exposes an image role and title instead. Status or meaning must not rely on colour alone.

Keep custom SVGs for brand/provider marks and unique Figma geometry. The exact Figma `FieldError` icon remains a custom SVG mask and keeps the MGT error token; MGT branding and the real Google credential button stay unchanged. Old source SVG assets are retained, not deleted. New custom assets should use a descriptive name, correct viewBox and `currentColor` when themeable; avoid fixed light-mode colours for functional icons.

Add standard icons to `src/components/ui/mgt-icon.tsx` using individual package imports, not the `@mui/icons-material` barrel. [MUI recommends path imports](https://mui.com/material-ui/guides/minimizing-bundle-size/) to avoid loading the complete icon index during development.

The root layout uses the [official Next App Router style cache](https://mui.com/material-ui/integrations/nextjs/) with `enableCssLayer: true`. It collects MUI styles during rendering, keeping MGT CSS in control. No MUI theme, CssBaseline, font, input or button component is installed in place of the existing design system.

Run `node --test tests/mgt-icon-system.test.mjs tests/mgt-input-system.test.mjs` and `npx playwright test e2e/auth-icons.spec.ts e2e/figma-auth.spec.ts` for icon size, accessibility, theme and auth-flow regressions. API calls are mocked; no real SMS or account is created.

Partner marketing uses the shared outlined `business`, `campaign`, `groups`, `dashboard`, `trending-up`, `rupee`, `calendar`, `chat`, `verified-user`, `explore`, `check` and `arrow-right` symbols. Decorative imagery and sample portraits remain separate bitmap assets.
