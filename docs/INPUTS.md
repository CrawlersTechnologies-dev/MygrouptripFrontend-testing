# MGT inputs

Use the shared `Input` and OTP components with `variant="mgt"`. All reusable control styling lives in `src/styles/inputs.css`, imported once by `src/index.css`. Do not copy input CSS into page modules.

```tsx
import { Input } from '@/components/ui/input';

<div className="mgt-field">
  <label htmlFor="email" className="body-md type-emphasized mgt-field-label">
    Email address
  </label>
  <Input id="email" variant="mgt" type="email" autoComplete="email" />
</div>
```

The shared variant adds `mgt-input`, `body-sm` and `type-emphasized` automatically. It uses the existing MGT typography, semantic colours, 12px spacing and 12px radius. Height is the shared `--mgt-input-height` token (46px). `mgt-field` uses an 8px label/control gap; add `mgt-field-compact` for the 4px variant used by the first login field.

Normal focus changes only the border to `--color-border-control`: there is no outline, ring or shadow. Errors use `aria-invalid="true"` and `--color-status-error` for the border, text, placeholder and password-visibility icon. Backgrounds stay unchanged, matching the supplied error-colour reference. Disabled controls retain native behavior. Both themes resolve the same semantic tokens; reduced motion disables transitions.

Use the shared `FieldError` from `@/components/ui/field-error` for feedback. Wrap the control and message with `mgt-field-feedback` to keep a 4px gap, and connect the message's id through `aria-describedby`. At the user's request, feedback uses plain `caption` (12/16px, medium, without `type-emphasized`), retaining the exact 20px Figma icon. For OTP feedback add `mgt-otp-feedback` to the wrapper and place the resend control afterwards. SVG masks preserve the supplied icon geometry while resolving the theme's error colour. The shared `.mgt-field-error.caption` rule explicitly keeps `--color-status-error`, overriding the legacy muted caption colour; do not reproduce that colour override inside a page module.

For a password visibility action, wrap the input and button in `mgt-input-control`, use `adornment="password"`, and give the shared `Button` the `mgt-input-reveal` class. Use `MgtIcon` with `visibility` / `visibility-off` at 17px; the surrounding control supplies normal/error colour in both themes. Keep the button labelled, controlled and linked with `aria-controls`. `adornment="phone"` reserves space for a country-code select using `mgt-input-country`. These adornment props apply only to the MGT variant. See [MGT icons](ICONS.md) for Material UI versus custom SVG usage.

Use `CountryCodeSelect` from `@/components/ui/country-code-select` inside `mgt-input-control` for the phone prefix. The selected display contains only the dial code (e.g. `+91`), never the flag or country name. The native, keyboard-accessible dropdown retains country names for choosing. Its width is fixed by `--mgt-country-code-width` (68px) across breakpoints, with `body-sm type-emphasized` typography and shared MGT focus/error tokens.

Changing the country code must preserve the typed national phone number. Validation still uses the newly selected code; do not clear or truncate the number as a side effect of selection.

```tsx
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

<InputOTP variant="mgt" maxLength={6} aria-label="6-digit verification code">
  <InputOTPGroup variant="mgt">
    {Array.from({ length: 6 }, (_, index) => (
      <InputOTPSlot key={index} variant="mgt" index={index} />
    ))}
  </InputOTPGroup>
</InputOTP>
```

OTP components add `mgt-otp`, `mgt-otp-group`, `mgt-otp-slot` and `label-lg`. Slots are 40px high, use MGT radius/spacing, and shrink within narrow containers. The active slot has a neutral border only. Setting `aria-invalid` on `InputOTP` gives every slot an error border and text colour. Authentication state, verification and resend timers remain the caller's responsibility.

Page modules may define surrounding section layouts/gaps, but not input colours, padding, radius or interactive states. Existing callers without `variant="mgt"` retain their previous styling, allowing deliberate migration without changing unrelated screens.

Phone inputs with `adornment="phone"` use a single full-width border on the
shared control wrapper, including focus and error states. The country selector
has an internal divider and shares that outline. `CountryCodeSelect` supports
`valueMode="country"` for ISO country values, while keeping the visible dial code
compact. Auth uses this mode so countries sharing a calling code remain distinct.
Mobile validation uses country-specific numbering metadata and normalizes valid
national input to E.164 without changing the typed value when the country changes.
