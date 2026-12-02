import type { Metadata } from "next";
import ProfileClient from "./profile-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function ProfilePage() {
  return <ProfileClient />;
}
