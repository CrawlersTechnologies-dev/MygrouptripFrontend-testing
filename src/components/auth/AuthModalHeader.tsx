import React from "react";
import type { AuthModalState } from "./AuthModal";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import styles from './AuthModal.module.css';

export interface AuthModalTitleProps {
  currentState: AuthModalState;
  intent?: string;
  otpSent?: boolean;
}

/**
 * Dedicated Header Title component for AuthModal.
 * Renders neutral, accessible headings depending on auth state and intent,
 * wrapped in DialogTitle with asChild for Radix UI accessibility compliance.
 */
export function AuthModalTitle({
  currentState,
  intent,
}: AuthModalTitleProps): React.ReactElement {
  let title = "Welcome to MyGroupTrip";

  if (currentState === "IDENTIFY" || currentState === "PHONE_INPUT") {
    if (intent === "OPERATOR_LOGIN") {
      title = "Tour Operator Portal";
    } else if (intent === "BOOK_TRIP") {
      title = "Log in or sign up to book";
    } else if (intent === "ADD_TO_CART") {
      title = "Log in or sign up to save to wishlist";
    } else if (intent === "VERIFY_PHONE") {
      title = "Verify your mobile to book";
    } else if (intent === "CREATE_TRIP") {
      title = "Sign in to host a trip";
    } else {
      title = "Welcome to MyGroupTrip";
    }
  } else if (currentState === "PASSWORD" || currentState === "PASSWORD_INPUT") {
    title = "Welcome to MyGroupTrip";
  } else if (currentState === "RECOVER_ACCOUNT") {
    title = "Restore your account?";
  } else if (currentState === "NEW_ACCOUNT_OTP") {
    title = "Verify your identity";
  } else if (currentState === "NEW_ACCOUNT_PASSWORD" || currentState === "REGISTER_INPUT") {
    title = "Create your account";
  } else if (currentState === "NEW_ACCOUNT_PROFILE") {
    title = "Complete your profile";
  } else if (currentState === "FORGOT_PASSWORD_OTP") {
    title = "Reset your password";
  } else if (currentState === "FORGOT_PASSWORD_RESET") {
    title = "Create a new password";
  } else if (currentState === "OTP_INPUT") {
    title = "Verify your mobile";
  } else if (currentState === "PROFILE_COMPLETE") {
    title = "Complete your profile";
  }

  return (
    <DialogTitle asChild typography="heading-h3">
      <h2 className={styles.title} data-type-scale="standard">
        {title}
      </h2>
    </DialogTitle>
  );
}

export interface AuthModalHeaderProps {
  currentState: AuthModalState;
  intent?: string;
  phoneNumber?: string;
  countryCode?: string;
  identifier?: string;
  identifierType?: "PHONE" | "EMAIL";
  maskedIdentifier?: string;
  otpSent?: boolean;
}

/**
 * Resolves the modal subtext/description based on the current auth state and intent.
 */
export const getAuthModalSubtitle = (
  currentState: AuthModalState,
  intent?: string,
  maskedTarget?: string
): string => {
  if (currentState === "IDENTIFY" || currentState === "PHONE_INPUT") {
    if (intent === "OPERATOR_LOGIN") {
      return "Log in to access your commercial tour management workspace.";
    }
    if (intent === "BOOK_TRIP") {
      return "Sign in to secure your booking and continue to payment.";
    }
    if (intent === "ADD_TO_CART") {
      return "Sign in to save this to your wishlist. We'll add it automatically once you're in.";
    }
    return "Continue with email or mobile";
  }
  if (currentState === "PASSWORD" || currentState === "PASSWORD_INPUT") {
    return maskedTarget
      ? `Signing in as ${maskedTarget}`
      : "Enter your account password to sign in";
  }
  if (currentState === "RECOVER_ACCOUNT") {
    return "Confirm before cancelling your account deletion";
  }
  if (currentState === "NEW_ACCOUNT_OTP") {
    return maskedTarget
      ? `We sent a 6-digit verification code to ${maskedTarget}`
      : "We sent a 6-digit verification code to your mobile";
  }
  if (currentState === "NEW_ACCOUNT_PASSWORD" || currentState === "REGISTER_INPUT") {
    return "Enter your full name and choose a secure password";
  }
  if (currentState === "NEW_ACCOUNT_PROFILE") {
    return "Step 2 of 2: add your name, date of birth and gender to finish creating your account";
  }
  if (currentState === "FORGOT_PASSWORD_OTP") {
    return maskedTarget
      ? `Enter the 6-digit code sent to ${maskedTarget}`
      : "Enter the 6-digit code sent to your mobile or email";
  }
  if (currentState === "FORGOT_PASSWORD_RESET") {
    return "Choose a new password for your account";
  }
  if (currentState === "OTP_INPUT") {
    return maskedTarget
      ? `We sent a 6-digit verification code to ${maskedTarget}`
      : "We sent a 6-digit verification code to your mobile";
  }
  if (currentState === "PROFILE_COMPLETE") {
    return "Tell us a little about you to finish setup";
  }
  return "";
};

/**
 * Figma login header using MGT heading typography and the exact local logo asset.
 * State/intent descriptions stay available to assistive technology.
 */
export default function AuthModalHeader({
  currentState,
  intent = "LOGIN",
  phoneNumber = "",
  countryCode = "+91",
  identifier = "",
  maskedIdentifier = "",
}: AuthModalHeaderProps): React.ReactElement {
  const getMaskedPhone = (num: string, code: string) => {
    if (num.length < 4) return `${code} ${num}`;
    return `${code} ${num.slice(0, 2)}••••••${num.slice(-2)}`;
  };

  const displayTarget = maskedIdentifier || (identifier
    ? (identifier.includes("@") ? identifier : (phoneNumber ? getMaskedPhone(phoneNumber, countryCode) : identifier))
    : (phoneNumber ? getMaskedPhone(phoneNumber, countryCode) : ""));

  const subtitle = getAuthModalSubtitle(
    currentState,
    intent,
    displayTarget
  );

  return (
    <div className={styles.header}>
      <div className={styles.logo}>
        <img
          src="/assets/auth/mgt-logo.png"
          alt="MyGroupTrip"
          width={546}
          height={419}
        />
      </div>

      <AuthModalTitle currentState={currentState} intent={intent} />
      {subtitle ? (
        <DialogDescription asChild>
          <p className="sr-only">
            {subtitle}
          </p>
        </DialogDescription>
      ) : (
        <DialogDescription className="sr-only">
          Authentication dialog
        </DialogDescription>
      )}
    </div>
  );
}
