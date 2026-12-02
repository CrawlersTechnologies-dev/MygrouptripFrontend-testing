import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  Trash2,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  Loader2,
  Calendar,
  User,
  CalendarCheck,
} from "lucide-react";

export default function AdminDeletions() {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("page", page.toString());
      params.append("limit", "15");
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (search.trim()) params.append("search", search.trim());

      const res = await api.get(`/admin/deletion-requests?${params.toString()}`);
      setRequests(res.data?.requests || []);
      setTotalPages(res.data?.total_pages || 1);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to load deletion requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRequests();
  };

  const handleCancelDeletion = async (deletionId) => {
    if (!window.confirm("Are you sure you want to cancel this deletion request and restore the user account to ACTIVE status?")) return;
    setActionLoading(deletionId);
    try {
      const res = await api.post(`/admin/deletion-requests/${deletionId}/cancel`);
      toast.success(res.data?.message || "Deletion request cancelled and user reactivated.");
      fetchRequests();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to cancel deletion request.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleTriggerNow = async (deletionId) => {
    if (!window.confirm("CRITICAL WARNING: This will immediately permanently anonymize personal PII for this user. Are you sure?")) return;
    setActionLoading(deletionId);
    try {
      const res = await api.post(`/admin/deletion-requests/${deletionId}/trigger-now`);
      toast.success(res.data?.message || "Account immediately anonymized and marked DELETED.");
      fetchRequests();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to trigger deletion.");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-destructive" /> Account Deletion Requests
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage 30-day user deactivations, recovery requests, and automated PII anonymization audits.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchRequests} className="rounded-xl text-xs gap-1 font-bold">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 border-border bg-card shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or deletion reason..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 text-xs rounded-xl border-border"
              />
            </div>
            <Button type="submit" size="sm" className="rounded-xl font-bold text-xs h-10 px-4">
              Search
            </Button>
          </form>

          <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {["all", "pending", "completed", "cancelled"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`text-xs px-3 py-1.5 rounded-xl border font-bold capitalize transition-all shrink-0 ${statusFilter === st
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background border-border text-muted-foreground hover:bg-muted"
                  }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Requests Table */}
      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          <p>Loading deletion requests...</p>
        </div>
      ) : requests.length === 0 ? (
        <Card className="p-8 text-center text-xs text-muted-foreground space-y-2 border-dashed">
          <ShieldAlert className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="font-bold text-foreground">No Account Deletion Requests Found</p>
          <p className="text-[11px]">No users match the current search filters.</p>
        </Card>
      ) : (
        <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-bold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">User Details</th>
                  <th className="py-3 px-4">Deletion Reason</th>
                  <th className="py-3 px-4">Dates & Deadlines</th>
                  <th className="py-3 px-4">Data Assets</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {requests.map((r) => {
                  const isPending = r.status === "pending";
                  const isCompleted = r.status === "completed";
                  const isCancelled = r.status === "cancelled";
                  const scheduledDate = new Date(r.scheduled_for);
                  const daysRemaining = Math.max(0, Math.ceil((scheduledDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

                  return (
                    <tr key={r.deletion_id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground">{r.user?.name || "Deleted User"}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{r.user?.email}</div>
                        <div className="text-[10px] text-muted-foreground">ID: {r.user_id}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="line-clamp-2 text-foreground font-medium italic">
                          "{r.reason || "No reason provided"}"
                        </p>
                      </td>
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="w-3 h-3 shrink-0" /> Req: {new Date(r.requested_at).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          <CalendarCheck className="w-3 h-3 shrink-0" /> Sched: {scheduledDate.toLocaleDateString()}
                        </div>
                        {isPending && (
                          <Badge variant="outline" className="text-[9px] font-extrabold border-amber-500/40 text-amber-600 bg-amber-500/10">
                            {daysRemaining} days left
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[11px] space-y-0.5">
                        <div>Events Hosted: <strong>{r.user?._count?.community_events || 0}</strong></div>
                        <div>Bookings Made: <strong>{r.user?._count?.event_bookings || 0}</strong></div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isPending && (
                          <Badge className="bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400 font-extrabold text-[10px] gap-1">
                            <Clock className="w-3 h-3" /> PENDING
                          </Badge>
                        )}
                        {isCompleted && (
                          <Badge className="bg-destructive/15 border-destructive text-destructive font-extrabold text-[10px] gap-1">
                            <XCircle className="w-3 h-3" /> DELETED / ANONYMIZED
                          </Badge>
                        )}
                        {isCancelled && (
                          <Badge className="bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-extrabold text-[10px] gap-1">
                            <CheckCircle2 className="w-3 h-3" /> RECOVERED (ACTIVE)
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5">
                        {isPending && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={actionLoading === r.deletion_id}
                              onClick={() => handleCancelDeletion(r.deletion_id)}
                              className="text-[11px] font-bold h-8 px-2.5 text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                            >
                              Cancel & Reactivate
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={actionLoading === r.deletion_id}
                              onClick={() => handleTriggerNow(r.deletion_id)}
                              className="text-[11px] font-bold h-8 px-2.5 gap-1"
                            >
                              Trigger Now
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-3 border-t border-border bg-muted/20 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-8 text-xs font-bold">
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="h-8 text-xs font-bold">
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
