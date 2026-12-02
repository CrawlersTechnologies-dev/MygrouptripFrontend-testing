/**
 * Phase 2/3 catch-all for every path except "/".
 *
 * Deliberately no `generateStaticParams` — the plan rejects blanket static
 * generation of the marketplace (§13). One shell is emitted and a per-route
 * rendering strategy is introduced as each surface is converted in Phase 3.
 */
import SpaShell from "./spa-shell";

export default function Page() {
  return <SpaShell />;
}
