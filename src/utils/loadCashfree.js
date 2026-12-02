/**
 * Lazy script loader for Cashfree PG JavaScript SDK (v3).
 * Loads https://sdk.cashfree.com/js/v3/cashfree.js on demand.
 */
import { isConfirmedBooking } from "@/lib/paymentConfirmation";

const SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';
const HOLD_MS = 10 * 60 * 1000;
let cashfreeSdkPromise = null;
const instances = new Map();

export function loadCashfreeScript() {
  if (typeof window === 'undefined') return Promise.resolve(null);

  if (window.Cashfree) {
    return Promise.resolve(window.Cashfree);
  }

  if (cashfreeSdkPromise) {
    return cashfreeSdkPromise;
  }

  cashfreeSdkPromise = new Promise((resolve) => {
    const failed = (script) => {
      console.warn('⚠️ Cashfree SDK failed to load from CDN.');
      // Forget the failure so the next attempt loads the script again instead of reusing it.
      script?.remove();
      cashfreeSdkPromise = null;
      resolve(null);
    };
    const existingScript = document.querySelector(`script[src="${SDK_URL}"]`);
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.Cashfree));
      existingScript.addEventListener('error', () => failed(existingScript));
      return;
    }

    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => resolve(window.Cashfree);
    script.onerror = () => failed(script);

    document.body.appendChild(script);
  });

  return cashfreeSdkPromise;
}

/** Returns null for an unknown mode: opening sandbox checkout for a production order always fails. */
export async function getCashfreeInstance(mode) {
  const environment = String(mode || '').toLowerCase();
  if (environment !== 'production' && environment !== 'sandbox') return null;
  const Cashfree = await loadCashfreeScript();
  if (!Cashfree) return null;
  try {
    if (!instances.has(environment)) instances.set(environment, Cashfree({ mode: environment }));
    return instances.get(environment);
  } catch (err) {
    console.error('Failed to initialize Cashfree instance:', err);
    return null;
  }
}

/**
 * A checkout that can be reopened for the same order. Reusing the order is what prevents a
 * second charge: Cashfree accepts only one successful payment per order.
 */
export function resumableCheckout({ paymentSessionId, mode, expiresAt, verify }) {
  const expiry = Date.parse(expiresAt || '') || Date.now() + HOLD_MS;
  return { paymentSessionId, mode, verify, expiresAt: expiry };
}

export const isResumable = (checkout) => Boolean(checkout && checkout.expiresAt > Date.now());

/**
 * Opens Cashfree checkout, then asks the backend. Closing the window is not a failure: a UPI
 * payment can complete after it closes. Outcomes:
 *   confirmed   - the backend confirmed the booking (`result` holds its response)
 *   attempted   - a payment was made but is not confirmed yet; check again or resume, never start a new order
 *   not_paid    - checkout closed without a confirmed payment; the same order can be resumed
 *   unavailable - checkout could not open; nothing was charged
 *   redirecting - the browser is leaving for the bank page
 */
export function cleanupCashfreeElements() {
  if (typeof document === 'undefined') return;
  const selectors = [
    'iframe[src*="cashfree"]',
    'iframe[name*="cashfree"]',
    'iframe[id*="cashfree"]',
    '.cashfree-modal',
    '.cashfree-container',
    'div[id*="cashfree"]',
    'div[class*="cashfree"]',
  ];
  try {
    const elements = document.querySelectorAll(selectors.join(', '));
    elements.forEach((el) => {
      try { el.remove(); } catch { }
    });
  } catch (err) {
    console.warn('[Cashfree] Element cleanup notice:', err);
  }
  if (document.body) {
    document.body.style.overflow = '';
    document.body.classList.remove('modal-open');
  }
}

export async function openCheckoutAndConfirm(checkout) {
  const cashfree = await getCashfreeInstance(checkout.mode);
  if (!cashfree) return { outcome: 'unavailable' };
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 480;
  try {
    const result = await cashfree.checkout({
      paymentSessionId: checkout.paymentSessionId,
      redirectTarget: '_modal',
      appearance: {
        width: isMobile ? '100%' : '425px',
        height: '700px',
      },
    });
    if (result?.redirect) return { outcome: 'redirecting' };
    return await confirmPayment(checkout, Boolean(result?.paymentDetails));
  } catch (err) {
    console.warn('[Cashfree] Checkout interaction notice:', err);
    return { outcome: 'not_paid' };
  } finally {
    cleanupCashfreeElements();
  }
}

export async function confirmPayment(checkout, attempted = true) {
  try {
    const result = await checkout.verify();
    if (isConfirmedBooking(result)) return { outcome: 'confirmed', result };
  } catch {
    // The backend refuses until Cashfree reports the order paid.
  }
  return { outcome: attempted ? 'attempted' : 'not_paid' };
}

export const CHECKOUT_MESSAGES = {
  attempted: 'We are confirming your payment with Cashfree. Check again in a moment. Do not pay again.',
  not_paid: 'Payment was not completed. You can resume it for the next few minutes while your booking is held.',
  unavailable: 'The payment window could not open. You have not been charged. Please try again.',
};
