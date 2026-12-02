import { useEffect, useState, useCallback } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Wallet, Plus, Trash2, ArrowRight, Check, X, Loader2, Lock, History } from "lucide-react";
import { toast } from "sonner";

export default function ExpensesTab({ trip, members, currentUserId }) {
  const tripId = trip?.db_trip_id || trip?.trip_id;
  const isLeader = trip?.leader_id === currentUserId;

  const rawStatus = (trip?.status || trip?.trip_status || "").trim().toLowerCase();
  const isCompleted = rawStatus === "completed" || trip?.is_completed === true;
  const isArchived = rawStatus === "archived" || rawStatus === "cancelled";
  const isReadOnly = isCompleted || isArchived;
  const [list, setList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // form
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitType, setSplitType] = useState("equal");
  const [selected, setSelected] = useState([]);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [settlingId, setSettlingId] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [l, s] = await Promise.all([
        api.get(`/trips/${tripId}/expenses`),
        api.get(`/trips/${tripId}/expenses/summary`),
      ]);
      setList(l.data || []);
      setSummary(s.data);
      setLoadError("");
    } catch (e) {
      setLoadError(formatApiError(e) || "Couldn't load expenses. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => { if (tripId) refresh(); }, [tripId, refresh]);

  useEffect(() => {
    if (open && currentUserId) {
      setPaidBy(currentUserId);
      if (members && members.length > 0) {
        setSelected(members.map((m) => m.user_id));
      }
    }
  }, [open, currentUserId, members]);

  const reset = () => {
    setTitle("");
    setAmount("");
    setCurrency("INR");
    setPaidBy(currentUserId || "");
    setSplitType("equal");
    setSelected((members || []).map((m) => m.user_id));
    setNotes("");
    setFormError("");
  };

  const submit = async () => {
    if (!title.trim() || !amount) {
      setFormError("Title and amount are required");
      return;
    }
    setFormError("");
    setBusy(true);
    try {
      await api.post(`/trips/${tripId}/expenses`, {
        title: title.trim(), amount: parseFloat(amount), currency,
        paid_by: paidBy, split_type: splitType,
        selected_members: splitType === "selected" ? selected : [],
        notes: notes.trim(),
      });
      setOpen(false); reset(); await refresh();
    } catch (e) {
      setFormError(formatApiError(e?.response?.data?.detail) || e.message || "Failed to add expense");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (eid) => {
    setDeletingId(eid);
    try {
      await api.delete(`/trips/${tripId}/expenses/${eid}`);
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e) || "Couldn't delete this expense. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const settle = async (eid, on) => {
    setSettlingId(eid);
    try {
      await api.post(`/trips/${tripId}/expenses/${eid}/settle`, { settled: on });
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e) || "Couldn't update the expense settlement. Please try again.");
    } finally {
      setSettlingId(null);
    }
  };

  const settlePayment = async (from_user_id, to_user_id, amount) => {
    setBusy(true);
    try {
      await api.post(`/trips/${tripId}/expenses/settlement`, {
        from_user_id,
        to_user_id,
        amount,
      });
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e) || "Couldn't record this settlement. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const memberMap = Object.fromEntries((members || []).map((m) => [m.user_id, m]));
  const myRow = summary?.rows?.find((r) => r.user_id === currentUserId);
  const summaryCurrencies = Object.keys(summary?.currencies || {});
  const summaryCurrency = summaryCurrencies.length === 1 ? summaryCurrencies[0] : null;
  const hasMixedCurrencies = summaryCurrencies.length > 1;
  const formatSummaryAmount = (value) =>
    summaryCurrency ? `${summaryCurrency} ${Number(value || 0).toFixed(2)}` : "—";

  if (loading && !summary) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 text-xs font-semibold" data-testid="expenses-loading">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span>Loading trip wallet & settlements…</span>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="expenses-tab">
      {loadError && (
        <Alert variant="destructive" data-testid="expenses-load-error">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button type="button" size="sm" variant="outline" onClick={refresh} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Summary */}
      <Card className="p-4 bg-card border-border">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#002FA7]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#002FA7]" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight">Trip wallet</div>
              <div className="text-xs text-muted-foreground">
                {summary ? `${summary.expense_count} expense${summary.expense_count === 1 ? "" : "s"} · Total ${Object.entries(summary.currencies || {}).map(([c, v]) => `${c} ${v.toFixed(2)}`).join(", ") || "—"}` : "Loading…"}
              </div>
            </div>
          </div>
          {isArchived ? (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-0 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-2xs">
              <History className="w-3.5 h-3.5" /> Historical Record
            </Badge>
          ) : isCompleted ? (
            <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-0 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-2xs">
              <Lock className="w-3.5 h-3.5" /> Completed (View Only)
            </Badge>
          ) : (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-[#002FA7] hover:bg-[#001f6e] text-white" data-testid="expense-add-btn">
                  <Plus className="w-4 h-4 mr-2" /> Add Expense
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border max-w-md">
              <DialogHeader>
                <DialogTitle className="font-display">New expense</DialogTitle>
                <DialogDescription>Track who paid and how it splits.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Petrol stop, lunch…" data-testid="expense-title-input" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <Label>Amount</Label>
                    <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="expense-amount-input" />
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      data-testid="expense-currency-select"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="AED">AED (د.إ)</option>
                      <option value="THB">THB (฿)</option>
                      <option value="SGD">SGD ($)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label>Paid by</Label>
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    data-testid="expense-paidby-select"
                  >
                    {(members || []).map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.name}{m.user_id === currentUserId ? " (you)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Split type</Label>
                  <select
                    value={splitType}
                    onChange={(e) => setSplitType(e.target.value)}
                    className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    data-testid="expense-split-select"
                  >
                    <option value="equal">Equal between everyone</option>
                    <option value="selected">Selected members only</option>
                  </select>
                </div>
                {splitType === "selected" && (
                  <div className="border border-border rounded-md p-2 max-h-40 lg:max-h-[5rem] overflow-auto">
                    {(members || []).map((m) => {
                      const on = selected.includes(m.user_id);
                      return (
                        <button
                          key={m.user_id}
                          type="button"
                          onClick={() => setSelected(on ? selected.filter((u) => u !== m.user_id) : [...selected, m.user_id])}
                          className={`flex items-center gap-2 w-full p-2 rounded text-sm ${on ? "bg-[#002FA7]/10 dark:bg-blue-900/30 text-[#002FA7] dark:text-blue-300" : "hover:bg-muted"}`}
                        >
                          <div className={`w-4 h-4 rounded border ${on ? "bg-[#002FA7] border-[#002FA7]" : "border-neutral-400"}`}>
                            {on && <Check className="w-3 h-3 text-white" />}
                          </div>
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div>
                  <Label>Notes</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
                </div>
                {formError && <p className="text-xs font-semibold text-destructive mt-1">{formError}</p>}
                <Button onClick={submit} disabled={busy} className="w-full h-11 bg-[#002FA7] hover:bg-[#001f6e] text-white mt-1" data-testid="expense-submit-btn">
                  {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}Save expense
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
        </div>

        {hasMixedCurrencies && (
          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200" role="status" data-testid="expense-mixed-currency-notice">
            This trip has expenses in multiple currencies ({summaryCurrencies.join(", ")}). Balances and settlement amounts are hidden because they cannot be shown accurately as one currency.
          </div>
        )}

        {/* Balances are meaningful only when every expense uses one currency. */}
        {myRow && summaryCurrency && (
          <div className="mt-3 p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between">
            <div className="text-xs">
              <span className="font-semibold text-foreground">Your Balance:</span>{" "}
              {myRow.balance > 0.01 ? (
                <span className="font-bold text-[#34C759]">You are owed {formatSummaryAmount(myRow.balance)}</span>
              ) : myRow.balance < -0.01 ? (
                <span className="font-bold text-[#FF3B30]">You owe {formatSummaryAmount(Math.abs(myRow.balance))}</span>
              ) : (
                <span className="font-semibold text-muted-foreground">All settled up!</span>
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Paid: {formatSummaryAmount(myRow.paid)} · Owes: {formatSummaryAmount(myRow.owes)}
            </div>
          </div>
        )}

        {/* per-member balance grid */}
        {summaryCurrency && summary?.rows?.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-2">
            {summary.rows.map((r) => (
              <div key={r.user_id} className="flex items-center gap-2 p-2 rounded-md bg-muted/60" data-testid={`expense-balance-${r.user_id}`}>
                <Avatar className="w-7 h-7"><AvatarImage src={r.picture} /><AvatarFallback>{(r.name || "?").charAt(0)}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {r.name} {r.user_id === currentUserId ? "(you)" : ""}
                  </div>
                  <div className="text-[11px] text-muted-foreground">paid {formatSummaryAmount(r.paid)} · owes {formatSummaryAmount(r.owes)}</div>
                </div>
                <Badge className={r.balance > 0.01 ? "bg-[#34C759] text-white" : r.balance < -0.01 ? "bg-[#FF3B30] text-white" : "bg-neutral-300 text-neutral-700"}>
                  {r.balance > 0 ? `+${formatSummaryAmount(r.balance)}` : formatSummaryAmount(r.balance)}
                </Badge>
              </div>
            ))}
          </div>
        )}

        {/* Interactive Settle Up Obligations */}
        {summaryCurrency && summary?.settlement_hints?.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Settle Up Balances</div>
            <div className="space-y-2">
              {summary.settlement_hints.map((h, i) => {
                const isDebtor = currentUserId === h.from_user_id;
                const isCreditor = currentUserId === h.to_user_id;
                const canAction = isDebtor || isCreditor || isLeader;

                return (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-card border border-border shadow-sm text-sm">
                    <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground">{h.from_name}{isDebtor ? " (you)" : ""}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="font-semibold text-foreground">{h.to_name}{isCreditor ? " (you)" : ""}</span>
                      <span className="font-bold text-[#002FA7] ml-1">{formatSummaryAmount(h.amount)}</span>
                    </div>

                    {!isReadOnly && isDebtor ? (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => settlePayment(h.from_user_id, h.to_user_id, h.amount)}
                        className="bg-[#002FA7] hover:bg-[#001f6e] text-white text-xs h-8 px-3 shrink-0"
                        data-testid={`settle-pay-btn-${i}`}
                      >
                        Pay {formatSummaryAmount(h.amount)}
                      </Button>
                    ) : !isReadOnly && isCreditor ? (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => settlePayment(h.from_user_id, h.to_user_id, h.amount)}
                        className="bg-[#34C759] hover:bg-[#28a745] text-white text-xs h-8 px-3 shrink-0"
                        data-testid={`settle-confirm-btn-${i}`}
                      >
                        Confirm Received
                      </Button>
                    ) : !isReadOnly && isLeader ? (
                      <Button
                        size="sm"
                        disabled={busy}
                        variant="outline"
                        onClick={() => settlePayment(h.from_user_id, h.to_user_id, h.amount)}
                        className="text-xs h-8 px-3 shrink-0"
                        data-testid={`settle-leader-btn-${i}`}
                      >
                        Settle {formatSummaryAmount(h.amount)}
                      </Button>
                    ) : (
                      <Badge className="bg-muted text-muted-foreground text-xs shrink-0">
                        {isReadOnly ? "Record" : "Pending"}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>


      {/* List */}
      <Card className="p-3 bg-card border-border">
        <div className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground px-1 pb-2">Expenses</div>
        {list.length === 0 ? (
          <div className="text-xs text-muted-foreground px-1 py-3">No expenses yet.</div>
        ) : list.map((e) => {
          const payer = memberMap[e.paid_by];
          const settled = (e.settled_by || []).includes(currentUserId);
          const canDelete = !isReadOnly && (e.created_by === currentUserId || isLeader);
          return (
            <div key={e.expense_id} className="flex items-start gap-2 py-2 border-t border-border first:border-t-0" data-testid={`expense-row-${e.expense_id}`}>
              <Avatar className="w-8 h-8 mt-0.5"><AvatarImage src={payer?.picture} /><AvatarFallback>{(payer?.name || "?").charAt(0)}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{e.title}</div>
                <div className="text-[11px] text-muted-foreground">
                  {payer?.name || "—"} paid · {e.split_type} · {new Date(e.created_at).toLocaleString()}
                </div>
                {e.notes && <div className="text-[11px] text-muted-foreground italic">{e.notes}</div>}
              </div>
              <Badge className="bg-[#002FA7] text-white">{e.currency} {e.amount.toFixed(2)}</Badge>
              <Button size="icon" variant="ghost" className="h-7 w-7" disabled={isReadOnly || settlingId === e.expense_id} onClick={() => !isReadOnly && settle(e.expense_id, !settled)} title={settled ? "Mark unpaid" : "Mark paid"}>
                {settlingId === e.expense_id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> : settled ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <X className="w-3.5 h-3.5 text-muted-foreground" />}
              </Button>
              {canDelete && (
                <Button size="icon" variant="ghost" className="h-7 w-7" disabled={deletingId === e.expense_id} onClick={() => remove(e.expense_id)} title="Delete">
                  {deletingId === e.expense_id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-destructive" /> : <Trash2 className="w-3.5 h-3.5 text-[#FF3B30]" />}
                </Button>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
