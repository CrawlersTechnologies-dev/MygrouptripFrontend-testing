import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AlertTriangle, ShieldAlert, Loader2, CheckCircle2, Clock, LogOut } from "lucide-react";
import { confirmDeleteAccount, requestDeleteAccountOtp } from "@/lib/api";

const DELETION_REASONS = [
  { id: "no_longer_use", label: "I no longer use MyGroupTrip", icon: "👋" },
  { id: "technical_problems", label: "Technical problems or bugs", icon: "🛠️" },
  { id: "privacy_concerns", label: "Privacy concerns", icon: "🔒" },
  { id: "another_platform", label: "I found another platform", icon: "🌐" },
  { id: "not_meeting_needs", label: "Platform doesn't meet my needs", icon: "⚡" },
  { id: "other", label: "Other reason", icon: "💬" },
];

export function DeleteAccountModal({ open, onOpenChange, onDeactivationComplete }) {
  const [selectedReason, setSelectedReason] = useState("");
  const [otherReasonText, setOtherReasonText] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [completedInfo, setCompletedInfo] = useState(null);

  const isFormValid = selectedReason !== "" && (selectedReason !== "other" || otherReasonText.trim().length > 0) && acknowledged;

  const handleClose = () => {
    if (completedInfo) {
      if (onDeactivationComplete) onDeactivationComplete();
    }
    setSelectedReason("");
    setOtherReasonText("");
    setAcknowledged(false);
    setOtpSent(false);
    setOtp("");
    setCompletedInfo(null);
    onOpenChange(false);
  };

  const errorMessage = (err, fallback) =>
    err?.response?.data?.detail || err?.response?.data?.message || err?.message || fallback;

  const handleSendOtp = async () => {
    if (!isFormValid) return;
    setLoading(true);
    try {
      await requestDeleteAccountOtp();
      setOtpSent(true);
      toast.success("We sent a 6-digit code to your registered email.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't send the verification code."));
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async () => {
    if (!isFormValid || !/^\d{6}$/.test(otp)) return;
    setLoading(true);
    const finalReason = selectedReason === "other" ? otherReasonText.trim() : selectedReason;

    try {
      const res = await confirmDeleteAccount("DELETE", otp, finalReason);

      if (res?.success && res?.status === "PENDING_DELETION") {
        toast.success("Account deactivated. You have 30 days to recover it.");
        setCompletedInfo({
          recovery_until: res.recovery_until,
        });
      } else {
        toast.error(res?.message || "Failed to deactivate account.");
      }
    } catch (err) {
      toast.error(errorMessage(err, "Error processing account deactivation."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl p-6 md:p-8 font-sans space-y-6 shadow-2xl border border-border">
        {completedInfo ? (
          /* Post-Deactivation Screen */
          <div className="space-y-6 text-center py-4 font-sans">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
              <Clock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold font-display text-foreground">Your Account Has Been Deactivated</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                Your account is scheduled for permanent deletion on:
              </p>
              <p className="text-base font-extrabold text-amber-600 dark:text-amber-400 font-mono bg-amber-500/10 py-2 px-4 rounded-xl inline-block border border-amber-500/20">
                {new Date(completedInfo.recovery_until).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 text-left text-xs space-y-2">
              <span className="font-bold text-foreground block">30-Day Recovery Period:</span>
              <p className="text-muted-foreground leading-relaxed text-[11px]">
                You can recover your account anytime before this date simply by logging back in. After 30 days, your personal information will be permanently anonymized or deleted.
              </p>
            </div>

            <Button
              onClick={handleClose}
              className="w-full rounded-xl min-h-[44px] bg-primary text-primary-foreground font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Back to Login
            </Button>
          </div>
        ) : (
          /* Multi-step Deactivation Form */
          <>
            <DialogHeader className="space-y-2 border-b border-border/60 pb-4">
              <div className="flex items-center justify-between">
                <Badge variant="destructive" className="text-[10px] font-extrabold px-2.5 py-0.5 uppercase tracking-wide flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> 30-Day Recovery Policy
                </Badge>
              </div>

              <DialogTitle className="text-xl font-bold font-display text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Delete Account Confirmation
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                Your account will be deactivated immediately. You will have <strong className="text-foreground font-bold">30 days to recover it</strong> before permanent anonymization begins.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 text-xs">
              {/* Step 1: Reason Selection */}
              <div className="space-y-2.5">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-extrabold">1</span>
                  <span>Why are you leaving MyGroupTrip? *</span>
                </Label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {DELETION_REASONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedReason(r.id)}
                      className={`p-3 rounded-xl border text-left text-xs flex items-center gap-2.5 transition-all ${
                        selectedReason === r.id
                          ? "border-destructive bg-destructive/10 font-bold text-destructive shadow-xs ring-1 ring-destructive/40"
                          : "border-border/70 hover:bg-muted/40 text-foreground bg-card"
                      }`}
                    >
                      <span className="text-base shrink-0">{r.icon}</span>
                      <span className="line-clamp-1 flex-1">{r.label}</span>
                    </button>
                  ))}
                </div>

                {selectedReason === "other" && (
                  <Textarea
                    placeholder="Please tell us more about why you are deleting your account..."
                    value={otherReasonText}
                    onChange={(e) => setOtherReasonText(e.target.value)}
                    className="text-xs rounded-xl mt-2 bg-background border-border min-h-[80px]"
                  />
                )}
              </div>

              {/* Step 2: Policy Terms Acknowledgment */}
              <div className="space-y-2.5 pt-1">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-extrabold">2</span>
                  <span>Account Deactivation Terms *</span>
                </Label>

                <label
                  className={`p-4 rounded-xl border text-xs text-foreground flex items-start gap-3 cursor-pointer transition-all ${
                    acknowledged ? "bg-amber-500/15 border-amber-500/40" : "bg-muted/30 border-border/60 hover:bg-muted/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-amber-600 rounded shrink-0 cursor-pointer"
                  />
                  <div className="space-y-1">
                    <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                      I understand my account will be scheduled for deletion.
                    </span>
                    <span className="text-[11px] text-muted-foreground block leading-relaxed">
                      Deactivating will log you out immediately. You can recover your account anytime within 30 days by logging back in. Financial & booking audit records will be retained for legal integrity.
                    </span>
                  </div>
                </label>
              </div>

              {otpSent && (
                <div className="space-y-2.5 pt-1">
                  <Label htmlFor="delete-account-otp" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-extrabold">3</span>
                    <span>Enter the 6-digit code sent to your email *</span>
                  </Label>
                  <Input
                    id="delete-account-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="h-11 rounded-xl text-center font-mono text-base tracking-[0.4em]"
                    data-testid="delete-account-otp"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="text-[11px] font-bold text-primary hover:underline disabled:opacity-50"
                  >
                    Resend code
                  </button>
                </div>
              )}
            </div>

            {/* Footer Action */}
            <DialogFooter className="pt-3 border-t border-border/60">
              <Button
                type="button"
                variant="destructive"
                onClick={otpSent ? handleDeactivate : handleSendOtp}
                disabled={!isFormValid || loading || (otpSent && otp.length !== 6)}
                className="w-full rounded-xl text-xs font-bold h-11 gap-2 disabled:opacity-40 shadow-md"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                {otpSent ? "Verify & Schedule Deletion" : "Send Verification Code"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
