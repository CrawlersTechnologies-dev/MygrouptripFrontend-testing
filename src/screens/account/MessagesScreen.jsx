import React, { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { MessageCircle, RefreshCw, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAgencyConversations } from "@/lib/api";
import { openChat } from "@/store/slices/chatSlice";
import { useAuth } from "@/contexts/AuthContext";
import AccountShell from "@/components/account/AccountShell";

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** Traveler inbox: only conversations where the signed-in user is the customer. */
export default function MessagesScreen() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const list = await getAgencyConversations();
      const own = (Array.isArray(list) ? list : []).filter(
        (c) => (c.customerUserId || c.customerId) === user?.user_id
      );
      setConversations(own);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user?.user_id]);

  useEffect(() => {
    if (user?.user_id) load();
  }, [user?.user_id, load]);

  const open = (c) => {
    dispatch(openChat({
      agencyName: c.agencyName,
      agencyLogo: c.agencyLogo,
      hostProfileId: c.hostProfileId,
      tripName: c.tripName,
      tripId: c.tripId,
      tripPrice: c.tripPrice ?? null,
    }));
  };

  return (
    <AccountShell
      title="Messages"
      description="Your conversations with tour operators"
      actions={
        <Button variant="outline" size="sm" onClick={load} disabled={loading} className="rounded-xl text-xs h-9 gap-1.5 self-start sm:self-auto">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      }
    >
    <div className="space-y-6" data-testid="messages-page">

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : error ? (
        <Card className="p-8 rounded-3xl text-center space-y-3" role="alert">
          <p className="text-sm font-bold text-foreground">We couldn't load your messages.</p>
          <Button size="sm" onClick={load} className="rounded-xl text-xs font-bold">Try again</Button>
        </Card>
      ) : conversations.length === 0 ? (
        <Card className="p-12 rounded-3xl border-border text-center space-y-2 bg-muted/20">
          <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto" />
          <h2 className="font-display font-bold text-base text-foreground">No messages yet</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Use “Chat with Agency” on any tour package to ask the operator a question.
          </p>
        </Card>
      ) : (
        <ul className="space-y-2.5">
          {conversations.map((c) => {
            const unread = (c.messages || []).filter((m) => m.sender === "agency" && !m.read_at).length;
            return (
              <li key={c.conversation_id || c.id}>
                <button
                  type="button"
                  onClick={() => open(c)}
                  className="w-full text-left flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-card hover:border-primary/40 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                    {c.agencyLogo ? (
                      <img src={c.agencyLogo} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-foreground truncate">{c.agencyName}</span>
                      <span className="text-[11px] text-muted-foreground shrink-0">{formatWhen(c.lastMessageAt)}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-primary truncate">{c.tripName}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.lastMessageText || "No messages yet"}</p>
                  </div>
                  {unread > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center" aria-label={`${unread} unread`}>
                      {unread}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
    </AccountShell>
  );
}
