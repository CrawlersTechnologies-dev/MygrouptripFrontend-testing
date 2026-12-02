# MGT spacing and radius

The project includes the original Figma [MGT / Spacing](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2001-2530) and [MGT / Radius](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2001-2391) foundation values. Original foundation values are unchanged. These are opt-in tokens and classes; adding them does not automatically restyle existing pages, buttons or HTML.

`src/styles/spacing.css` and `src/styles/radius.css` are imported globally by `src/index.css`. `tailwind.config.cjs` maps namespaced utility classes to these CSS variables. Existing spacing utilities, `--radius`, and unprefixed radius classes are preserved.

## Spacing: 13 tokens

| Figma token | CSS variable | Value | Example class |
| --- | --- | --- | --- |
| `space/01` | `--mgt-space-01` | 4px | `gap-mgt-01` |
| `space/02` | `--mgt-space-02` | 8px | `gap-mgt-02` |
| `space/03` | `--mgt-space-03` | 12px | `gap-mgt-03` |
| `space/04` | `--mgt-space-04` | 16px | `p-mgt-04` |
| `space/05` | `--mgt-space-05` | 20px | `px-mgt-05` |
| `space/06` | `--mgt-space-06` | 24px | `p-mgt-06` |
| `space/07` | `--mgt-space-07` | 32px | `gap-mgt-07` |
| `space/08` | `--mgt-space-08` | 40px | `py-mgt-08` |
| `space/09` | `--mgt-space-09` | 48px | `mt-mgt-09` |
| `space/10` | `--mgt-space-10` | 64px | `py-mgt-10` |
| `space/11` | `--mgt-space-11` | 80px | `py-mgt-11` |
| `space/12` | `--mgt-space-12` | 96px | `py-mgt-12` |
| `space/13` | `--mgt-space-13` | 120px | `py-mgt-13` |

The `mgt-01` through `mgt-13` spacing keys work with standard Tailwind padding, margin, gap, space-between, width and height utilities. For zero spacing use the existing `p-0`, `m-0` or `gap-0`; Figma does not define a `space/00` token.

## Radius: 8 tokens

| Figma token | CSS variable | Value | Class |
| --- | --- | --- | --- |
| `radius/None` | `--mgt-radius-none` | 0px | `rounded-mgt-none` |
| `radius/XS` | `--mgt-radius-xs` | 4px | `rounded-mgt-xs` |
| `radius/SM` | `--mgt-radius-sm` | 8px | `rounded-mgt-sm` |
| `radius/MD` | `--mgt-radius-md` | 12px | `rounded-mgt-md` |
| `radius/LG` | `--mgt-radius-lg` | 16px | `rounded-mgt-lg` |
| `radius/XL` | `--mgt-radius-xl` | 24px | `rounded-mgt-xl` |
| `radius/2XL` | `--mgt-radius-2xl` | 32px | `rounded-mgt-2xl` |
| `radius/Full` | `--mgt-radius-full` | 999px | `rounded-mgt-full` |

Per-side/corner utilities also work, for example `rounded-t-mgt-xl` or `rounded-bl-mgt-sm`. `rounded-mgt-lg` is 16px; the existing `rounded-lg` still uses the legacy 12px `--radius`. `rounded-mgt-full` follows Figma's 999px value rather than Tailwind's 9999px `rounded-full`.

### Responsive radius roles

The [responsive radius board](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2143-176) documents `MGT / Radius / Responsive`. Five semantic roles alias the unchanged eight radius primitives, with the same values in Light and Dark. These are opt-in defaults, not new styles applied to existing components.

| Role | Mobile <768px | Tablet 768–1279px | Desktop ≥1280px | Class |
| --- | --- | --- | --- | --- |
| `radius/card` | 8px | 12px | 16px | `rounded-mgt-card` |
| `radius/panel` | 12px | 16px | 24px | `rounded-mgt-panel` |
| `radius/dialog` | 16px | 24px | 32px | `rounded-mgt-dialog` |
| `radius/control` | 8px | 8px | 8px | `rounded-mgt-control` |
| `radius/pill` | 999px | 999px | 999px | `rounded-mgt-pill` |

CSS variables `--mgt-radius-card`, `--mgt-radius-panel`, `--mgt-radius-dialog`, `--mgt-radius-control`, and `--mgt-radius-pill` are imported globally from `src/styles/responsive-radius.css`. Figma modes must be selected manually; CSS switches automatically through media queries. Per-corner classes also work, such as `rounded-t-mgt-panel` and `rounded-bl-mgt-dialog`. For a deliberately migrated card, use the literal classes `p-mgt-card-padding rounded-mgt-card`.

## Responsive usage

Review the [responsive spacing board](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2127-175) in `Documentation — Review Copy`. The [dark Primitives board](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2127-2) uses the existing Tourist Dark presentation; all 38 raw palette values and the original documentation and Buttons remain unchanged.

The matching [Light + Dark Primitives comparison](https://www.figma.com/design/jRVeEFdoFokUG9Sz02WxWA/MyGroupTrip-Design-System?node-id=2143-2) places equally sized documentation boards side by side in the review copy. The raw Primitives collection still has only its original `Value` mode; only semantic documentation surfaces and labels vary by theme.

`MGT / Spacing / Responsive` in Figma adds five semantic layout roles, aliasing the existing spacing primitives rather than changing them. These are new defaults for opt-in layouts, not replacements for spacing already used by existing pages. Mobile is below 768px, Tablet is 768–1279px, and Desktop is 1280px and above. Figma modes are selected manually on a frame; CSS switches with media queries.

| Role | Mobile | Tablet | Desktop | Example class |
| --- | --- | --- | --- | --- |
| `layout/page-inset` | 16px | 24px | 32px | `px-mgt-page-inset` |
| `layout/section-gap` | 40px | 64px | 80px | `gap-mgt-section-gap` |
| `layout/card-padding` | 16px | 20px | 24px | `p-mgt-card-padding` |
| `layout/grid-gap` | 16px | 24px | 32px | `gap-mgt-grid-gap` |
| `layout/stack-gap` | 12px | 16px | 24px | `gap-mgt-stack-gap` |

The CSS counterparts are `--mgt-layout-page-inset`, `--mgt-layout-section-gap`, `--mgt-layout-card-padding`, `--mgt-layout-grid-gap`, and `--mgt-layout-stack-gap` in `src/styles/responsive-spacing.css`, imported globally. For example, `p-mgt-card-padding` adapts from 16px to 20px to 24px without breakpoint prefixes.

Choose tokens per breakpoint; the foundation values themselves stay constant across themes and screen sizes. Use the project's existing Tailwind breakpoints (`md`: 768px, `lg`: 1024px, `xl`: 1280px), without changing them.

```tsx
// New or deliberately migrated components only; not applied to existing pages.
<section className="p-mgt-04 md:p-mgt-06 xl:p-mgt-07 rounded-mgt-md md:rounded-mgt-lg">
  <div className="grid gap-mgt-03 md:gap-mgt-06">
    {/* Responsive content */}
  </div>
</section>
```

For CSS modules or plain CSS:

```css
.new-card {
  padding: var(--mgt-space-04);
  gap: var(--mgt-space-03);
  border-radius: var(--mgt-radius-md);
}

@media (min-width: 768px) {
  .new-card { padding: var(--mgt-space-06); }
}
```

Keep Tailwind class names literal in source. Use an explicit lookup for variants, not dynamic strings such as `p-mgt-${size}`, so Tailwind can discover and generate the CSS. No broad safelist is required.

## Verification

Run `node --test tests/mgt-layout-tokens.test.mjs` for exact values, mappings, utility generation, responsive variants and legacy compatibility. `e2e/layout-tokens.spec.ts` verifies global tokens and computed spacing/radius in real desktop/mobile browsers using isolated test elements, without changing application markup.
