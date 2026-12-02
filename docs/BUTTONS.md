# MyGroupTrip button system

Use the shared `Button` from `@/components/ui/button`. Its shape, sizing and light-mode color pairs come from the [original Figma Buttons page](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2029-5). The originals are untouched. The [Documentation — Review Copy](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2112-2) contains contrast proposals only; the user explicitly chose the original Buttons colors and white primary labels instead.

## Primary colors

| State | Background | Label |
| --- | --- | --- |
| Default | `#FF613A` | `#FFFFFF` |
| Hover | `#F45A34` | `#FFFFFF` |
| Pressed | `#E9502D` | `#FFFFFF` |
| Disabled | Default variant colors at 38% layer opacity | Same variant foreground |
| Loading | Default active colors, no fading | Same active foreground |

The coral backgrounds and white labels match the original Buttons specimens in both light and dark themes. Their contrast is approximately 2.99:1, 3.30:1 and 3.72:1, below the 4.5:1 ordinary-text threshold. This is an explicit design-fidelity choice, not a claim of WCAG compliance. Do not substitute the proposed dark labels without a new design decision.

Other light-mode Button specimens are preserved: secondary is white with a charcoal border, soft is peach with coral text, link/ghost use charcoal default text and coral hover text, outline uses the original gray border, and destructive uses pale red with red text. Some coral states and the faint outline border also miss contrast guidance. Where Figma supplies no pressed state, ghost/outline retain the last specified interactive state; destructive retains its specified pair.

`src/styles/colors.css` owns semantic tokens. Use `--color-action-primary`, `--color-action-primary-hover`, `--color-action-primary-pressed` and their explicit `*-foreground` tokens, not the generic `--primary` token. Generic brand/link text remains darker in light mode. The Buttons hover background `#F45A34` takes precedence over the different original documentation token `#FF856C` for this code action role.

## Usage and class names

```tsx
import { Button } from "@/components/ui/button";
import { ArrowRight, Plus } from "lucide-react";

<Button onClick={joinTrip}>Join trip</Button>
<Button variant="secondary">Explore trips</Button>
<Button variant="soft">Find travelers</Button>
<Button variant="outline" size="sm">Filters</Button>
<Button size="lg" fullWidth>Continue to booking <ArrowRight aria-hidden="true" /></Button>
<Button size="icon" aria-label="Create trip"><Plus aria-hidden="true" /></Button>
<Button loading={booking} loadingText="Booking…">Book now</Button>
<Button asChild variant="link"><a href="/trips">View trips</a></Button>
```

Variants: `default`/`primary`, `secondary`, `soft`, `outline`, `ghost`, `link`, `destructive`. They map to `mgt-button` plus `mgt-button-{variant}` classes. Prefer component props rather than manually rebuilding class lists.

The existing `buttonVariants` export remains available for integrations such as the calendar. Legacy `.btn-primary`, `.btn-agency` and `.btn-tour-operator` share the primary action colors; their older geometry is retained to avoid unrequested layout changes. New UI should use `Button`.

## Responsive sizes and typography

| Size | Height | Label size / line height | Horizontal padding |
| --- | --- | --- | --- |
| `sm` | 38px; at least 44px on touch devices | 12px / 16px | 16px |
| `default` / `md` | 46px | 14px / 20px | 20px |
| `lg` | 48px | 16px / 24px | 26px |
| `icon` | 48px × 48px | Accessible name required | 0 |
| `icon-sm` | 38px × 38px; at least 44px × 44px on touch devices | Accessible name required | 0 |

The original default link geometry is 38px high with 4px horizontal padding; ghost and outline default to 44px high with 12px and 17px padding. Explicit size props override these defaults. Touch targets remain at least 44px.

Labels use the existing locally hosted Plus Jakarta Sans. Full-width CTAs stay within their container; use wrapping flex/grid layouts for button groups on narrow screens. Avoid fixed widths and preserve visible focus rings.

## Themes and state behavior

- Tourist is the default; `data-experience="agency"` selects Agency roles.
- Coral primary backgrounds and white labels are identical in both themes. Dark-mode non-primary roles are compatibility extensions; the original Buttons page defines light specimens only.
- Original Figma Agency tokens have Light only. Agency dark colors in code are a compatibility extension, not a claim that the original Figma library defines that mode.
- Disabled controls retain variant colors with the original 38% opacity. They cannot activate, including disabled `asChild` links.
- Loading controls block duplicate actions with `disabled`/`aria-busy`, retain the selected active colors without extra fading, and stop spinner motion when reduced motion is requested. Original primary contrast limitations still apply while loading.
- Icon-only controls need an `aria-label`. Decorative icons should be `aria-hidden`.

The [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) requires 4.5:1 for ordinary-size active text; inactive controls are exempt. This is not a whole-site accessibility sign-off: bespoke page buttons, gradients and overrides outside the shared system still need separate review.

## Verification

`e2e/button-system.spec.ts` checks exact Figma state pairs, explicitly records the selected design's contrast limitations, checks contrast on the remaining supported pairs, and verifies disabled opacity, loading/link behavior, focus, legacy aliases and widths from 320px to 1440px in desktop and mobile Chromium. A passing suite does not mean every original Figma color passes WCAG. `/buttons-preview` is a development-only, no-index review page and returns 404 in production.

This implements the shared button primitives, not all 23 composed examples on the Figma board. Specialized split actions, price CTAs, stepper controls and badges require their own integration when those product features are built.
