import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import AuthLayout from "@/components/AuthLayout";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";

export default function ResetPassword() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  // Prefer the session-carried token (from the OTP verify flow); keep the query
  // param only as a legacy fallback for older emailed links.
  const token = sp.get("token") || sessionStorage.getItem("mgt_reset_token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error("Missing reset link — start over from the forgot password page.");
      return;
    }
    if (password.length < 5) {
      toast.error("Password must be at least 5 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      sessionStorage.removeItem("mgt_reset_token");
      toast.success("Password reset. Sign in with your new password.");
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

          <h1 className="lp-display text-3xl font-black tracking-tighter text-center md:text-start">
            Set a new <span className="lp-gradient-text">password.</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-center md:text-start">Make it something you'll remember this time.</p>

          <div className="mt-4 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
            <form onSubmit={onSubmit} className="space-y-4">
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
        </div>
      </div>
    </AuthLayout>
  );
}