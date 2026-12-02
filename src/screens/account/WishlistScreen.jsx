import React from "react";
import Link from "next/link";
import { Heart, Trash2, ArrowRight, Briefcase, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";
import AccountShell from "@/components/account/AccountShell";

const formatINR = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function typeLabel(item) {
  if (item.item_type === "TOUR") return "Tour Package";
  return item.isCommunity ? "Community Trip" : "Trip";
}

export default function WishlistScreen() {
  const { items, removeItem, isSyncing } = useCart();

  return (
    <AccountShell
      title="Wishlist"
      description={items.length === 0 ? "No saved trips yet" : `${items.length} saved ${items.length === 1 ? "trip" : "trips"}`}
      actions={
        isSyncing && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Syncing
          </span>
        )
      }
    >
      <div className="space-y-6" data-testid="wishlist-page">

        {items.length === 0 ? (
          <Card className="p-12 rounded-3xl border-border text-center space-y-4 bg-muted/20">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Heart className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display font-bold text-base text-foreground">Your wishlist is empty</h2>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Tap the heart on any tour package or community trip to save it here.
              </p>
            </div>
            <Link href="/user/trips">
              <Button className="rounded-xl text-xs font-bold px-6">
                Explore Trips <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </Card>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.key}>
                <Card className="overflow-hidden rounded-3xl border-border bg-card flex h-full">
                  <div className="w-28 sm:w-32 shrink-0 bg-muted">
                    {item.image ? (
                      <img src={item.image} alt="" className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Briefcase className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 p-4 flex flex-col gap-2">
                    <span className={`self-start text-[10px] font-bold uppercase tracking-wider rounded px-1.5 py-0.5 ${item.isCommunity ? "text-[hsl(var(--community))] bg-[hsl(var(--community)/0.1)]" : "text-primary bg-primary/10"}`}>
                      {typeLabel(item)}
                    </span>
                    <Link href={item.url} className="text-sm font-bold text-foreground leading-snug line-clamp-2 hover:text-primary">
                      {item.title || "Untitled"}
                    </Link>
                    {Number(item.price) > 0 && (
                      <p className="text-xs text-muted-foreground">
                        From <span className="text-sm font-black text-foreground tabular-nums">{formatINR(item.price)}</span> / traveler
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <Link href={item.url} className="text-xs font-bold text-primary hover:underline">
                        View details
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        aria-label={`Remove ${item.title || "trip"} from wishlist`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AccountShell>
  );
}
