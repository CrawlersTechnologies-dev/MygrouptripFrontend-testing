import type { Metadata } from "next";
import MessagesClient from "./messages-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function MessagesPage() {
  return <MessagesClient />;
}
