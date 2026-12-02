import type { Metadata } from "next";
import WishlistClient from "./wishlist-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function WishlistPage() {
  return <WishlistClient />;
}
