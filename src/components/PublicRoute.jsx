import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import InitialPageLoader from "@/components/common/InitialPageLoader";
import { resolveAuthenticatedLandingUrl } from "@/lib/authNavigation";

/**
 * Wraps public pages (Landing, Login, Register, Home, About, etc.).
 * Behavior:
 *  - While `loading` (initial auth check)  branded loader.
 *  - If authenticated  redirect to the page that sent the user to sign in
 *    (`?redirect=`, sanitised by resolveAuthenticatedLandingUrl), else the resolved landing URL.
 *  - If unauthenticated  render the public page content.
 */
export default function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) {
    return <InitialPageLoader message="Loading..." />;
  }

  if (user) {
    return <Navigate to={resolveAuthenticatedLandingUrl(user, searchParams.get("redirect"))} replace />;
  }

  return children;
}
