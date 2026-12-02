import React, { useState, useEffect } from "react";
import { getAdminHosts, reviewAdminHostKyc, deleteAdminHost, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Building2, ShieldCheck, CheckCircle2, XCircle, Clock, FileText, Check, Trash2, UserMinus, AlertTriangle } from "lucide-react";

export default function AdminHosts() {
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedKyc, setSelectedKyc] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [hostToDelete, setHostToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHosts = async () => {
    try {
      setLoading(true);
      const data = await getAdminHosts(statusFilter);
      const hostOnly = (data || []).filter(
        (h) =>
          h.professional_type !== "TOUR_OPERATOR" &&
          h.host_type !== "business"
      );
      setHosts(hostOnly);
    } catch (err) {
      toast.error("Failed to load host applications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHosts();
  }, [statusFilter]);

  const handleReviewAction = async (action) => {
    if (!selectedKyc) return;
    if (action === "reject" && !rejectionReason.trim()) {
      toast.error("Please enter a rejection reason before rejecting the application.");
      return;
    }
    const targetHostId = selectedKyc.host_id || selectedKyc.user_id || selectedKyc.kyc_id;
    if (!targetHostId) {
      toast.error("Host ID missing for application");
      return;
    }
    try {
      setReviewing(true);
      await reviewAdminHostKyc(targetHostId, action, rejectionReason);
      toast.success(`Host application ${action}d successfully`);
      setSelectedKyc(null);
      setRejectionReason("");
      fetchHosts();
    } catch (err) {
      const errorMsg = formatApiError(err) || err?.response?.data?.detail || "Failed to update host application status";
      toast.error(errorMsg);
    } finally {
      setReviewing(false);
    }
  };

  const handleDeleteHost = async () => {
    if (!hostToDelete) return;
    const targetHostId = hostToDelete.host_id || hostToDelete.user_id || hostToDelete.kyc_id;
    try {
      setDeleting(true);
      await deleteAdminHost(targetHostId);
      toast.success("Host account deleted. User role reset to standard USER.");
      setHostToDelete(null);
      setSelectedKyc(null);
      fetchHosts();
    } catch (err) {
      const errorMsg = formatApiError(err) || "Failed to delete host account.";
      toast.error(errorMsg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary" /> Host Management & Onboarding Applications
          </h1>
          <p className="text-xs text-muted-foreground">Review incoming event host applications, KYC documents, and payout bank accounts.</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <Card className="p-4 rounded-2xl border border-border flex gap-2">
        {["all", "pending", "verified", "failed"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? "default" : "outline"}
            onClick={() => setStatusFilter(st)}
            className="rounded-xl text-xs capitalize"
          >
            {st}
          </Button>
        ))}
      </Card>

      {/* Applications List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">Loading host applications...</div>
        ) : hosts.length === 0 ? (
          <Card className="p-12 text-center text-xs text-muted-foreground rounded-2xl border-dashed">
            No host applications found matching filter.
          </Card>
        ) : (
          hosts.map((h) => {
            const activeBanks = (h.bank_accounts || []).filter((b) => !b.is_deleted);
            const primaryBank = activeBanks.find((b) => b.is_primary) || activeBanks[0];
            const panVal = h.kyc?.pan_number || h.draft_data?.panNumber || h.pan_number || "N/A";
            const bankAccVal = primaryBank?.bank_account_number || h.draft_data?.bankAccountNumber || h.bank_account_number || "N/A";
            const ifscVal = primaryBank?.ifsc_code || h.draft_data?.ifscCode || h.ifsc_code || "N/A";
            const hostNameVal = h.draft_data?.fullName || h.full_name || h.business_name || h.display_name || h.user?.name || "Host Applicant";

            return (
              <Card key={h.host_id || h.kyc_id} className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold font-display text-sm">
                      {h.professional_type === "TOUR_OPERATOR" ? "🏢" : h.host_type === "business" ? "🏢" : "👤"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground font-sans">{hostNameVal}</span>
                        {h.professional_type === "TOUR_OPERATOR" && (
                          <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold py-0 px-1.5 rounded-md">
                            🏢 Tour Operator
                          </Badge>
                        )}
                      </div>


                      <div className="text-[11px] text-muted-foreground font-sans">
                        {h.user?.email} {h.legal_business_name && `• Legal: ${h.legal_business_name}`}
                      </div>
                    </div>
                  </div>

                  <Badge
                    className={`text-[11px] font-bold px-3 py-1 ${h.status === "approved" || h.status === "verified"
                      ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                      : h.status === "pending" || h.status === "submitted" || h.status === "under_review"
                        ? "bg-amber-500/15 text-amber-600 border-amber-500/30"
                        : "bg-red-500/15 text-red-600 border-red-500/30"
                      }`}
                  >
                    {h.status === "approved" || h.status === "verified"
                      ? "🟢 Verified Host"
                      : h.status === "pending" || h.status === "submitted" || h.status === "under_review"
                        ? "🟡 Under Review"
                        : "🔴 Rejected"}
                  </Badge>
                </div>

                {/* Status & Verification Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs bg-muted/20 p-3 rounded-xl">
                  <div>
                    <span className="text-muted-foreground font-semibold block font-sans">KYC Status</span>
                    <span className="font-bold text-foreground capitalize font-sans">{h.kyc?.pan_status || (h.status === "approved" ? "Verified" : h.status)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold block font-sans">Bank Status</span>
                    <span className="font-bold text-foreground capitalize font-sans">{primaryBank?.verification_status || "Not verified"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold block font-sans">Events Count</span>
                    <span className="font-mono font-bold text-primary">{h.events_count || h.events?.length || 0} Events</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold block font-sans">PAN / Account</span>
                    <span className="font-mono font-bold text-foreground">{panVal} / {bankAccVal}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground font-semibold block font-sans">Submitted Date</span>
                    <span className="font-semibold text-foreground font-sans">{h.submitted_at ? new Date(h.submitted_at).toLocaleDateString() : "N/A"}</span>
                  </div>
                </div>

                {/* Rejection Reason Alert Box on Host Card */}
                {h.status === "rejected" && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs space-y-1 font-sans">
                    <span className="font-bold text-destructive flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Rejection Reason:
                    </span>
                    <p className="text-foreground/90 font-medium pl-5">
                      {h.rejection_reason || "PAN / Aadhaar document image is unclear or invalid. Please re-upload."}
                    </p>
                  </div>
                )}

                {/* Review Action Buttons */}
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setHostToDelete({ ...h, hostNameVal })}
                    className="rounded-xl text-xs font-bold text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5"
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Delete Host Account
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedKyc({ ...h, hostNameVal, panVal, bankAccVal, ifscVal, activeBanks, primaryBank });
                      setRejectionReason(h.rejection_reason || "");
                    }}
                    className="rounded-xl text-xs font-bold font-sans"
                  >
                    Review Details & Decisions
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Review Dialog */}
      {selectedKyc && (
        <Dialog open={Boolean(selectedKyc)} onOpenChange={() => setSelectedKyc(null)}>
          <DialogContent className="rounded-2xl p-6 max-w-xl space-y-4 max-h-[90vh] overflow-y-auto font-sans">
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-display flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" /> Host KYC & Document Inspection
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              {/* Existing Rejection Reason Callout Banner if status is rejected */}
              {(selectedKyc.status === "rejected" || selectedKyc.rejection_reason) && (
                <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> Application Status: Rejected 🔴
                  </div>
                  <p className="text-foreground/90 font-medium pl-5">
                    <strong>Previous Reason:</strong> {selectedKyc.rejection_reason || "Documents unclear or unverified."}
                  </p>
                </div>
              )}

              {/* Host Profile Info */}
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 space-y-1.5 text-xs">
                <div className="font-bold text-sm text-foreground">{selectedKyc.hostNameVal || selectedKyc.full_name || selectedKyc.business_name || selectedKyc.display_name}</div>
                <div className="text-muted-foreground">Document Type: <strong className="uppercase font-mono text-foreground">{selectedKyc.kyc?.doc_type || selectedKyc.doc_type || "pan"}</strong></div>
                {(selectedKyc.kyc?.pan_number || selectedKyc.panVal) && (
                  <div className="text-muted-foreground">PAN Number: <strong className="font-mono text-foreground">{selectedKyc.kyc?.pan_number || selectedKyc.panVal}</strong></div>
                )}
                {selectedKyc.kyc?.aadhaar_number && (
                  <div className="text-muted-foreground">Aadhaar Number: <strong className="font-mono text-foreground">{selectedKyc.kyc.aadhaar_number}</strong></div>
                )}
                <div className="text-muted-foreground flex items-center gap-1.5 flex-wrap">
                  <span>Bank Details:</span>
                  <strong className="font-mono text-foreground">
                    {selectedKyc.primaryBank?.bank_name || selectedKyc.bank_name || "Bank"} - {selectedKyc.bankAccVal} ({selectedKyc.ifscVal})
                  </strong>
                  {selectedKyc.primaryBank?.account_holder_name && (
                    <span className="text-[11px] text-muted-foreground">({selectedKyc.primaryBank.account_holder_name})</span>
                  )}
                  {selectedKyc.primaryBank?.is_primary && (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[9px] font-bold py-0 px-1.5 rounded-sm">
                      Primary
                    </Badge>
                  )}
                  {selectedKyc.primaryBank?.verification_status && (
                    <Badge
                      variant="outline"
                      className={`text-[9px] uppercase font-bold px-1 py-0 rounded-sm ${
                        selectedKyc.primaryBank.verification_status === "verified"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                          : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                      }`}
                    >
                      {selectedKyc.primaryBank.verification_status}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Uploaded Photos & Documents Section */}
              <div className="space-y-2">
                <label className="font-bold text-foreground block text-xs">Uploaded KYC Photos & Documents:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Front Identity Document (PAN / Aadhaar Front) */}
                  {(selectedKyc.kyc?.identity_proof_url || selectedKyc.identity_proof_url || selectedKyc.documents?.find(d => d.doc_type === "pan" || d.doc_type === "aadhaar_front")?.file_url) ? (
                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                      <div className="font-bold text-[11px] text-foreground flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-primary" /> Front Document Image
                      </div>
                      <a
                        href={selectedKyc.kyc?.identity_proof_url || selectedKyc.identity_proof_url || selectedKyc.documents?.find(d => d.doc_type === "pan" || d.doc_type === "aadhaar_front")?.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-border/60 hover:opacity-90 transition-opacity bg-muted"
                      >
                        <img
                          src={selectedKyc.kyc?.identity_proof_url || selectedKyc.identity_proof_url || selectedKyc.documents?.find(d => d.doc_type === "pan" || d.doc_type === "aadhaar_front")?.file_url}
                          alt="Front Document"
                          className="w-full h-32 object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <div className="p-2 text-center text-[10px] font-bold text-primary hover:underline bg-muted/60">
                          View Full High-Res Document 🔗
                        </div>
                      </a>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-dashed border-border text-center text-[11px] text-muted-foreground flex flex-col items-center justify-center min-h-[120px]">
                      <FileText className="w-6 h-6 text-muted-foreground/50 mb-1" />
                      <span>No Front Document Uploaded</span>
                    </div>
                  )}

                  {/* Back Address Document (Aadhaar Back) */}
                  {(selectedKyc.kyc?.address_proof_url || selectedKyc.address_proof_url || selectedKyc.documents?.find(d => d.doc_type === "aadhaar_back")?.file_url) ? (
                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                      <div className="font-bold text-[11px] text-foreground flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-primary" /> Back Document Image (Address)
                      </div>
                      <a
                        href={selectedKyc.kyc?.address_proof_url || selectedKyc.address_proof_url || selectedKyc.documents?.find(d => d.doc_type === "aadhaar_back")?.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-border/60 hover:opacity-90 transition-opacity bg-muted"
                      >
                        <img
                          src={selectedKyc.kyc?.address_proof_url || selectedKyc.address_proof_url || selectedKyc.documents?.find(d => d.doc_type === "aadhaar_back")?.file_url}
                          alt="Back Document"
                          className="w-full h-32 object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <div className="p-2 text-center text-[10px] font-bold text-primary hover:underline bg-muted/60">
                          View Full High-Res Document 🔗
                        </div>
                      </a>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-dashed border-border text-center text-[11px] text-muted-foreground flex flex-col items-center justify-center min-h-[120px]">
                      <FileText className="w-6 h-6 text-muted-foreground/50 mb-1" />
                      <span>No Back Document Required / Uploaded</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Rejection Reason (required if rejecting):</label>
                <Input
                  placeholder="e.g. PAN document image is blurry. Please re-upload a clear copy."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="h-10 text-xs rounded-xl border-border bg-background"
                />
              </div>
            </div>

            <DialogFooter className="flex flex-wrap gap-2 pt-2">
              <Button
                variant="outline"
                disabled={reviewing}
                onClick={() => {
                  const target = selectedKyc;
                  setSelectedKyc(null);
                  setHostToDelete(target);
                }}
                className="rounded-xl text-xs font-bold text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5"
              >
                <UserMinus className="w-3.5 h-3.5" /> Delete Host & Reset Role
              </Button>

              <Button
                variant="destructive"
                disabled={reviewing}
                onClick={() => handleReviewAction("reject")}
                className="rounded-xl text-xs flex-1 font-bold"
              >
                {reviewing ? "Rejecting..." : "Reject Application"}
              </Button>
              <Button
                onClick={() => handleReviewAction("approve")}
                disabled={reviewing}
                className="rounded-xl text-xs flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                {reviewing ? "Approving..." : "Approve & Enable Hosting 🟢"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Host Confirmation Dialog Modal */}
      {hostToDelete && (
        <Dialog open={Boolean(hostToDelete)} onOpenChange={() => setHostToDelete(null)}>
          <DialogContent className="rounded-2xl p-6 max-w-md space-y-4 font-sans">
            <DialogHeader className="space-y-2">
              <DialogTitle className="font-display text-lg font-bold text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Delete Host Account?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to delete <strong className="text-foreground">{hostToDelete.hostNameVal || "this Event Host"}</strong>'s host account?
                The user will <strong>not</strong> be deleted, but their Event Host privileges will be revoked and their account role will reset to standard <strong className="text-foreground">USER</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
              <Button
                variant="outline"
                onClick={() => setHostToDelete(null)}
                className="rounded-xl text-xs font-bold h-9 px-4 border-border"
              >
                Cancel
              </Button>
              <Button
                disabled={deleting}
                onClick={handleDeleteHost}
                className="rounded-xl text-xs font-bold h-9 px-5 bg-destructive hover:bg-destructive/90 text-white shadow-sm"
              >
                {deleting ? "Deleting..." : "Confirm Delete & Reset to USER"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
