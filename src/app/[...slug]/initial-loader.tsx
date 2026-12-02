/**
 * Pre-hydration shell, carried over verbatim from the Vite `index.html`
 * <div id="root"> fallback.
 *
 * In Vite this markup lived inside #root and was destroyed by
 * `createRoot().render()`. App Router has no #root, so it is rendered by the
 * page and swapped out by the `loading` state of the dynamic import in
 * client.tsx — same visual sequence, no imperative DOM removal.
 *
 * It deliberately uses the inline `.app-initial-loader` classes (styled from
 * the <style> block in the root layout) rather than Tailwind utilities, so it
 * paints correctly even before the stylesheet bundle resolves.
 */
export default function InitialLoader() {
  return (
    <div
      className="app-initial-loader"
      id="app-loading-screen"
      aria-live="polite"
    >
      <div className="app-loader-icon-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-mark.png"
          alt="MyGroupTrip Logo"
          className="app-loader-logo"
          width={44}
          height={44}
        />
        <div className="app-loader-spinner" aria-hidden="true" />
      </div>
      <div className="app-loader-title">MyGroupTrip</div>
      <div className="app-loader-sub">Planning your journey...</div>
    </div>
  );
}
