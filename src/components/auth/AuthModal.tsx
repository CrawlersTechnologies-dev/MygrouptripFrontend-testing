import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CountryCodeSelect } from "@/components/ui/country-code-select";
import { FieldError } from "@/components/ui/field-error";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { MgtIcon } from "@/components/ui/mgt-icon";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import AppleSignInButton from "@/components/AppleSignInButton";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence, useIsPresent, useReducedMotion, type HTMLMotionProps } from "framer-motion";

import { Country } from "@/lib/locationData";
import { PHONE_COUNTRIES, callingCode, validatedMobileNumber, type PhoneCountry } from "@/lib/phoneNumber";
import AuthModalHeader from "./AuthModalHeader";
import { GenderAvatar } from "./GenderAvatar";
import { AuthField, AuthIdentity, AuthInlineCode, AuthOtp, AuthVerifiedValue } from './AuthModalFields';
import { validateEmailAddress } from '@/lib/emailValidation';
import { isTestTravelerIdentifier, requireAuthSession } from '@/lib/authPolicy';
export { isTestTravelerIdentifier } from '@/lib/authPolicy';
import styles from './AuthModal.module.css';

export type AuthModalState =
  | "IDENTIFY"
  | "PASSWORD"
  | "RECOVER_ACCOUNT"
  | "NEW_ACCOUNT_OTP"
  | "NEW_ACCOUNT_PASSWORD"
  | "NEW_ACCOUNT_PROFILE"
  | "FORGOT_PASSWORD_OTP"
  | "FORGOT_PASSWORD_RESET"
  | "PROFILE_COMPLETE"
  // Legacy aliases for backward compatibility:
  | "PHONE_INPUT"
  | "PASSWORD_INPUT"
  | "OTP_INPUT"
  | "REGISTER_INPUT";

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  intent?: "LOGIN" | "BOOK_TRIP" | "JOIN_TRIP" | "VERIFY_PHONE" | "ADD_TO_CART" | string;
  onSuccess?: (user?: any) => void;
}

// Dynamically generate all countries from the installed library, sorted with India at the top
const ALL_COUNTRIES = (() => {
  const list = Country.getAllCountries()
    .filter((c) => PHONE_COUNTRIES.has(c.isoCode))
    .map((c) => ({
      code: callingCode(c.isoCode as PhoneCountry),
      flag: c.flag,
      name: c.name,
      isoCode: c.isoCode,
    }));

  const india = list.find((c) => c.isoCode === "IN");
  const others = list
    .filter((c) => c.isoCode !== "IN")
    .sort((a, b) => a.name.localeCompare(b.name));

  return india ? [india, ...others] : list;
})();

const MIN_AGE = 18;
const toDateInputValue = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Higher numbers are later steps; moving to a higher step slides in from the right.
const STEP_ORDER: Record<AuthModalState, number> = {
  IDENTIFY: 0,
  PHONE_INPUT: 0,
  PASSWORD: 1,
  PASSWORD_INPUT: 1,
  NEW_ACCOUNT_OTP: 1,
  OTP_INPUT: 1,
  RECOVER_ACCOUNT: 2,
  FORGOT_PASSWORD_OTP: 2,
  NEW_ACCOUNT_PASSWORD: 2,
  NEW_ACCOUNT_PROFILE: 2,
  REGISTER_INPUT: 2,
  PROFILE_COMPLETE: 2,
  FORGOT_PASSWORD_RESET: 3,
};

// The outgoing step stays mounted while it slides away; keep it out of focus and the accessibility tree.
const useLeavingStepProps = () => (useIsPresent() ? {} : { inert: true, "aria-hidden": true } as const);
const AuthStepForm = (props: HTMLMotionProps<"form">) => <motion.form {...props} {...useLeavingStepProps()} />;
const AuthStepDiv = (props: HTMLMotionProps<"div">) => <motion.div {...props} {...useLeavingStepProps()} />;
export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  intent = "LOGIN",
  onSuccess,
}) => {
  const { setUserBoth } = useAuth() as any;
  const reduceMotion = useReducedMotion();

  // State Machine
  const [currentState, setCurrentState] = useState<AuthModalState>("IDENTIFY");
  const previousStateRef = useRef<AuthModalState>(currentState);
  const slideDirectionRef = useRef<1 | -1>(1);
  if (previousStateRef.current !== currentState) {
    slideDirectionRef.current = STEP_ORDER[currentState] >= STEP_ORDER[previousStateRef.current] ? 1 : -1;
    previousStateRef.current = currentState;
  }
  const slideDirection = slideDirectionRef.current;

  // Identification
  const [identifierType, setIdentifierType] = useState<"PHONE" | "EMAIL">("PHONE");
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>("IN");
  const countryCode = callingCode(phoneCountry);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [maskedIdentifier, setMaskedIdentifier] = useState("");

  // Existing Account: Password
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Recovery credentials remain scoped to this dialog until the user confirms.
  const [accountRecovery, setAccountRecovery] = useState<any>(null);

  // OTP Verification (New Account & Forgot Password Recovery)
  const [otpCode, setOtpCode] = useState("");
  const [otpReqId, setOtpReqId] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // New Account Registration
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regDob, setRegDob] = useState("");
  const [regGender, setRegGender] = useState("");
  // Existing phone accounts sign in by OTP but may still fall back to their password.
  const [canUsePassword, setCanUsePassword] = useState(false);

  // Sign-up step two: email signups verify a phone; phone signups may add and verify an email
  const [stepTwoCountry, setStepTwoCountry] = useState<PhoneCountry>("IN");
  const stepTwoCountryCode = callingCode(stepTwoCountry);
  const [stepTwoPhone, setStepTwoPhone] = useState("");
  const [stepTwoCode, setStepTwoCode] = useState("");
  const [stepTwoReqId, setStepTwoReqId] = useState<string | null>(null);
  const [stepTwoSentTo, setStepTwoSentTo] = useState<string | null>(null);
  const [stepTwoProof, setStepTwoProof] = useState<{ value: string; token: string } | null>(null);
  const [stepTwoBusy, setStepTwoBusy] = useState<"send" | "verify" | null>(null);
  const [stepTwoError, setStepTwoError] = useState<string | null>(null);
  const [stepTwoCooldown, setStepTwoCooldown] = useState(0);

  // Forgot Password Reset
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [registrationToken, setRegistrationToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Profile Completion Fallback
  const [fullName, setFullName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [gender, setGender] = useState<string>("prefer_not_to_say");

  // Inline Validation & Request State Disabling
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isSubmittingRef = useRef(false);
  const lastAttemptedCodeRef = useRef<string>("");

  // Micro-feedback when user clicks backdrop
  const [isShaking, setIsShaking] = useState(false);
  const shakeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerBackdropNotice = () => {
    setIsShaking(true);
    if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
    shakeTimeoutRef.current = setTimeout(() => setIsShaking(false), 250);
  };

  const prevOpenRef = useRef(false);

  // Reset to initial IDENTIFY state strictly when modal is freshly opened
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setCurrentState("IDENTIFY");
      setOtpCode("");
      lastAttemptedCodeRef.current = "";
      setPassword("");
      setInlineError(null);
      setOtpReqId(null);
      setResetToken(null);
      setRegistrationToken(null);
      setAccountRecovery(null);
      resetStepTwo();
      setStepTwoPhone("");
      setRegEmail("");
      setRegDob("");
      setRegGender("");
      setCanUsePassword(false);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  // Reset attempted OTP cache when switching auth states
  useEffect(() => {
    lastAttemptedCodeRef.current = "";
  }, [currentState]);

  // Safety fallback for operator login intent
  useEffect(() => {
    if (isOpen && intent === "OPERATOR_LOGIN" && currentState === "PROFILE_COMPLETE") {
      onClose();
      if (onSuccess) onSuccess();
    }
  }, [isOpen, intent, currentState, onClose, onSuccess]);

  // Cooldown countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (resendCooldown > 0) {
      timer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [resendCooldown]);

  useEffect(() => {
    if (stepTwoCooldown <= 0) return;
    const timer = setTimeout(() => setStepTwoCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [stepTwoCooldown]);

  // Handle Phone input formatting with auto-detection of email
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInlineError(null);
    const val = e.target.value;
    if (val.includes("@") || /[a-zA-Z]/.test(val)) {
      setIdentifierType("EMAIL");
      setEmailInput(val);
      setPhoneNumber("");
      return;
    }
    const raw = val.replace(/\D/g, "");
    if (raw.length <= 15) setPhoneNumber(raw);
  };

  const cleanEmail = emailInput.trim().toLowerCase();
  const cleanPhone = phoneNumber.replace(/\D/g, "");
  const normalizedPhone = validatedMobileNumber(cleanPhone, phoneCountry);
  const isPhoneValid = Boolean(normalizedPhone);
  const isEmailValid = validateEmailAddress(cleanEmail).valid;
  const isIdentifierValid = identifierType === "PHONE" ? isPhoneValid : isEmailValid;
  const currentIdentifier = identifierType === "PHONE" ? (normalizedPhone || `${countryCode}${cleanPhone}`) : cleanEmail;

  const isPhoneSignup = identifierType === "PHONE" && !currentIdentifier.includes("@");
  const stepTwoDigits = stepTwoPhone.replace(/\D/g, "");
  const stepTwoMobile = validatedMobileNumber(stepTwoDigits, stepTwoCountry);
  const stepTwoTarget = isPhoneSignup ? regEmail.trim().toLowerCase() : (stepTwoMobile || `${stepTwoCountryCode}${stepTwoDigits}`);
  const isStepTwoTargetValid = isPhoneSignup
    ? validateEmailAddress(stepTwoTarget).valid
    : Boolean(stepTwoMobile);
  const isStepTwoVerified = Boolean(stepTwoProof?.token && stepTwoProof.value === stepTwoTarget);
  const isStepTwoSatisfied = isPhoneSignup ? !stepTwoTarget || isStepTwoVerified : isStepTwoVerified;
  const today = new Date();
  const maxDob = toDateInputValue(new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()));
  const minDob = toDateInputValue(new Date(today.getFullYear() - 120, today.getMonth(), today.getDate()));

  function resetStepTwo() {
    setStepTwoCode("");
    setStepTwoReqId(null);
    setStepTwoSentTo(null);
    setStepTwoProof(null);
    setStepTwoError(null);
    setStepTwoCooldown(0);
  }

  const handleStepTwoValueChange = (value: string) => {
    if (isPhoneSignup) {
      setRegEmail(value);
    } else {
      const digits = value.replace(/\D/g, "");
      setStepTwoPhone(digits.slice(0, 15));
    }
    if (stepTwoSentTo || stepTwoProof || stepTwoError) resetStepTwo();
    setInlineError(null);
  };

  const handleSendStepTwoCode = async () => {
    if (stepTwoBusy) return;
    setStepTwoError(null);
    if (isPhoneSignup) {
      const emailCheck = validateEmailAddress(stepTwoTarget);
      if (!emailCheck.valid) {
        setStepTwoError(emailCheck.error || "Please enter a valid email address.");
        return;
      }
    } else if (!isStepTwoTargetValid) {
      setStepTwoError("Please enter a valid mobile number.");
      return;
    }
    setStepTwoBusy("send");
    try {
      if (isPhoneSignup) {
        await api.post("/auth/register/email/send", { email: stepTwoTarget });
      } else {
        const { data } = await api.post("/auth/register/phone/send", { phone: stepTwoTarget });
        if (!data?.reqId) throw new Error("The verification code could not be generated. Please try again.");
        setStepTwoReqId(data.reqId);
      }
      setStepTwoSentTo(stepTwoTarget);
      setStepTwoCode("");
      setStepTwoCooldown(30);
    } catch (err: any) {
      setStepTwoError(formatApiError(err) || "Couldn't send the code. Please try again.");
    } finally {
      setStepTwoBusy(null);
    }
  };

  const handleVerifyStepTwoCode = async () => {
    if (stepTwoBusy || stepTwoCode.length !== 6 || !stepTwoSentTo) return;
    setStepTwoError(null);
    setStepTwoBusy("verify");
    try {
      if (isPhoneSignup) {
        const { data } = await api.post("/auth/register/email/verify", { email: stepTwoSentTo, code: stepTwoCode });
        if (!data?.email_token) throw new Error("Email verification proof was not received. Please try again.");
        setStepTwoProof({ value: stepTwoSentTo, token: data.email_token });
      } else {
        const { data } = await api.post("/auth/register/phone/verify", { phone: stepTwoSentTo, code: stepTwoCode, reqId: stepTwoReqId });
        if (!data?.phone_token) throw new Error("Mobile verification proof was not received. Please try again.");
        setStepTwoProof({ value: stepTwoSentTo, token: data.phone_token });
      }
      setStepTwoCode("");
    } catch (err: any) {
      setStepTwoError(formatApiError(err) || "Incorrect or expired code.");
    } finally {
      setStepTwoBusy(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Action 1: Single Entry Account Lookup
  // ---------------------------------------------------------------------------
  const handleContinueIdentifier = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (!isIdentifierValid) {
      if (identifierType === "EMAIL" || currentIdentifier.includes("@")) {
        const emailCheck = validateEmailAddress(cleanEmail || currentIdentifier);
        setInlineError(emailCheck.error || "Please enter a valid email address.");
      } else {
        setInlineError(
          `Please enter a valid mobile number for ${ALL_COUNTRIES.find(country => country.isoCode === phoneCountry)?.name || 'the selected country'}.`
        );
      }
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const { data } = await api.post("/auth/lookup", {
        identifier: currentIdentifier,
      });

      const flow = data?.flow || "PASSWORD";
      const masked = data?.masked_identifier || currentIdentifier;
      setMaskedIdentifier(masked);
      const isPhone = identifierType === "PHONE" && !currentIdentifier.includes("@");
      const isTestUser = isTestTravelerIdentifier(currentIdentifier);
      const passwordAllowed = isTestUser || data?.admin_password_login === true;

      if (flow === "PASSWORD" && passwordAllowed) {
        setCurrentState("PASSWORD");
        setPassword("");
        setInlineError(null);
      } else {
        // Regular travelers use OTP; admins need an explicit backend password-login flag.
        setCanUsePassword(flow === "PASSWORD" && passwordAllowed);
        try {
          const payload = isPhone
            ? { phone: currentIdentifier }
            : { identifier: currentIdentifier, email: currentIdentifier };

          const otpRes = await api.post("/auth/otp/send", payload);
          // Fail closed: never claim a code was sent without the server ack (WEB-20).
          // Phone flows must return a reqId; email flows ack with the response itself.
          if (isPhone && !otpRes.data?.reqId) {
            throw new Error("The verification code could not be generated. Please try again.");
          }
          if (otpRes.data?.reqId) setOtpReqId(otpRes.data.reqId);
          setResendCooldown(30);
          setOtpCode("");
          setCurrentState("NEW_ACCOUNT_OTP");
          toast.success(
            otpRes.data?.message ||
            (identifierType === "PHONE"
              ? "Verification code sent to your mobile."
              : "Verification code sent to your email.")
          );
        } catch (otpErr: any) {
          setInlineError(formatApiError(otpErr) || "Failed to send verification code. Please try again.");
        }
      }
    } catch (err: any) {
      // Surface the lookup failure — never silently fall through to a password
      // screen the user didn't ask for.
      setInlineError(formatApiError(err) || "Could not identify that account. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 2: Existing Account Password Login
  // ---------------------------------------------------------------------------
  const handleLoginWithPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (!password) {
      setInlineError("Please enter your account password.");
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const { data } = await api.post("/auth/login", {
        identifier: currentIdentifier,
        ...(currentIdentifier.includes("@") ? { email: currentIdentifier } : {}),
        password,
      });

      if (data?.account_deactivation) {
        setAccountRecovery(data);
        setCurrentState("RECOVER_ACCOUNT");
        return;
      }

      requireAuthSession(data);
      // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
      setUserBoth(data.user);

      toast.success(`Welcome back${data?.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}!`);
      if (onSuccess) {
        onSuccess(data?.user);
      } else {
        onClose();
      }
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Incorrect password. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleRecoverAccount = async () => {
    if (isLoading || isSubmittingRef.current) return;
    const recoveryToken = accountRecovery?.recovery_token || accountRecovery?.token;
    if (!recoveryToken) {
      setInlineError("Your recovery session expired. Please sign in again.");
      return;
    }
    setIsLoading(true);
    isSubmittingRef.current = true;
    setInlineError(null);
    try {
      const recoveryConfig = {
        headers: { Authorization: `Bearer ${recoveryToken}` },
        _skip401Redirect: true,
      };
      const { data } = await api.post("/account/cancel-deletion", {}, recoveryConfig);
      if (!data?.success || data?.status !== "ACTIVE" || !data?.user || !data?.token) {
        throw new Error("Unable to restore your account. Please try again.");
      }
      // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
      setUserBoth(data.user);
      setAccountRecovery(null);
      toast.success("Your account has been restored.");
      if (onSuccess) onSuccess(data.user);
      else onClose();
    } catch (err: any) {
      setInlineError(formatApiError(err));
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 3: Forgot Password Request (OTP Recovery)
  // ---------------------------------------------------------------------------
  const handleForgotPassword = async () => {
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);
    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const isEmail = identifierType === "EMAIL" || currentIdentifier.includes("@");
      if (isEmail) {
        const emailCheck = validateEmailAddress(currentIdentifier);
        if (!emailCheck.valid) {
          setInlineError(emailCheck.error || "Please enter a valid email address.");
          return;
        }
      }
      const payload =
        isEmail
          ? { identifier: currentIdentifier, email: currentIdentifier }
          : { identifier: currentIdentifier, phone: currentIdentifier };

      await api.post("/auth/forgot-password", payload);
      toast.success("Verification code sent for password recovery.");
      setResendCooldown(30);
      setOtpCode("");
      setCurrentState("FORGOT_PASSWORD_OTP");
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Failed to send reset code. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 4: Verify Forgot Password OTP -> Proceeds to Reset
  // ---------------------------------------------------------------------------
  const handleVerifyForgotOtp = async (codeToVerify?: string) => {
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    const targetCode = codeToVerify || otpCode;
    if (targetCode.length !== 6) {
      setInlineError("Please enter the 6-digit code.");
      return;
    }

    lastAttemptedCodeRef.current = targetCode;
    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const { data } = await api.post("/auth/verify-otp", {
        identifier: currentIdentifier,
        otp: targetCode,
      });

      if (data?.reset_token) {
        setResetToken(data.reset_token);
        setCurrentState("FORGOT_PASSWORD_RESET");
        setNewPassword("");
        setConfirmNewPassword("");
      } else {
        setInlineError("Verification succeeded but no reset token received.");
      }
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Incorrect or expired verification code.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 5: Reset Password with Token
  // ---------------------------------------------------------------------------
  const handleResetPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (!newPassword || newPassword.length < 5) {
      setInlineError("Password must be at least 5 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setInlineError("Passwords do not match.");
      return;
    }
    if (!resetToken) {
      setInlineError("Reset session expired. Please request a new code.");
      setCurrentState("PASSWORD");
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      await api.post("/auth/reset-password", {
        token: resetToken,
        password: newPassword,
      });

      toast.success("Password updated successfully! Please sign in.");
      setPassword("");
      setCurrentState("PASSWORD");
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Failed to update password. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 6: Verify New Account OTP
  // ---------------------------------------------------------------------------
  const handleVerifyNewAccountOtp = async (codeToVerify?: string) => {
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    const targetCode = codeToVerify || otpCode;
    if (targetCode.length !== 6) {
      setInlineError("Please enter the 6-digit code.");
      return;
    }

    lastAttemptedCodeRef.current = targetCode;
    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const isPhone = identifierType === "PHONE" && !currentIdentifier.includes("@");
      const payload: any = {
        code: targetCode,
        reqId: otpReqId,
      };
      if (isPhone) {
        payload.phone = currentIdentifier;
      } else {
        payload.email = currentIdentifier;
        payload.identifier = currentIdentifier;
      }

      const { data } = await api.post("/auth/otp/verify", payload);

      if (data?.account_deactivation) {
        setAccountRecovery(data);
        setCurrentState("RECOVER_ACCOUNT");
        return;
      }

      if (data?.token && data?.user && data?.is_new_user !== true && data?.profile_complete !== false) {
        requireAuthSession(data);
        // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
        setUserBoth(data.user);
        toast.success(`Welcome back${data.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}!`);
        if (onSuccess) onSuccess(data.user);
        else onClose();
        return;
      }

      if (typeof data?.registration_token !== "string" || !data.registration_token.trim()) {
        throw new Error("Verification proof was not received. Please verify your identity again.");
      }
      setRegistrationToken(data.registration_token);
      if (data?.user?.name) setRegName(data.user.name);
      setRegEmail("");
      resetStepTwo();
      setCurrentState("NEW_ACCOUNT_PROFILE");
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Incorrect or expired verification code.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 7: Create New Account with Password & Name
  // ---------------------------------------------------------------------------
  const handleCreateNewAccount = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (!regName.trim() || regName.trim().length < 2) {
      setInlineError("Please enter your full name.");
      return;
    }

    if (!isPhoneSignup && !isStepTwoVerified) {
      setInlineError("Verify your mobile number to continue.");
      return;
    }
    if (isPhoneSignup && stepTwoTarget && !isStepTwoVerified) {
      setInlineError("Verify your email address, or leave it empty.");
      return;
    }

    if (!regPassword || regPassword.length < 5) {
      setInlineError("Password must be at least 5 characters long.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setInlineError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const payload: any = {
        name: regName.trim(),
        password: regPassword,
        account_type: "USER",
      };
      if (isPhoneSignup) {
        payload.phone = currentIdentifier;
        if (stepTwoProof) {
          payload.email = stepTwoProof.value;
          payload.email_token = stepTwoProof.token;
        }
      } else {
        payload.email = currentIdentifier;
        payload.phone = stepTwoProof?.value;
        payload.phone_token = stepTwoProof?.token;
      }
      if (registrationToken) {
        payload.registration_token = registrationToken;
      }

      const { data } = await api.post("/auth/register", payload);

      requireAuthSession(data);
      // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
      setUserBoth(data.user);

      toast.success(`Welcome to MyGroupTrip, ${regName.trim().split(" ")[0]}!`);
      if (onSuccess) {
        onSuccess(data?.user);
      } else {
        onClose();
      }
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 7b: Create a passwordless traveler account with verified mobile proof
  // ---------------------------------------------------------------------------
  const handleCreateTravelerAccount = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (regName.trim().length < 2) {
      setInlineError("Please enter your full name.");
      return;
    }
    if (!regDob) {
      setInlineError("Please enter your date of birth.");
      return;
    }
    if (regDob < minDob) {
      setInlineError("Please enter a valid date of birth within the supported age range.");
      return;
    }
    if (regDob > maxDob) {
      setInlineError(`You must be at least ${MIN_AGE} years old to create an account.`);
      return;
    }
    if (!regGender) {
      setInlineError("Please select your gender.");
      return;
    }

    if (!registrationToken) {
      setInlineError("Your verification expired. Please verify your identity again.");
      return;
    }
    if (!isPhoneSignup && !isStepTwoVerified) {
      setInlineError("Verify your mobile number to continue.");
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const { data } = await api.post("/auth/register", {
        name: regName.trim(),
        ...(isPhoneSignup ? {
          phone: currentIdentifier,
          registration_token: registrationToken,
        } : {
          phone: stepTwoProof!.value,
          email: currentIdentifier,
          registration_token: registrationToken,
          phone_token: stepTwoProof!.token,
        }),
        date_of_birth: regDob,
        gender: regGender,
        account_type: "USER",
      });

      requireAuthSession(data);
      // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
      setUserBoth(data.user);

      toast.success(`Welcome to MyGroupTrip, ${regName.trim().split(" ")[0]}!`);
      if (onSuccess) onSuccess(data?.user);
      else onClose();
    } catch (err: any) {
      setInlineError(formatApiError(err) || "We couldn't create your account. Please try again.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // Action 8: Resend OTP
  // ---------------------------------------------------------------------------
  const handleResendOtp = async (channel: "11" | "12" = "11") => {
    if (resendCooldown > 0 || isLoading || isSubmittingRef.current) return;
    setInlineError(null);
    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const isEmail = identifierType === "EMAIL" || currentIdentifier.includes("@");

      if (currentState === "FORGOT_PASSWORD_OTP") {
        await api.post("/auth/forgot-password", { identifier: currentIdentifier });
        toast.success(isEmail ? "Verification code resent to your email." : "Verification code resent.");
      } else {
        if (isEmail) {
          const payload = { identifier: currentIdentifier, email: currentIdentifier };
          const res = await api.post("/auth/otp/send", payload);
          if (res.data?.reqId) setOtpReqId(res.data.reqId);
          toast.success(res.data?.message || "Verification code resent to your email.");
        } else {
          if (otpReqId) {
            await api.post("/auth/otp/retry", { reqId: otpReqId, channel });
          } else {
            const payload = { phone: currentIdentifier };
            const res = await api.post("/auth/otp/send", payload);
            if (res.data?.reqId) setOtpReqId(res.data.reqId);
          }
          const channelLabel = channel === "12" ? "WhatsApp" : "SMS";
          toast.success(`Verification code resent via ${channelLabel}.`);
        }
      }
      setResendCooldown(30);
      setOtpCode("");
      lastAttemptedCodeRef.current = "";
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Failed to resend verification code.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  // ---------------------------------------------------------------------------
  // OTP Full-Code Paste & Auto-submit
  // ---------------------------------------------------------------------------
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasteData = e.clipboardData.getData("text").trim();
    const digits = pasteData.replace(/\D/g, "");
    if (digits.length >= 6) {
      e.preventDefault();
      const code = digits.slice(0, 6);
      lastAttemptedCodeRef.current = code;
      setOtpCode(code);
      if (currentState === "FORGOT_PASSWORD_OTP") {
        handleVerifyForgotOtp(code);
      } else {
        handleVerifyNewAccountOtp(code);
      }
    }
  };

  useEffect(() => {
    if (
      otpCode.length === 6 &&
      !isLoading &&
      !isSubmittingRef.current &&
      lastAttemptedCodeRef.current !== otpCode
    ) {
      lastAttemptedCodeRef.current = otpCode;
      if (currentState === "FORGOT_PASSWORD_OTP") {
        handleVerifyForgotOtp(otpCode);
      } else if (
        currentState === "NEW_ACCOUNT_OTP" ||
        currentState === "OTP_INPUT"
      ) {
        handleVerifyNewAccountOtp(otpCode);
      }
    }
  }, [otpCode, currentState]);

  // ---------------------------------------------------------------------------
  // Action 9: Complete Profile Fallback
  // ---------------------------------------------------------------------------
  const handleCompleteProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading || isSubmittingRef.current) return;
    setInlineError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setInlineError("Please enter your full name.");
      return;
    }

    setIsLoading(true);
    isSubmittingRef.current = true;

    try {
      const fullPhoneWithPlus = identifierType === "PHONE" ? currentIdentifier : undefined;
      const { data } = await api.post("/auth/profile/complete", {
        name: fullName.trim(),
        email: profileEmail.trim() || undefined,
        phone: fullPhoneWithPlus,
        gender,
      });

      requireAuthSession(data);
      // Session cookie is set by the backend (httpOnly); the token is not stored (B2).
      setUserBoth(data.user);
      toast.success("Welcome to MyGroupTrip!");
      if (onSuccess) {
        onSuccess(data?.user);
      } else {
        onClose();
      }
    } catch (err: any) {
      setInlineError(formatApiError(err) || "Failed to complete profile.");
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const errorProps = {
    'aria-invalid': !!inlineError,
    'aria-describedby': inlineError ? 'auth-error' : undefined,
  };
  const changeValue = (setter: (value: string) => void) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setter(event.target.value);
    setInlineError(null);
  };
  const maskedTarget = (maskedIdentifier && maskedIdentifier !== currentIdentifier ? maskedIdentifier : '') || (identifierType === 'PHONE'
    ? countryCode + ' ' + cleanPhone.slice(0, 2) + '••••••' + cleanPhone.slice(-2)
    : cleanEmail.replace(/^(.).+(@.+)$/, '$1•••••$2'));
  const fieldProps = { disabled: isLoading, ...errorProps };
  const animation = {
    custom: slideDirection,
    variants: {
      enter: (direction: number) => (reduceMotion ? { opacity: 0 } : { x: `${direction * 100}%`, opacity: 1 }),
      center: { x: '0%', opacity: 1 },
      exit: (direction: number) => (reduceMotion ? { opacity: 0 } : { x: `${direction * -30}%`, opacity: 0 }),
    },
    initial: 'enter',
    animate: 'center',
    exit: 'exit',
    transition: reduceMotion
      ? { duration: 0.12 }
      : { x: { duration: 0.42, ease: [0.32, 0.72, 0, 1] as const }, opacity: { duration: 0.3, ease: 'easeOut' as const } },
  };
  const error = inlineError && <FieldError id="auth-error">{inlineError}</FieldError>;
  const actionProps = { variant: 'primary' as const, size: 'lg' as const, fullWidth: true, loading: isLoading, className: 'label-lg type-emphasized font-bold shrink-0' };
  const stepTwoField = isStepTwoVerified ? (
    <AuthVerifiedValue label={isPhoneSignup ? 'Email' : 'Mobile number'} value={stepTwoTarget}
      isPhone={!isPhoneSignup} disabled={isLoading} onChange={resetStepTwo} />
  ) : (
    <div className="mgt-field">
      <label htmlFor="auth-step-two" className="body-md type-emphasized mgt-field-label">
        {isPhoneSignup ? <>Email <span className={cn('caption', styles.caption)}>(optional)</span></> : 'Mobile number'}
      </label>
      <div className={styles.stepTwo}>
        <div className={styles.inlineRow}>
          <div className="mgt-input-control">
            {!isPhoneSignup && <CountryCodeSelect countries={ALL_COUNTRIES} value={stepTwoCountry} valueMode="country"
              disabled={isLoading || !!stepTwoBusy}
              onChange={event => { setStepTwoCountry(event.target.value as PhoneCountry); resetStepTwo(); }} />}
            <Input id="auth-step-two" variant="mgt" typography="body-sm"
              type={isPhoneSignup ? 'email' : 'tel'} inputMode={isPhoneSignup ? 'email' : 'numeric'}
              autoComplete={isPhoneSignup ? 'email' : 'tel-national'} maxLength={isPhoneSignup ? 254 : 15}
              placeholder={isPhoneSignup ? 'you@example.com' : 'Mobile number'}
              adornment={isPhoneSignup ? undefined : 'phone'}
              value={isPhoneSignup ? regEmail : stepTwoPhone} disabled={isLoading || !!stepTwoBusy}
              aria-invalid={!!stepTwoError} aria-describedby={stepTwoError ? 'auth-step-two-error' : undefined}
              onChange={event => handleStepTwoValueChange(event.target.value)}
              data-testid={isPhoneSignup ? 'step-two-email-input' : 'step-two-phone-input'} />
          </div>
          {stepTwoSentTo !== stepTwoTarget && <Button variant="outline" size="md" type="button"
            disabled={isLoading || !isStepTwoTargetValid} loading={stepTwoBusy === 'send'} loadingText="Sending…"
            onClick={handleSendStepTwoCode}>Send code</Button>}
        </div>
        {stepTwoSentTo === stepTwoTarget ? (
          <AuthInlineCode id="auth-step-two-code" value={stepTwoCode}
            onChange={value => { setStepTwoCode(value); setStepTwoError(null); }}
            onVerify={handleVerifyStepTwoCode} onResend={handleSendStepTwoCode}
            cooldown={stepTwoCooldown} disabled={isLoading || !!stepTwoBusy} verifying={stepTwoBusy === 'verify'}
            hint={isPhoneSignup ? `Code sent to ${stepTwoSentTo}` : `Code sent by SMS to ${stepTwoSentTo}`} />
        ) : (
          <span className={cn('caption', styles.caption)}>
            {isPhoneSignup ? "Add it to get booking tickets by email. We'll send a code to confirm it." : "We'll text you a code to confirm this number."}
          </span>
        )}
        {stepTwoError && <FieldError id="auth-step-two-error">{stepTwoError}</FieldError>}
      </div>
    </div>
  );
  // Focusing a field on open pops the on-screen keyboard over the sheet on touch devices.
  const isTouchDevice = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent
        data-testid="auth-dialog"
        data-auth-state={currentState}
        overlayClassName="bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-out"
        closeButton={<Button variant="ghost" size="icon" className="absolute right-3 top-3 z-10" aria-label="Close">
          <MgtIcon name="close" size={18} /><span className="sr-only">Close</span>
        </Button>}
        onOpenAutoFocus={event => {
          if (!isTouchDevice) return;
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
        }}
        onBackdropClick={() => currentState === 'IDENTIFY' ? onClose() : triggerBackdropNotice()}
        onPointerDownOutside={event => {
          if (currentState !== 'IDENTIFY') { event.preventDefault(); triggerBackdropNotice(); }
        }}
        onInteractOutside={event => {
          if (currentState !== 'IDENTIFY') event.preventDefault();
        }}
        className={cn(styles.dialog, isShaking && 'ring-2 ring-neutral-300 dark:ring-neutral-700')}
      >
        <div className={styles.pullHandle} aria-hidden="true" />
        <AuthModalHeader currentState={currentState} intent={intent} phoneNumber={phoneNumber}
          countryCode={countryCode} identifier={currentIdentifier} maskedIdentifier={maskedIdentifier} />
        <div className={styles.body}>
          <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
            {currentState === 'RECOVER_ACCOUNT' && (
              <AuthStepDiv key="recover" {...animation} className={styles.form}>
                <div className={styles.stack}>
                  <p className={cn('body-sm', styles.caption)}>Your account is deactivated and scheduled for deletion. Restore it only if you want to cancel that request and sign in again.</p>
                  {accountRecovery?.recovery_until && <p className={cn('caption', styles.caption)}>Recovery deadline: {new Date(accountRecovery.recovery_until).toLocaleDateString('en-IN')}</p>}
                  {error}
                </div>
                <div className={styles.stack}>
                  <Button {...actionProps} type="button" onClick={handleRecoverAccount} loadingText="Restoring account…">Restore my account</Button>
                  <Button type="button" variant="outline" fullWidth disabled={isLoading}
                    onClick={() => { setAccountRecovery(null); onClose(); }}>Keep account deactivated</Button>
                </div>
              </AuthStepDiv>
            )}

            {(currentState === 'IDENTIFY' || currentState === 'PHONE_INPUT') && (
              <AuthStepForm key="identify" {...animation} onSubmit={handleContinueIdentifier} className={styles.identify}>
                <div className={styles.stack}>
                  <div>
                    <div className="mgt-field-feedback">
                      <div className="mgt-field mgt-field-compact">
                        <label htmlFor="auth-identifier" className="body-md type-emphasized mgt-field-label heading-h4">Phone number or email</label>
                        <div className="mgt-input-control">
                          {identifierType === 'PHONE' && cleanPhone.length > 0 && <CountryCodeSelect
                            countries={ALL_COUNTRIES} value={phoneCountry} valueMode="country" disabled={isLoading}
                            onChange={event => { setPhoneCountry(event.target.value as PhoneCountry); setInlineError(null); }} />}
                          <Input id="auth-identifier" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
                            placeholder="Your Phone number or Email" maxLength={254} autoFocus={!isTouchDevice} disabled={isLoading} {...errorProps}
                            value={identifierType === 'PHONE' ? phoneNumber : emailInput}
                            onBlur={() => {
                              if (identifierType === 'PHONE' && cleanPhone && !isPhoneValid) {
                                setInlineError(`Enter a valid mobile number for ${ALL_COUNTRIES.find(country => country.isoCode === phoneCountry)?.name || 'the selected country'}.`);
                              } else if (identifierType === 'EMAIL' && cleanEmail) {
                                const emailCheck = validateEmailAddress(cleanEmail);
                                if (!emailCheck.valid) {
                                  setInlineError(emailCheck.error || "Please enter a valid email address.");
                                }
                              }
                            }}
                            onChange={event => {
                              const value = event.target.value;
                              if (/[a-zA-Z@]/.test(value)) {
                                setIdentifierType('EMAIL'); setEmailInput(value); setPhoneNumber(''); setInlineError(null);
                              } else {
                                setIdentifierType('PHONE'); setEmailInput(''); handlePhoneChange(event);
                              }
                            }}
                            variant="mgt" typography="body-sm"
                            adornment={identifierType === 'PHONE' && cleanPhone.length > 0 ? 'phone' : undefined}
                            data-testid={identifierType === 'PHONE' ? 'phone-input' : 'email-input'} />
                        </div>
                      </div>
                      {error}
                    </div>
                    <p className={cn('caption', styles.terms)}>By continuing, you agree to our <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms</a> &amp; <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>
                  </div>
                  <Button {...actionProps} type="submit" disabled={!isIdentifierValid} loadingText="Checking…"
                    data-testid="send-otp-btn">Continue</Button>
                </div>
                <div className={cn('body-sm', styles.divider)}>or continue with</div>
                <div className={styles.socialRow}>
                  {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
                    <GoogleSignInButton
                      variant="squircle"
                      phone={identifierType === "PHONE" && isPhoneValid ? currentIdentifier : undefined}
                      onSuccessCustom={data => {
                        if (data?.user) setUserBoth(data.user);
                        if (onSuccess) onSuccess(data?.user); else onClose();
                      }}
                    />
                  )}
                  <AppleSignInButton
                    variant="squircle"
                    text="continue_with"
                    phone={identifierType === "PHONE" && isPhoneValid ? currentIdentifier : undefined}
                    onSuccessCustom={data => {
                      if (data?.user) setUserBoth(data.user);
                      if (onSuccess) onSuccess(data?.user); else onClose();
                    }}
                  />
                </div>
              </AuthStepForm>
            )}

            {(currentState === 'PASSWORD' || currentState === 'PASSWORD_INPUT') && (
              <AuthStepForm key="password" {...animation} onSubmit={handleLoginWithPassword} className={styles.form}>
                <div className={cn(styles.stack, styles.passwordStack)}>
                  <AuthIdentity target={maskedTarget} isPhone={identifierType === 'PHONE'} disabled={isLoading}
                    onChange={() => { setCurrentState('IDENTIFY'); setPassword(''); setInlineError(null); }} />
                  <div className="mgt-field">
                    <div className="mgt-field-feedback">
                      <AuthField {...fieldProps} id="auth-password" label="Enter password" placeholder="Your Password"
                        autoComplete="current-password" value={password} onChange={changeValue(setPassword)} autoFocus required
                        passwordVisible={showPassword} onTogglePassword={() => setShowPassword(!showPassword)} />
                      {error}
                    </div>
                    <Button variant="link" size="sm" type="button" disabled={isLoading} onClick={handleForgotPassword}
                      className={cn('secondary-caption font-secondary font-medium', styles.textButton, styles.forgot)}>Forgot password?</Button>
                  </div>
                </div>
                <Button {...actionProps} type="submit" disabled={!password} loadingText="Signing in…">Continue</Button>
              </AuthStepForm>
            )}

            {(currentState === 'NEW_ACCOUNT_OTP' || currentState === 'FORGOT_PASSWORD_OTP') && (
              <AuthStepDiv key={currentState} {...animation} className={styles.form}>
                <div>
                  <AuthIdentity target={maskedTarget} isPhone={identifierType === 'PHONE'} disabled={isLoading}
                    changeLabel={currentState === 'FORGOT_PASSWORD_OTP' ? 'Back' : 'Change'}
                    onChange={() => {
                      setCurrentState(currentState === 'FORGOT_PASSWORD_OTP' ? 'PASSWORD' : 'IDENTIFY');
                      setOtpCode(''); setInlineError(null);
                    }} />
                  <AuthOtp value={otpCode} onChange={value => { setOtpCode(value); setInlineError(null); }}
                    onPaste={handleOtpPaste} disabled={isLoading} cooldown={resendCooldown} invalid={!!inlineError}
                    error={error}
                    onResend={() => handleResendOtp('11')} />
                  {currentState === 'NEW_ACCOUNT_OTP' && canUsePassword && (
                    <Button variant="link" size="sm" type="button" disabled={isLoading}
                      onClick={() => { setPassword(''); setOtpCode(''); setInlineError(null); setCurrentState('PASSWORD'); }}
                      className={cn('caption font-medium', styles.textButton)}>Use password instead</Button>
                  )}
                </div>
                <Button {...actionProps} type="button" disabled={otpCode.length !== 6} loadingText="Verifying…"
                  onClick={() => currentState === 'NEW_ACCOUNT_OTP' ? handleVerifyNewAccountOtp(otpCode) : handleVerifyForgotOtp(otpCode)}>Verify code</Button>
              </AuthStepDiv>
            )}

            {(currentState === 'NEW_ACCOUNT_PASSWORD' || currentState === 'REGISTER_INPUT') && (
              <AuthStepForm key="register" {...animation} onSubmit={handleCreateNewAccount} className={styles.form}>
                <div className={styles.stack}>
                  <AuthField {...fieldProps} id="auth-name" label="Full name" placeholder="Your Full Name"
                    value={regName} onChange={changeValue(setRegName)} autoComplete="name" autoFocus required data-testid="profile-name-input" />
                  <AuthVerifiedValue label={isPhoneSignup ? 'Mobile number' : 'Email'} value={currentIdentifier} isPhone={isPhoneSignup} />
                  {stepTwoField}
                  <AuthField {...fieldProps} id="auth-reg-password" label="Password (min 5 characters)"
                    placeholder="At least 5 characters" value={regPassword} onChange={changeValue(setRegPassword)}
                    autoComplete="new-password" required minLength={5} passwordVisible={showRegPassword}
                    onTogglePassword={() => setShowRegPassword(!showRegPassword)} />
                  <AuthField {...fieldProps} id="auth-reg-confirm" label="Confirm password" placeholder="At least 5 characters"
                    value={regConfirmPassword} onChange={changeValue(setRegConfirmPassword)} autoComplete="new-password" required
                    passwordVisible={showRegPassword} onTogglePassword={() => setShowRegPassword(!showRegPassword)} />
                  {error}
                </div>
                <Button {...actionProps} type="submit"
                  disabled={!regName.trim() || !regPassword || !regConfirmPassword || !isStepTwoSatisfied || !!stepTwoBusy}
                  loadingText="Creating account…">Create account &amp; continue</Button>
              </AuthStepForm>
            )}

            {currentState === 'NEW_ACCOUNT_PROFILE' && (
              <AuthStepForm key="phone-profile" {...animation} onSubmit={handleCreateTravelerAccount} className={styles.form}>
                <div className={styles.stack}>
                  <div className={styles.progress} aria-hidden="true">
                    <span className={styles.progressDone} /><span className={styles.progressDone} />
                  </div>
                  <p className={cn('caption', styles.caption)}>Step 2 of 2</p>
                  <fieldset className="mgt-field">
                    <legend className="body-md type-emphasized mgt-field-label">Gender</legend>
                    <div className={styles.gender}>
                      {([{ id: 'male', label: 'Male' }, { id: 'female', label: 'Female' }, { id: 'other', label: 'Other' }] as const).map(item =>
                        <button type="button" key={item.id} className={styles.genderCard} aria-label={item.label} aria-pressed={regGender === item.id}
                          disabled={isLoading} onClick={() => { setRegGender(item.id); setInlineError(null); }}>
                          <span className={styles.genderAvatar}><GenderAvatar gender={item.id} /></span>
                        </button>)}
                    </div>
                  </fieldset>
                  <AuthField {...fieldProps} id="auth-phone-name" label="Full name" placeholder="Your full name"
                    value={regName} onChange={changeValue(setRegName)} autoComplete="name" autoFocus={!isTouchDevice}
                    required data-testid="profile-name-input" />
                  <AuthField {...fieldProps} id="auth-dob" label="Date of birth" type="date" value={regDob}
                    onChange={changeValue(setRegDob)} min={minDob} max={maxDob} autoComplete="bday" required
                    data-testid="profile-dob-input" />
                  {!isPhoneSignup && stepTwoField}
                  {error}
                </div>
                <Button {...actionProps} type="submit"
                  disabled={regName.trim().length < 2 || !regDob || !regGender || !registrationToken || (!isPhoneSignup && !isStepTwoVerified)}
                  loadingText="Creating account…" data-testid="profile-submit-btn">Complete profile &amp; continue</Button>
              </AuthStepForm>
            )}

            {currentState === 'FORGOT_PASSWORD_RESET' && (
              <AuthStepForm key="reset" {...animation} onSubmit={handleResetPassword} className={styles.form}>
                <div className={styles.stack}>
                  <AuthField {...fieldProps} id="auth-reset-password" label="Enter new password (min 5 chars)" placeholder="At least 5 characters"
                    value={newPassword} onChange={changeValue(setNewPassword)} autoFocus autoComplete="new-password" required minLength={5}
                    passwordVisible={showNewPassword} onTogglePassword={() => setShowNewPassword(!showNewPassword)} />
                  <AuthField {...fieldProps} id="auth-reset-confirm" label="Confirm password" placeholder="At least 5 characters"
                    value={confirmNewPassword} onChange={changeValue(setConfirmNewPassword)} autoComplete="new-password" required
                    passwordVisible={showNewPassword} onTogglePassword={() => setShowNewPassword(!showNewPassword)} />
                  {error}
                </div>
                <Button {...actionProps} type="submit" disabled={!newPassword || !confirmNewPassword} loadingText="Updating password…">Continue</Button>
              </AuthStepForm>
            )}

            {currentState === 'PROFILE_COMPLETE' && (
              <AuthStepForm key="profile" {...animation} onSubmit={handleCompleteProfile} className={styles.form}>
                <div className={styles.stack}>
                  <AuthField {...fieldProps} id="auth-profile-name" label="Full name" placeholder="Enter your name"
                    value={fullName} onChange={changeValue(setFullName)} autoFocus autoComplete="name" required data-testid="profile-name-input" />
                  <fieldset className="mgt-field">
                    <legend className="body-md type-emphasized mgt-field-label">Gender <span className={cn('caption', styles.caption)}>(optional)</span></legend>
                    <div className={styles.gender}>
                      {[{ id: 'male', label: 'Male' }, { id: 'female', label: 'Female' }, { id: 'other', label: 'Other' },
                      { id: 'prefer_not_to_say', label: 'Prefer not' }].map(item =>
                        <Button variant={gender === item.id ? 'secondary' : 'outline'} size="sm" key={item.id} type="button" aria-pressed={gender === item.id} disabled={isLoading} onClick={() => setGender(item.id)}>{item.label}</Button>)}
                    </div>
                  </fieldset>
                  <AuthField {...fieldProps} id="auth-profile-email" label="Email address (optional)"
                    type="email" placeholder="you@example.com" value={profileEmail} onChange={changeValue(setProfileEmail)}
                    autoComplete="email" data-testid="profile-email-input" />
                  {error}
                </div>
                <Button {...actionProps} type="submit" disabled={fullName.trim().length < 2} loadingText="Saving profile…"
                  data-testid="profile-submit-btn">Finish &amp; Continue</Button>
              </AuthStepForm>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
};
