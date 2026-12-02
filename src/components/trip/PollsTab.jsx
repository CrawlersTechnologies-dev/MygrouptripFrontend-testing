import { useEffect, useState, useCallback, useRef } from "react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Vote, Plus, Trash2, Check, Lock, Loader2, X, History } from "lucide-react";
import { toast } from "sonner";

export default function PollsTab({ trip, currentUserId: propUserId }) {
  const { user } = useAuth();
  
  // Resolve current user ID with fallbacks (props -> auth user -> local JWT token)
  const currentUserId = propUserId || user?.user_id || user?.id || user?._id || null;

  const tripId = trip?.db_trip_id || trip?.trip_id;
  const isLeader = trip?.leader_id === currentUserId;

  const rawStatus = (trip?.status || trip?.trip_status || "").trim().toLowerCase();
  const isCompleted = rawStatus === "completed" || trip?.is_completed === true;
  const isArchived = rawStatus === "archived" || rawStatus === "cancelled";
  const isReadOnly = isCompleted || isArchived;

  const [polls, setPolls] = useState([]);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [busy, setBusy] = useState(false);
  const votingSeqRef = useRef({});

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/polls`);
      setPolls(data || []);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    }
  }, [tripId]);

  useEffect(() => {
    if (tripId) refresh();
  }, [tripId, refresh]);

  // Real-time updates via WS events forwarded by useLiveTrackingSocket
  useEffect(() => {
    const handlePollEvent = (ev) => {
      const data = ev.detail;
      if (!data) {
        refresh();
        return;
      }
      if (ev.type === "mgt:poll_created") {
        setPolls((prev) => [data, ...prev.filter((p) => p.poll_id !== data.poll_id)]);
      } else if (ev.type === "mgt:poll_vote" || ev.type === "mgt:poll_updated") {
        setPolls((prev) => prev.map((p) => (p.poll_id === data.poll_id ? data : p)));
      } else if (ev.type === "mgt:poll_deleted") {
        const delId = data.poll_id || data;
        setPolls((prev) => prev.filter((p) => p.poll_id !== delId));
      }
    };

    ["mgt:poll_created", "mgt:poll_vote", "mgt:poll_updated", "mgt:poll_deleted"]
      .forEach((ev) => window.addEventListener(ev, handlePollEvent));
    return () => ["mgt:poll_created", "mgt:poll_vote", "mgt:poll_updated", "mgt:poll_deleted"]
      .forEach((ev) => window.removeEventListener(ev, handlePollEvent));
  }, [refresh]);

  const submit = async () => {
    const q = question.trim();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (!q) { toast.error("Question required"); return; }
    if (opts.length < 2) { toast.error("At least 2 options"); return; }
    setBusy(true);
    try {
      const { data } = await api.post(`/trips/${tripId}/polls`, { question: q, options: opts });
      toast.success("Poll created");
      setOpen(false); setQuestion(""); setOptions(["", ""]);
      if (data && data.poll_id) {
        setPolls((prev) => [data, ...prev.filter((p) => p.poll_id !== data.poll_id)]);
      }
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    } finally {
      setBusy(false);
    }
  };

  const vote = async (pid, optId) => {
    if (isReadOnly) return;
    const uid = currentUserId;
    if (!uid) {
      toast.error("Please sign in to vote");
      return;
    }

    const targetPoll = polls.find((p) => p.poll_id === pid);
    if (targetPoll && (targetPoll.votes?.[optId] || []).includes(uid)) {
      return; // Already selected, no redundant network call
    }

    // Sequence tracking ensures newer votes always win over slow responses
    const seq = (votingSeqRef.current[pid] || 0) + 1;
    votingSeqRef.current[pid] = seq;

    // 1. Instant optimistic state update (0ms latency)
    const previousPolls = polls;
    setPolls((prev) =>
      prev.map((p) => {
        if (p.poll_id !== pid) return p;
        const currentVotes = p.votes || {};
        const newVotes = {};
        for (const opt of (p.options || [])) {
          newVotes[opt.option_id] = (currentVotes[opt.option_id] || []).filter((id) => id !== uid);
        }
        newVotes[optId] = [...(newVotes[optId] || []), uid];
        return { ...p, votes: newVotes };
      })
    );

    // 2. Persist in background
    try {
      const { data } = await api.post(`/trips/${tripId}/polls/${pid}/vote`, { option_id: optId });
      if (votingSeqRef.current[pid] === seq && data && data.poll_id) {
        setPolls((prev) => prev.map((p) => (p.poll_id === pid ? data : p)));
      }
    } catch (e) {
      if (votingSeqRef.current[pid] === seq) {
        setPolls(previousPolls);
        toast.error(formatApiError(e?.response?.data?.detail) || e.message);
      }
    }
  };

  const closePoll = async (pid, optId) => {
    if (isReadOnly) return;
    try {
      const { data } = await api.post(`/trips/${tripId}/polls/${pid}/close`, { finalize_option_id: optId });
      toast.success("Poll finalized");
      if (data && data.poll_id) {
        setPolls((prev) => prev.map((p) => p.poll_id === pid ? data : p));
      }
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    }
  };

  const remove = async (pid) => {
    if (isReadOnly) return;
    try {
      await api.delete(`/trips/${tripId}/polls/${pid}`);
      toast.success("Deleted");
      setPolls((prev) => prev.filter((p) => p.poll_id !== pid));
      await refresh();
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    }
  };

  return (
    <div className="space-y-3" data-testid="polls-tab">
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#a78bfa]/15 flex items-center justify-center">
              <Vote className="w-5 h-5 text-[#a78bfa]" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight">Group decisions</div>
              <div className="text-xs text-muted-foreground">{polls.length} poll{polls.length === 1 ? "" : "s"}</div>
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
                <Button className="bg-[#002FA7] hover:bg-[#001f6e] text-white shadow-xs active:scale-95 transition-all" data-testid="poll-add-btn">
                  <Plus className="w-4 h-4 mr-2" /> New poll
                </Button>
              </DialogTrigger>
            <DialogContent className="bg-card border-border max-w-md">
              <DialogHeader><DialogTitle>Create a poll</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Textarea placeholder="Question" value={question} onChange={(e) => setQuestion(e.target.value)} data-testid="poll-question-input" />
                {options.map((o, i) => (
                  <div key={i} className="flex gap-2">
                    <Input placeholder={`Option ${i + 1}`} value={o}
                      onChange={(e) => setOptions(options.map((x, j) => j === i ? e.target.value : x))}
                      data-testid={`poll-option-input-${i}`} />
                    {options.length > 2 && (
                      <Button size="icon" variant="ghost" onClick={() => setOptions(options.filter((_, j) => j !== i))}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {options.length < 10 && (
                  <Button variant="outline" size="sm" onClick={() => setOptions([...options, ""])}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add option
                  </Button>
                )}
                <Button onClick={submit} disabled={busy} className="w-full h-11 bg-[#002FA7] hover:bg-[#001f6e] text-white shadow-xs" data-testid="poll-submit-btn">
                  {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}Create poll
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          )}
        </div>
      </Card>

      {polls.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground bg-card border-border">
          No polls yet — start one to decide together.
        </Card>
      ) : polls.map((p) => (
        <PollCard key={p.poll_id} poll={p} currentUserId={currentUserId} isLeader={isLeader}
          onVote={vote} onClose={closePoll} onDelete={remove} />
      ))}
    </div>
  );
}

function PollCard({ poll, currentUserId, isLeader, onVote, onClose, onDelete }) {
  const totalVotes = Object.values(poll.votes || {}).reduce((s, arr) => s + arr.length, 0);
  const myVote = Object.entries(poll.votes || {}).find(([, users]) => users.includes(currentUserId))?.[0];
  const canDelete = poll.created_by === currentUserId || isLeader;

  return (
    <Card className="p-4 bg-card border-border shadow-xs hover:shadow-sm transition-all duration-300" data-testid={`poll-card-${poll.poll_id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-display font-bold tracking-tight text-base">{poll.question}</div>
          <div className="text-xs text-muted-foreground mt-0.5 flex items-center flex-wrap gap-1.5">
            <span>{poll.created_by_name}</span>
            <span>·</span>
            <span>{new Date(poll.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            {poll.closed && (
              <Badge className="ml-1 bg-neutral-800 text-white font-medium text-[10px] px-2 py-0.5">
                <Lock className="w-3 h-3 mr-1" />Closed
              </Badge>
            )}
          </div>
        </div>
        {canDelete && (
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-[#FF3B30] hover:bg-destructive/10 transition-colors" onClick={() => onDelete(poll.poll_id)}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <div className="mt-3.5 space-y-2">
        {poll.options.map((opt) => {
          const count = (poll.votes?.[opt.option_id] || []).length;
          const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
          const isFinal = poll.finalized_option_id === opt.option_id;
          const mine = myVote === opt.option_id;

          return (
            <button
              key={opt.option_id}
              type="button"
              disabled={poll.closed}
              onClick={() => !poll.closed && onVote(poll.poll_id, opt.option_id)}
              className={`group w-full text-left rounded-xl border p-3.5 relative overflow-hidden transition-all duration-200 select-none ${
                isFinal
                  ? "border-[#34C759] bg-[#34C759]/10 ring-1 ring-[#34C759]/30"
                  : mine
                  ? "border-[#002FA7] bg-[#002FA7]/5 dark:bg-blue-900/20 ring-1 ring-[#002FA7]/30 shadow-xs"
                  : "border-border/80 bg-background/50 hover:border-neutral-400 dark:hover:border-neutral-600 hover:bg-muted/40 active:scale-[0.99]"
              } ${poll.closed ? "cursor-default" : "cursor-pointer"}`}
              data-testid={`poll-option-${opt.option_id}`}
            >
              {/* Silky smooth progress fill with Apple-style fluid easing */}
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none ${
                  isFinal
                    ? "bg-gradient-to-r from-[#34C759]/25 to-[#34C759]/15"
                    : mine
                    ? "bg-gradient-to-r from-[#002FA7]/18 to-[#002FA7]/10 dark:from-blue-600/30 dark:to-blue-600/15"
                    : "bg-muted/65 dark:bg-muted/35 group-hover:bg-muted/80"
                }`}
                style={{ width: `${pct}%`, willChange: "width" }}
              />

              <div className="relative flex items-center justify-between gap-3">
                <div className="text-sm font-medium flex items-center gap-2.5 min-w-0">
                  {/* Radio Indicator with fluid scale transition */}
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-250 ${
                      isFinal
                        ? "border-[#34C759] bg-[#34C759] text-white shadow-xs ring-4 ring-[#34C759]/20"
                        : mine
                        ? "border-[#002FA7] bg-[#002FA7] text-white shadow-xs ring-4 ring-[#002FA7]/20"
                        : "border-muted-foreground/35 bg-background/80 group-hover:border-muted-foreground/60"
                    }`}
                  >
                    <Check
                      className={`w-3 h-3 stroke-[3] transition-all duration-200 transform ${
                        isFinal || mine ? "scale-100 opacity-100" : "scale-0 opacity-0"
                      }`}
                    />
                  </div>

                  <span className={`truncate transition-colors duration-200 ${mine ? "font-semibold text-foreground" : "text-foreground/90"}`}>
                    {opt.text}
                  </span>

                  {mine && !isFinal && (
                    <Badge className="bg-[#002FA7] text-white text-[10px] px-1.5 py-0 h-4 font-bold shrink-0 animate-in fade-in zoom-in-90 duration-200">
                      Your vote
                    </Badge>
                  )}
                  {isFinal && (
                    <Badge className="bg-[#34C759] text-white text-[10px] px-1.5 py-0 h-4 font-bold shrink-0 animate-in fade-in zoom-in-90 duration-200">
                      Selected
                    </Badge>
                  )}
                </div>

                <div className="text-xs font-mono text-muted-foreground shrink-0 tabular-nums transition-colors duration-200">
                  <span className={`font-bold ${mine ? "text-[#002FA7] dark:text-blue-400" : "text-foreground/80"}`}>{pct}%</span>
                  <span className="opacity-60 ml-1.5">({count})</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-3 text-xs text-muted-foreground font-medium flex items-center justify-between">
        <span>{totalVotes} vote{totalVotes === 1 ? "" : "s"}</span>
      </div>

      {isLeader && !poll.closed && myVote && (
        <Button size="sm" variant="outline" className="mt-3 transition-colors hover:bg-muted" onClick={() => onClose(poll.poll_id, myVote)} data-testid={`poll-close-btn-${poll.poll_id}`}>
          <Lock className="w-3.5 h-3.5 mr-1.5" /> Close & finalize "{poll.options.find((o) => o.option_id === myVote)?.text}"
        </Button>
      )}
    </Card>
  );
}
