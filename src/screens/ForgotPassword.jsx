import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import AuthLayout from "@/components/AuthLayout";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";

// Three steps, one page, no route juggling:
//   "email" -> request an OTP
//   "otp"   -> verify the OTP, receive a reset_token
//   "reset" -> use the reset_token to set a new password
export default function ForgotPassword() {
  const nav = useNavigate();
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const trimmed = email.trim();
      const isEmail = trimmed.includes("@");
      const payload = isEmail
        ? { identifier: trimmed, email: trimmed }
        : { identifier: trimmed, phone: trimmed };
      await api.post("/auth/forgot-password", payload);
      toast.success(isEmail ? "If an account exists, we sent a code to that email." : "Verification code sent to your mobile number.");
      setResendIn(30);
      setStep("otp");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const trimmed = email.trim();
      const isEmail = trimmed.includes("@");
      const payload = isEmail
        ? { identifier: trimmed, email: trimmed, otp }
        : { identifier: trimmed, phone: trimmed, otp };
      const { data } = await api.post("/auth/verify-otp", payload);
      setResetToken(data.reset_token);
      toast.success("Code verified. Set your new password.");
      setStep("reset");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setBusy(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    if (!password || password.length < 5) {
      toast.error("Password must be at least 5 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token: resetToken, password });
      toast.success("Password reset. Sign in with your new password.");
      setResendIn(0);
      nav("/login");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div className="flex-1 flex md:items-center justify-center p-6 relative">
        <div className="absolute top-6 right-6">
        </div>

        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden font-brand text-2xl font-black tracking-tighter inline-block mb-5">
            MyGroupTrip<span className="text-[#FF3B30]">.</span>
          </Link>

          {/* ---------------------------------------------------- STEP 1 */}
          {step === "email" && (
            <>
              <h1 className="lp-display text-3xl font-black tracking-tighter text-center md:text-start">
                Forgot your <span className="lp-gradient-text">password?</span>
              </h1>
              <p className="text-muted-foreground mt-2 text-center md:text-start">
                Enter your email address or mobile number and we'll send you a 6-digit code to reset it.
              </p>

              <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
                <form onSubmit={sendCode} className="space-y-5">
                  <div>
                    <Label htmlFor="email">Email address or mobile number</Label>
                    <Input
                      id="email"
                      type="text"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 mt-1"
                      placeholder="Enter your email or mobile number"
                      data-testid="forgot-email-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={busy}
                    className="lp-btn-primary lp-btn-block h-12"
                    data-testid="forgot-submit-btn"
                  >
                    {busy ? "Sending…" : (
                      <>Send code <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back to Sign In
                  </Link>
                </div>
              </div>
            </>
          )}

          {/* ----------------------------------------------------- STEP 2 */}
          {step === "otp" && (
            <>
              <h1 className="lp-display text-3xl font-black tracking-tighter text-center md:text-start">
                Enter your <span className="lp-gradient-text">code.</span>
              </h1>
              <p className="text-muted-foreground mt-2 text-center md:text-start">
                We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
              </p>

              <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
                <form onSubmit={verifyCode} className="space-y-5">
                  <div>
                    <Label htmlFor="otp">6-digit code</Label>
                    <Input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="h-12 mt-1 text-center text-lg tracking-[0.4em] font-semibold"
                      placeholder=""
                      data-testid="verify-otp-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={busy || otp.length !== 6}
                    className="lp-btn-primary lp-btn-block h-12"
                    data-testid="verify-otp-submit-btn"
                  >
                    {busy ? "Verifying…" : (
                      <>Verify code <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </Button>
                </form>

                <div className="mt-6 flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-4 w-4" /> Change email
                  </button>
                  <button
                    type="button"
                    onClick={sendCode}
                    disabled={busy || resendIn > 0}
                    className="font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                    data-testid="resend-otp-btn"
                  >
                    {resendIn > 0 ? `Resend code (${resendIn}s)` : "Resend code"}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ----------------------------------------------------- STEP 3 */}
          {step === "reset" && (
            <>
              <h1 className="lp-display text-3xl font-black tracking-tighter text-center md:text-start">
                Set a new <span className="lp-gradient-text">password.</span>
              </h1>
              <p className="text-muted-foreground mt-2 text-center md:text-start">Make it something you'll remember this time.</p>

              <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
                <form onSubmit={doReset} className="space-y-4">
                  <div>
                    <Label htmlFor="password">New password (min 5 chars)</Label>
                    <div className="relative mt-1">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={5}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 pr-11"
                        data-testid="reset-password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-0 top-0 h-12 w-11 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        data-testid="reset-toggle-password-visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="confirm">Confirm password</Label>
                    <Input
                      id="confirm"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={5}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="h-12 mt-1"
                      data-testid="reset-confirm-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={busy}
                    className="lp-btn-primary lp-btn-block h-12"
                    data-testid="reset-submit-btn"
                  >
                    {busy ? "Saving…" : (
                      <>Reset password <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back to Sign In
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}