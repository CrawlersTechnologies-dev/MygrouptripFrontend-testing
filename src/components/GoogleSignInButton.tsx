import React, { useEffect, useRef, useState } from "react";
import { GoogleLogin, CredentialResponse, useGoogleLogin } from "@react-oauth/google";
import { useAppNavigate } from "@/components/AppRouter";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { getAttributionMetadata } from "@/lib/analyticsTracker";
import { toast } from "sonner";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

interface GoogleSignInButtonProps {
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  onSuccessCustom?: (data: any) => void;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  shape?: "rectangular" | "pill" | "circle" | "square";
  theme?: "outline" | "filled_blue" | "filled_black";
  logo_alignment?: "left" | "center";
  size?: "large" | "medium" | "small";
  width?: string;
  responsive?: boolean;
  className?: string;
  variant?: "squircle" | "standard";
}

function GoogleSquircleButton({
  onSuccessCustom,
  phone,
  gender,
  date_of_birth,
  className = "",
}: {
  onSuccessCustom?: (data: any) => void;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  className?: string;
}): React.ReactElement {
  const navigate = useAppNavigate();
  const { loginWithGoogle } = useAuth() as any;
  const [loading, setLoading] = useState(false);

  const handleOAuthSuccess = async (tokenResponse: any) => {
    try {
      setLoading(true);
      const accessToken = tokenResponse?.access_token;
      if (!accessToken) throw new Error("No access token from Google");

      const data = await loginWithGoogle(accessToken, { phone, gender, date_of_birth });

      toast.success(`Welcome${data?.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}!`);

      if (onSuccessCustom) {
        onSuccessCustom(data);
        return;
      }

      if (!sessionStorage.getItem("mgt_join_code")) {
        navigate("/user/trips", { replace: true });
      }
    } catch (err: any) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message || "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const login = useGoogleLogin({
    onSuccess: handleOAuthSuccess,
    onError: (err: any) => {
      setLoading(false);
      if (err?.error === "popup_closed_by_user" || err?.error === "access_denied") return;
      toast.error("Google sign-in failed. Try again.");
    },
  });

  return (
    <button
      type="button"
      onClick={() => {
        setLoading(true);
        login();
      }}
      disabled={loading}
      aria-label="Continue with Google"
      title="Continue with Google"
      className={`w-16 h-16 min-w-[64px] min-h-[64px] rounded-[18px] border-[1.5px] border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 active:scale-95 flex items-center justify-center transition-all duration-150 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      data-testid="google-login-btn"
    >
      {loading ? (
        <span className="w-5 h-5 border-2 border-slate-900 dark:border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        <GoogleIcon className="w-7 h-7" />
      )}
    </button>
  );
}

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
// Direct Google Sign-In using the user-provided GOOGLE_CLIENT_ID.
// Sends the Google credential/token to backend /api/auth/google which verifies
// it and issues an app JWT.
export default function GoogleSignInButton({
  text = "continue_with",
  onSuccessCustom,
  phone,
  gender,
  date_of_birth,
  shape = "pill",
  theme = "outline",
  logo_alignment = "center",
  size = "large",
  width,
  responsive = false,
  className = "",
  variant = "standard",
}: GoogleSignInButtonProps): React.ReactElement | null {
  const navigate = useAppNavigate();
  const { loginWithGoogle } = useAuth() as any;
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<string | null>(width || "360");

  // Keep Google's genuine credential button, sizing its iframe to the auth card.
  useEffect(() => {
    const element = containerRef.current;
    if (!responsive || !element) return;

    const measure = () => {
      const rectWidth = Math.floor(element.getBoundingClientRect().width);
      if (rectWidth > 0) {
        const clamped = Math.max(200, Math.min(400, rectWidth));
        setMeasuredWidth(String(clamped));
      }
    };

    measure();

    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect?.width) {
        const clamped = Math.max(200, Math.min(400, Math.floor(entry.contentRect.width)));
        setMeasuredWidth(String(clamped));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [responsive, width]);

  if (!GOOGLE_CLIENT_ID) return null;

  if (variant === "squircle") {
    return (
      <GoogleSquircleButton
        onSuccessCustom={onSuccessCustom}
        phone={phone}
        gender={gender}
        date_of_birth={date_of_birth}
        className={className}
      />
    );
  }

  const handleSuccess = async (resp: CredentialResponse) => {
    try {
      const credential = resp?.credential;
      if (!credential) throw new Error("No credential from Google");
      const data = await loginWithGoogle(credential, { phone, gender, date_of_birth });

      toast.success(`Welcome${data?.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}!`);

      if (onSuccessCustom) {
        onSuccessCustom(data);
        return;
      }

      if (!sessionStorage.getItem("mgt_join_code")) {
        navigate("/user/trips", { replace: true });
      }
    } catch (err: any) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message || "Google sign-in failed");
    }
  };

  return (
    <div
      ref={containerRef}
      className={`w-full min-w-0 flex items-center justify-center min-h-[46px] ${className}`}
    >
      {(!responsive || measuredWidth) && (
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => toast.error("Google sign-in failed. Try again.")}
          text={text}
          shape={shape}
          theme={theme}
          size={size}
          logo_alignment={logo_alignment}
          width={responsive ? measuredWidth! : width || "360"}
          useOneTap={false}
        />
      )}
    </div>
  );
}

export function GoogleIcon({ className = "w-7 h-7" }: { className?: string }): React.ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}
