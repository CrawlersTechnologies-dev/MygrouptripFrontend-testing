"use client";

import { Suspense, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Provider as ReduxProvider } from "react-redux";
import { HelmetProvider } from "react-helmet-async";
import { store } from "@/store";
import ErrorBoundary from "@/components/ErrorBoundary";

import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import NavigationProgress from "@/components/common/NavigationProgress";
import CookieConsent from "@/components/common/CookieConsent";

/**
 * App-wide providers, hoisted out of the Phase 2 catch-all and into the root
 * layout in Phase 3.
 *
 * These four (Redux, React Query, Helmet, Google OAuth) plus the error boundary
 * used to wrap only the React Router SPA. Now that Home is a real App Router
 * route, anything rendered outside `app/[...slug]/` would otherwise have no
 * store and no query client. Hoisting them means there is exactly one instance
 * of each for the whole app.
 *
 * AuthProvider and Toaster are also hoisted here so that the centralized Navbar,
 * Footer, and all route surfaces share a single authoritative auth context and
 * modal instance.
 *
 * Order and options are carried over verbatim from the old src/main.jsx.
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  // Never share a QueryClient across requests on the server.
  if (typeof window === "undefined") return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient);

  const tree = (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Suspense fallback={null}><NavigationProgress /></Suspense>
          {children}
          <Toaster position="top-right" richColors />
          <CookieConsent />
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );

  return (
    <ErrorBoundary>
      <ReduxProvider store={store}>
        {GOOGLE_CLIENT_ID ? (
          <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{tree}</GoogleOAuthProvider>
        ) : (
          tree
        )}
      </ReduxProvider>
    </ErrorBoundary>
  );
}
