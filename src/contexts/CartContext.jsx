import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import CartDrawer from "@/components/cart/CartDrawer";
import { readSessionSelections, useSessionSelections } from "@/hooks/useSessionSelections";
import { addWishlistItem, formatApiError, getMyWishlist, mergeWishlist, removeWishlistItem } from "@/lib/api";
import { fromServerWishlistEntry, toWishlistInput, wishlistKey } from "@/lib/wishlist";

const CART_STORAGE_KEY = "mgt_cart";
const GUEST_KIND = "wishlist-guest";
const GUEST_OWNER = "guest";

const CartContext = createContext(null);

/**
 * Wishlist provider.
 * - Guests save to this tab's sessionStorage (never localStorage).
 * - Signed-in users read and write through /users/me/wishlist; the account-scoped
 *   sessionStorage copy is only a render cache.
 * - On sign-in, guest saves are merged on the server and removed locally only after
 *   the server confirms them. A failed merge keeps them and retries on the next load.
 */
export function CartProvider({ children }) {
  const { user, loading } = useAuth();
  const userId = loading ? null : user?.user_id || null;
  const [accountItems, setAccountItems] = useSessionSelections("wishlist", { user, loading });
  const [guestItems, setGuestItems] = useSessionSelections(GUEST_KIND, { user: null, loading: false, allowGuest: true });
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const inFlight = useRef(new Set());

  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch { }
  }, []);

  // Sign-in sync: merge guest saves (and any never-synced legacy cache entries), then load the server list.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const guest = readSessionSelections(GUEST_KIND, GUEST_OWNER);
    const legacy = readSessionSelections("wishlist", `user:${userId}`).filter((item) => !item.item_type);
    const pending = [...guest, ...legacy]
      .map((item) => ({ item, input: toWishlistInput(item) }))
      .filter((entry) => entry.input);

    setSyncing(true);
    (async () => {
      try {
        if (pending.length > 0) {
          const result = await mergeWishlist(pending.map((entry) => entry.input));
          if (cancelled) return;
          setAccountItems(result.items.map(fromServerWishlistEntry));
          const confirmed = new Set(
            [...(result.accepted || []), ...(result.rejected || [])].map((i) => wishlistKey(i.item_type, i.item_id))
          );
          setGuestItems((previous) => previous.filter((item) => {
            const input = toWishlistInput(item);
            return input && !confirmed.has(wishlistKey(input.item_type, input.item_id));
          }));
          const unavailable = result.rejected?.length || 0;
          if (unavailable > 0) {
            toast.info(`${unavailable} saved ${unavailable === 1 ? "trip is" : "trips are"} no longer available and ${unavailable === 1 ? "was" : "were"} not added.`);
          }
        } else {
          const items = await getMyWishlist();
          if (!cancelled) setAccountItems(items.map(fromServerWishlistEntry));
        }
      } catch {
        if (cancelled) return;
        // Keep guest saves for the next attempt; still show what the server already has.
        try {
          const items = await getMyWishlist();
          if (!cancelled) setAccountItems(items.map(fromServerWishlistEntry));
        } catch { }
        if (pending.length > 0) {
          toast.error("We couldn't sync the trips you saved before signing in. We'll try again shortly.");
        }
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const items = userId ? accountItems : guestItems;

  const saveItem = useCallback(async (item) => {
    const input = toWishlistInput(item);
    if (!input || inFlight.current.has(item.key)) return;
    if (!userId) {
      setGuestItems((previous) => previous.some((it) => it.key === item.key)
        ? previous
        : [{ ...item, quantity: 1, addedAt: Date.now() }, ...previous]);
      toast.success(`Saved "${item.title || "trip"}" for this visit. Sign in to keep it on your account.`);
      return;
    }
    inFlight.current.add(item.key);
    try {
      const entry = fromServerWishlistEntry(await addWishlistItem(input));
      setAccountItems((previous) => [entry, ...previous.filter((it) => it.key !== entry.key && it.key !== item.key)]);
      // toast.success(`Added "${entry.title || "trip"}" to wishlist`);
    } catch (err) {
      toast.error(err?.response ? formatApiError(err) : "Couldn't save this trip. Please try again.");
    } finally {
      inFlight.current.delete(item.key);
    }
  }, [userId, setAccountItems, setGuestItems]);

  const removeItem = useCallback(async (key) => {
    const current = items.find((it) => it.key === key);
    if (!current || inFlight.current.has(key)) return;
    if (!userId) {
      setGuestItems((previous) => previous.filter((it) => it.key !== key));
      return;
    }
    const input = toWishlistInput(current);
    if (!input) {
      setAccountItems((previous) => previous.filter((it) => it.key !== key));
      return;
    }
    inFlight.current.add(key);
    try {
      await removeWishlistItem(input);
      setAccountItems((previous) => previous.filter((it) => it.key !== key));
      // toast.info(`Removed "${current.title || "trip"}" from wishlist`);
    } catch (err) {
      toast.error(err?.response ? formatApiError(err) : "Couldn't remove this trip. Please try again.");
    } finally {
      inFlight.current.delete(key);
    }
  }, [items, userId, setAccountItems, setGuestItems]);

  const toggleSavedItem = useCallback((item) => {
    if (!item?.key) return;
    if (items.some((it) => it.key === item.key)) return removeItem(item.key);
    return saveItem(item);
  }, [items, removeItem, saveItem]);

  const clearCart = useCallback(async () => {
    for (const item of items) {
      // Sequential so a failure stops early and leaves the remaining items visible.
      // eslint-disable-next-line no-await-in-loop
      await removeItem(item.key);
    }
  }, [items, removeItem]);

  const isInCart = useCallback((key) => items.some((it) => it.key === key), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount: items.length,
        isSyncing: syncing,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isInCart,
        addToCart: saveItem,
        toggleSavedItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
      <CartDrawer isOpen={isCartDrawerOpen} onClose={() => setIsCartDrawerOpen(false)} />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    return {
      items: [],
      cartCount: 0,
      isSyncing: false,
      isCartDrawerOpen: false,
      setIsCartDrawerOpen: () => { },
      isInCart: () => false,
      addToCart: () => { },
      toggleSavedItem: () => { },
      removeItem: () => { },
      clearCart: () => { },
    };
  }
  return context;
}
