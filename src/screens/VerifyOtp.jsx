import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import AuthLayout from "@/components/AuthLayout";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function VerifyOtp() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const identifier = sp.get("identifier") || sp.get("email") || sp.get("phone") || "";
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!identifier) {
      toast.error("Missing account identifier — start over from the forgot password page.");
      return;
    }
    setBusy(true);
    try {
      // Password-reset flow — backend endpoint is /auth/verify-otp.
      const isEmail = identifier.includes("@");
      const payload = isEmail
        ? { identifier, email: identifier, otp }
        : { identifier, phone: identifier, otp };
      const { data } = await api.post("/auth/verify-otp", payload);
      // Carry the reset token in sessionStorage, never in the URL (logs/history).
      sessionStorage.setItem("mgt_reset_token", data.reset_token);
      toast.success("Code verified. Set your new password.");
      nav("/reset-password");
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

          <h1 className="lp-display text-3xl font-black tracking-tighter text-center md:text-start">
            Enter your <span className="lp-gradient-text">code.</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            {identifier ? (
              <>We sent a 6-digit code to <span className="font-medium text-foreground">{identifier}</span>.</>
            ) : (
              "Enter the 6-digit code we sent you."
            )}
          </p>

          <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
            <form onSubmit={onSubmit} className="space-y-5">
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

            <div className="mt-6 text-center">
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="h-4 w-4" /> Didn't get a code? Resend
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}