# Figma traveler login implementation

Source: [My Group Trip — user login](https://www.figma.com/design/RUADAhXQ7jWonRDlITprwo/My-Group-Trip?node-id=796-1407).
Implemented from the high-fidelity desktop/mobile cards `944:3813`, `944:6551`, password `796:2253`, OTP `796:2333`, registration `796:2369`, and reset `796:2278`. No Figma files were changed.

## Shared design system

All app-owned authentication text uses the existing locally hosted Plus Jakarta Sans / DM Sans fonts and MGT typography roles. Auth styles reference shared semantic colour, spacing and radius variables; there are no independent font-size or colour literals.

| Element | Existing role/component |
| --- | --- |
| Heading | `heading-h3`, `data-type-scale="standard"` (Figma Standard H3: 24/32px) |
| Field label | `body-md type-emphasized` |
| Input | `body-sm type-emphasized` |
| Metadata / masked identity | `caption`, `caption type-emphasized` |
| Primary action | `Button`, `primary`, `lg`, `label-lg type-emphasized` |
| Change / recovery / resend | `Button`, `link`, caption tokens |
| Password visibility | `Button`, `ghost`, `icon` |
| Card / field colours | `--color-background-secondary`, `--color-text-*`, `--color-border-*` |
| Field radius | `--mgt-radius-md` |

`Input`, `InputOTPSlot` and `DialogTitle` accept opt-in typography roles so the actual design-system class names reach the DOM without conflicting legacy text-size utilities. Inputs and OTP controls use the shared `variant="mgt"` styles in `src/styles/inputs.css`; see [MGT inputs](INPUTS.md) for reusable classes and usage. Existing callers keep their previous defaults. The auth CSS module only supplies screen composition; it does not define input styling or typography.

Primary actions retain the approved coral backgrounds and white foregrounds in both themes, including the shared hover, pressed, disabled and loading states. These exact colour pairs retain the contrast limitations already documented in `BUTTONS.md`; this implementation does not claim a full WCAG contrast pass.

The card preserves the source-specific 40px shell radius (32px + 8px MGT radii) and 28px inset (24px + 4px MGT spacing), with reduced inset on narrow screens. Inputs are 46px; primary actions are 48px. Header/logo gap is 12px, header/body gap 32px, identify label/input gap 4px, input/terms gap 12px, field stacks 20px, password identity/field gap 24px, and identity/OTP gap 48px. Layout is fluid, scrollable on short screens, and supports reduced motion. Shared UI utility defaults are overridden locally only where they conflict with these design tokens.

## Intentional adaptations

- Apple sign-in is omitted at the user's request; no inactive or fake Apple button is shown.
- Phone/email use one auto-detecting field. The country-code selector appears after a phone is entered, retaining international phone support.
- Phone registration retains the email field required by the existing backend.
- The existing OTP registration-proof and password-reset-token request lifecycle is retained. This is a frontend design implementation, not a new backend security audit.
- New/reset passwords require eight characters in the frontend, matching the registration design and exceeding the backend's existing six-character minimum.
- Brand spelling is corrected to MyGroupTrip. The creation action says “Create account & continue” instead of claiming an account was already created.
- Password inputs have real labelled visibility controls; the full-name field does not inherit the Figma component's erroneous eye icon.
- At the user's request, input/OTP focus uses only a neutral border from the existing `--color-border-control` token in both themes, with no outline or shadow. Error borders still use `--color-status-error`; button colours and focus styling are unchanged.
- At the user's request, shared error feedback uses the smaller, plain MGT `caption` role (12/16px, medium) instead of `body-md` (16/24px), with no extra emphasis. Field labels, inputs and other typography are unchanged; red semantic colour and the Figma error icon are retained. The shared error class overrides the legacy muted caption colour.
- Dialog close/focus trapping, recovery consent, pending wishlist continuation and booking intents remain intact.
- Standard login icons use the shared `MgtIcon` wrapper with Material UI Outlined geometry and explicit sizes. MGT/Google branding and the unique Figma error icon remain custom; typography, semantic colours and surrounding spacing are unchanged. See [MGT icons](ICONS.md).
- Google's real credential SDK button is retained and made container-responsive. Its provider-managed typography and appearance are the exception to app-owned MGT styling; no credential flow was replaced to imitate the prototype.

## Verification

`e2e/figma-auth.spec.ts` checks desktop/mobile layouts at 320–1440px, light/dark typography and neutral field focus versus red error borders, exact primary action colours, local logo loading, identity detection, OTP failures, registration proof handoff, password confirmation/visibility, reset-token handoff and short-screen scrolling. Auth calls are mocked: no real SMS, accounts or payments are created.

Existing unified-auth/login regressions and wishlist/deactivated-account regressions are retained with selectors updated only for intentional Figma UI changes. TypeScript and production build are also checked. This does not certify the full backend or live Google sign-in integration.

Preview locally at `/login` or open login from the navigation bar.
