import React from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { Heart, Trash2, Ticket, Briefcase, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";

export default function CartDrawer({ isOpen, onClose }) {
  const { items, removeItem, clearCart } = useCart();
  const { user, openAuthModal } = useAuth();
  const signedIn = Boolean(user?.user_id);
  const exploreLink = signedIn ? "/user/trips" : "/trips";

  const formatINR = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
  const typeLabel = (item) => (item.item_type === "TOUR" ? "Tour Package" : item.isCommunity ? "Community Trip" : "Trip");

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md sm:rounded-2xl p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Your Wishlist</DialogTitle>
          <DialogDescription>Trips saved to your wishlist</DialogDescription>
        </DialogHeader>

        <div className="px-6 pt-6 pb-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display leading-none">Your Wishlist</h2>
              <p className="text-[11px] text-muted-foreground mt-1">
                {items.length === 0
                  ? "Nothing here yet"
                  : `${items.length} saved ${items.length === 1 ? "trip" : "trips"}`}
              </p>
            </div>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-[11px] font-bold text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
              <Heart className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-foreground">Your wishlist is empty</p>
            <p className="text-xs text-muted-foreground max-w-[240px]">
              Tap the heart on any trip while browsing to save it here for later.
            </p>
            <Link to={exploreLink} onClick={onClose}>
              <Button size="sm" className="rounded-xl text-xs font-bold mt-1">
                Explore Trips <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="max-h-[46vh] overflow-y-auto scroll-thin px-3 py-3 space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex gap-3 p-2.5 rounded-2xl border border-border/70 bg-card hover:border-primary/30 transition-colors"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title || ""}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground">
                        {item.type === "event" ? (
                          <Ticket className="w-5 h-5" />
                        ) : (
                          <Briefcase className="w-5 h-5" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-primary bg-primary/10 rounded px-1.5 py-0.5 mb-1">
                          {item.type === "event" ? "Event Ticket" : typeLabel(item)}
                        </span>
                        <Link
                          to={item.url}
                          onClick={onClose}
                          className="block text-sm font-bold text-foreground leading-snug line-clamp-2 hover:text-primary transition-colors"
                        >
                          {item.title || "Untitled"}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                        title="Remove from wishlist"
                        aria-label={`Remove ${item.title || "item"} from wishlist`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {Number(item.price) > 0 && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        From{" "}
                        <span className="text-sm font-black text-foreground tabular-nums">{formatINR(item.price)}</span>
                        {" "}/ traveler
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-4 border-t border-border space-y-3 bg-muted/30">
              {signedIn ? (
                <Link to="/user/wishlist" onClick={onClose} className="block">
                  <Button variant="outline" size="sm" className="w-full rounded-xl text-xs font-bold">
                    Open My Wishlist <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </Link>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    These trips are saved in this browser tab only. Sign in to keep them on your account.
                  </p>
                  <Button
                    size="sm"
                    className="w-full rounded-xl text-xs font-bold"
                    onClick={() => {
                      onClose();
                      openAuthModal?.({ intent: "ADD_TO_CART" });
                    }}
                  >
                    Sign in to keep your wishlist
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
