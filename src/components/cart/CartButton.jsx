import React from "react";
import { Heart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

export default function CartButton({ className = "" }) {
  const { cartCount, setIsCartDrawerOpen } = useCart();

  return (
    <button
      type="button"
      onClick={() => setIsCartDrawerOpen(true)}
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-xl text-foreground hover:bg-muted transition-colors cursor-pointer ${className}`}
      aria-label={`Open wishlist${cartCount > 0 ? ` (${cartCount} items)` : ""}`}
      data-testid="cart-button"
    >
      <Heart className="w-5 h-5" />
      {cartCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center shadow-md ring-2 ring-background">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      )}
    </button>
  );
}