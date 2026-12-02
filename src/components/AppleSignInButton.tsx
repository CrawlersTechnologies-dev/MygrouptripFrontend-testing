import React, { useState } from "react";
import Script from "next/script";
import { FaApple } from "react-icons/fa6";
import { useAuth } from "@/contexts/AuthContext";
import { formatApiError } from "@/lib/api";
import { toast } from "sonner";

declare global {
  interface Window {
    AppleID?: {
      auth: {
        init: (config: {
          clientId: string;
          scope: string;
          redirectURI: string;
          state?: string;
          nonce?: string;
          usePopup: boolean;
        }) => void;
        signIn: () => Promise<{
          authorization: {
            code: string;
            id_token: string;
            state?: string;
          };
          user?: {
            name?: {
              firstName?: string;
              lastName?: string;
            };
            email?: string;
          };
        }>;
      };
    };
  }
}

interface AppleSignInButtonProps {
  onSuccessCustom?: (data: any) => void;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  variant?: "squircle" | "pill" | "rectangular";
  text?: "continue_with" | "signin_with" | "signup_with";
  className?: string;
  disabled?: boolean;
}

export function AppleIcon({ className = "w-6 h-6", color = "currentColor" }: { className?: string; color?: string }): React.ReactElement {
  return <FaApple className={className} color={color} aria-hidden="true" focusable="false" />;
}

export default function AppleSignInButton({
  onSuccessCustom,
  phone,
  gender,
  date_of_birth,
  variant = "squircle",
  text = "continue_with",
  className = "",
  disabled = false,
}: AppleSignInButtonProps): React.ReactElement {
  const { loginWithApple } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [scriptState, setScriptState] = useState<"loading" | "ready" | "failed">("loading");

  const appleSdkScript = (
    <Script
      id="apple-auth-sdk"
      src="https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js"
      strategy="afterInteractive"
      onReady={() => setScriptState(window.AppleID ? "ready" : "failed")}
      onError={() => setScriptState("failed")}
    />
  );

  const handleClick = async () => {
    if (loading || disabled || scriptState === "loading") return;
    if (!window.AppleID) {
      setScriptState("failed");
      toast.error("Apple Sign-In could not load. Check your connection and refresh the page.");
      return;
    }
    setLoading(true);

    try {
      const clientId =
        process.env.NEXT_PUBLIC_APPLE_CLIENT_ID || "com.mygrouptrip.app.service";
      const defaultRedirectURI =
        typeof window !== "undefined"
          ? `${window.location.origin}/api/auth/apple/callback`
          : "";
      const redirectURI =
        process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI || defaultRedirectURI;
      if (!redirectURI) {
        throw new Error("Apple Sign-In needs a valid redirect URI.");
      }

      const redirectUrl = new URL(redirectURI);
      if (
        redirectUrl.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "::1"].includes(redirectUrl.hostname)
      ) {
        throw new Error(
          "Apple Sign-In requires an HTTPS return URL registered with Apple. Apple does not support localhost."
        );
      }

      window.AppleID.auth.init({
        clientId,
        scope: "name email",
        redirectURI,
        usePopup: true,
      });

      const res = await window.AppleID.auth.signIn();
      if (!res?.authorization?.id_token) {
        throw new Error("Unable to retrieve credentials from Apple.");
      }

      let userObj: any = res.user;
      if (typeof userObj === "string") {
        try {
          userObj = JSON.parse(userObj);
        } catch {
          userObj = null;
        }
      }

      let fullName = "";
      if (userObj?.name) {
        const { firstName, middleName, lastName } = userObj.name;
        fullName = [firstName, middleName, lastName].filter(Boolean).join(" ");
      }

      const data = await loginWithApple({
        credential: res.authorization.id_token,
        name: fullName,
        email: userObj?.email || "",
        phone,
        gender,
        date_of_birth,
      });

      toast.success(
        `Welcome${data.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}!`
      );

      onSuccessCustom?.(data);
    } catch (err: any) {
      if (
        err?.error === "popup_closed_by_user" ||
        err?.error === "user_cancelled_authorize" ||
        /canceled|cancelled|1001/i.test(err?.message || "")
      ) {
        return;
      }
      console.error("[Apple Sign-In Error]:", err);
      const apiDetail = err?.response?.data?.detail;
      const message =
        (apiDetail ? formatApiError(apiDetail) : null) ||
        err?.message ||
        err?.error ||
        "Apple sign-in failed. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const labelText =
    text === "signup_with"
      ? "Sign up with Apple"
      : text === "signin_with"
        ? "Sign in with Apple"
        : "Continue with Apple";

  const button = variant === "squircle" ? (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading || scriptState === "loading"}
      aria-label={labelText}
      title={labelText}
      className={`w-16 h-16 min-w-[64px] min-h-[64px] rounded-[18px] border-[1.5px] border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 active:scale-95 flex items-center justify-center transition-all duration-150 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      data-testid="apple-login-btn"
    >
      {loading ? (
        <span className="w-5 h-5 border-2 border-slate-900 dark:border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        <AppleIcon className="w-7 h-7 text-slate-950 dark:text-white" />
      )}
    </button>
  ) : (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading || scriptState === "loading"}
      aria-label={labelText}
      title={labelText}
      className={`w-full min-h-[50px] rounded-full border-[1.5px] border-slate-900 bg-slate-950 text-white hover:bg-slate-800 active:scale-[0.99] flex items-center justify-center gap-3 font-semibold text-sm transition-all duration-150 shadow-sm disabled:opacity-60 ${className}`}
      data-testid="apple-login-btn"
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          <AppleIcon className="w-5 h-5 text-white" />
          <span>{labelText}</span>
        </>
      )}
    </button>
  );

  return (
    <>
      {appleSdkScript}
      {button}
    </>
  );
}
