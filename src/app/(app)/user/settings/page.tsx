import type { Metadata } from "next";
import SettingsClient from "./settings-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function SettingsPage() {
  return <SettingsClient />;
}
