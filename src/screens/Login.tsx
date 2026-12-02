import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import SEOHead from "@/components/SEOHead";
import Landing from "./Landing";
import { AuthModal } from "@/components/auth/AuthModal";
import { resolveAuthenticatedLandingUrl } from "@/lib/authNavigation";

/**
 * Login Page (/login)
 *
 * Automatically displays the unified mobile-first AuthModal dialog over the landing page
 * when a user navigates to /login or /register.
 */
export default function Login(): React.ReactElement {
  const router = useRouter();
  const [searchParams] = useSearchParams();
  const { user } = useAuth() as any;
  const [modalOpen, setModalOpen] = useState(true);

  // If already authenticated, redirect to destination
  useEffect(() => {
    if (user) {
      setModalOpen(false);
      const redirect = searchParams.get("redirect");
      const targetUrl = resolveAuthenticatedLandingUrl(user, redirect);
      router.replace(targetUrl);
    }
  }, [user, searchParams, router]);

  const handleClose = () => {
    setModalOpen(false);
    router.replace("/");
  };

  const handleSuccess = (loggedInUser?: any) => {
    setModalOpen(false);
    const currentUser = loggedInUser || user;
    const redirect = searchParams.get("redirect");
    const targetUrl = resolveAuthenticatedLandingUrl(currentUser, redirect);
    router.replace(targetUrl);
  };

  return (
    <>
      <SEOHead
        title="Sign In / Register — MyGroupTrip"
        description="Unified mobile-first login for MyGroupTrip travelers. Access verified group trips and join trips."
        canonical="https://www.mygrouptrip.in/login"
        noindex={true}
      />
      {/* Background page rendered behind the modal */}
      <Landing />

      {/* Unified AuthModal dialog automatically open */}
      <AuthModal
        isOpen={modalOpen}
        onClose={handleClose}
        intent="LOGIN"
        onSuccess={handleSuccess}
      />
    </>
  );
}
