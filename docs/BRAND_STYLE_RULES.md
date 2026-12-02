# MyGroupTrip brand style rules

Applies to new or changed website UI. Reuse the existing design system; do not create page-specific copies of controls. Other repositories should follow these principles through their own native components rather than importing website components.

## Sources of truth

| Concern | Source |
| --- | --- |
| Button variants, sizes and interaction states | [Buttons](BUTTONS.md), [`Button`](../src/components/ui/button.tsx), [`buttons.css`](../src/styles/buttons.css) |
| Semantic brand, surface, text and status colors | [`colors.css`](../src/styles/colors.css), [`color-primitives.css`](../src/styles/color-primitives.css) |
| Font families and text hierarchy | [Typography](TYPOGRAPHY.md) |
| Spacing, layout gaps and corner radius | [Spacing and radius](SPACING_RADIUS.md) |
| Inputs, errors and control adornments | [Inputs](INPUTS.md) |
| Standard icons and brand/provider artwork | [Icons](ICONS.md) |

The detailed documents govern exact values and existing design decisions. Update shared components and tokens when a reusable system change is needed, then update the corresponding guide. Do not silently change the brand palette in a page.

## Buttons: always use the reusable component

Import `Button` from `@/components/ui/button`. Use variants instead of constructing a styled native button, link, div or span. For navigation, use `asChild` with the appropriate link. Native controls that cannot use `Button` should use the documented shared integration, such as `buttonVariants`, rather than copied CSS.

| Intent | Variant |
| --- | --- |
| Main action: book, pay, resume, retry, save | `primary` |
| Supporting action | `secondary` or `outline` |
| Subtle supporting action | `soft` |
| Low-emphasis navigation or utility action | `ghost` or `link` |
| Destructive action | `destructive` |

`default` is a compatibility alias of `primary`; prefer explicit `variant="primary"` for new main actions. It supplies the shared `mgt-button` and `mgt-button-primary` classes.

```tsx
import { Button } from "@/components/ui/button";

<Button variant="primary" size="lg" onClick={retryPayment}
  loading={busy} loadingText="Opening payment…">
  Try payment again
</Button>

<Button variant="primary" size="lg" fullWidth onClick={pay}
  disabled={!canPay} loading={paying} loadingText="Reserving seats…">
  Pay ₹18,500
</Button>
```

- Use shared `size` values: `sm`, `default`/`md`, `lg`, `icon`, `icon-sm`. Use `fullWidth` for a container-width action.
- Page classes may control placement and spacing, for example `mt-2`. Do not override button color, font, padding, height, radius, hover, focus or shadow with page CSS, inline styles or arbitrary utilities.
- Use `loading`, `loadingText` and `disabled` props. Do not build a second spinner/disabled implementation around the same control.
- Keep one primary action per decision area. On booking pages, place the payment/retry action directly below Total in the booking summary. The failure panel explains the status; do not duplicate its action there.
- Give icon-only controls an accessible name. Keep visible keyboard focus and the shared touch-target behavior. Meaning must not depend on color alone.
- Legacy `.btn-primary` classes remain compatible; use `Button` for new UI.

## Colors, typography and layout

- Resolve colors through semantic tokens/classes, including foreground/background pairs and status roles. Do not paste hex colors into feature components.
- Preserve the documented primary coral and foreground decisions in [Buttons](BUTTONS.md); use separate status tokens for failure, success and warnings.
- Use the shared typography hierarchy and font roles. Do not add a page-specific font or imitate a shared text style with unrelated values.
- Use shared spacing and radius tokens for controls, cards and layouts. Make button groups wrap or stack on narrow screens rather than assigning fixed widths.
- Use the documented shared input/error components and icon system. Preserve authentic brand/provider assets.
- Apply shared light/dark theme tokens and reduced-motion behavior; do not hardcode a light-only appearance.

## Booking language and progress

- Use **traveler** consistently for a person being booked: **Number of travelers**, **Traveler details**, **Lead traveler**, and **/ traveler** or **per traveler** in price text.
- Keep API/database field names such as `price_per_person` unchanged; this rule governs visible copy.
- Display currency, original price and discount clearly. State whether the price is per traveler or the total; show the selected traveler's count in the total breakdown when relevant.
- Show successful booking details and server-issued QR passes inline at Confirmation; do not automatically open a confirmation popup or redirect back to the trip after payment.
- Progress must reflect actual state. An incomplete payment remains at Payment with a text status; never imply Confirmation until the server confirms it.
- State-specific labels should be clear: Pay, Resume payment, Try payment again. Avoid several equal-weight actions for the same payment attempt.

## Verification when changing UI

Check the affected component on desktop and mobile, keyboard focus, loading/disabled states and supported themes. Run checks appropriate to the change. Update existing behavior tests when labels or actions intentionally change; payment behavior tests must still verify confirmation and reuse of the same pending order. Documentation-only edits do not require application tests.
