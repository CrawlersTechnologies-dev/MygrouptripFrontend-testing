import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useAppNavigate } from "@/components/AppRouter";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@/contexts/AuthContext";
import {
  setAgencyMessages,
  addAgencyMessage,
  updateAgencyMessage,
  deleteAgencyMessage,
  closeChat,
} from "@/store/slices/chatSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import UserAvatar from "@/components/UserAvatar";
import { toast } from "sonner";
import { setPendingRedirect } from "@/lib/safeRedirect";
import {
  getOrCreateAgencyConversation,
  sendAgencyConversationMessage,
  getAgencyConversationMessages,
  getChatWebSocketUrl,
  editAgencyConversationMessage,
  deleteAgencyConversationMessage,
  formatApiError,
} from "@/lib/api";
import {
  MessageBubble,
  EditMessageBanner,
  DeleteMessageDialog,
} from "@/components/chat";
import { scheduleReadReceipt, flushReadReceipt } from "@/lib/agencyChatReadReceipt";
import {
  MessageCircle,
  Building2,
  ShieldCheck,
  Send,
  X,
  Calendar,
  Sparkles,
  Loader2,
  Lock,
  History,
  LogIn,
  Pencil,
  Trash2,
  Copy,
  MoreVertical,
  Check,
  ChevronDown,
} from "lucide-react";

import { isTripStarted as checkTripStarted } from "@/lib/tripLifecycle";
import { formatMessageTime } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "Are vegetarian/custom meals available?",
  "What is the pickup & drop location?",
  "What is the cancellation and refund policy?",
  "Is this trip suitable for solo travelers?",
];

export default function AgencyChatDrawer({
  isOpen = false,
  onClose = () => { },
  agencyName = "Tour Operator",
  agencyLogo = null,
  hostProfileId = null,
  hostId = null,
  tripName = "",
  tripId = "",
  tripPrice = null,
  travelDate = null,
  tripStatus = null,
  hasStarted = undefined,
  user = null,
}) {
  const navigate = useAppNavigate();
  const dispatch = useDispatch();
  const { user: authUser } = useAuth();
  const currentUser = user || authUser;

  const effectiveHostId = hostProfileId || hostId;
  const convKey = `${effectiveHostId || ""}_${tripId || ""}`;
  const reduxCachedMessages = useSelector(
    (state) => state.chat?.byAgency?.[convKey]?.messages
  );
  const storedTrip = useSelector((state) => (tripId ? state.trips?.byId?.[tripId] : null));

  const effectiveTravelDate = travelDate || storedTrip?.travel_date || storedTrip?.start_date;
  const effectiveStatus = tripStatus || storedTrip?.status;

  // Determine if trip has started using existing trip lifecycle / start date
  const isTripStarted =
    hasStarted !== undefined
      ? hasStarted
      : checkTripStarted(effectiveTravelDate, effectiveStatus);

  // Real messages only — NO fake or static placeholder messages
  const [messages, setMessages] = useState(() => {
    if (Array.isArray(reduxCachedMessages)) {
      return reduxCachedMessages;
    }
    return [];
  });

  const [inputVal, setInputVal] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [operatorOnline, setOperatorOnline] = useState(true);
  const [operatorTyping, setOperatorTyping] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [editingMsg, setEditingMsg] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [msgToDelete, setMsgToDelete] = useState(null);
  const [deletingMsgId, setDeletingMsgId] = useState(null);

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const closeTimeoutRef = useRef(null);

  // A newly loaded agency logo should be retried even if the previous one 404'd.
  useEffect(() => setLogoFailed(false), [agencyLogo]);

  const showAgencyLogo = Boolean(agencyLogo) && !logoFailed;

  const activeConversationIdRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const inFlightRef = useRef(false);

  // Always-current message list, so the read-receipt check sees the thread even
  // when this load was served from the Redux seed (no `messages` on the payload).
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Guards against duplicate calls and stale-state clobbering when multiple
  // loads/sends overlap (mount + first send previously fired 2x POST
  // /conversations and wiped the thread with an older snapshot).
  const loadSeqRef = useRef(0);
  const seededRef = useRef(
    Array.isArray(reduxCachedMessages) && reduxCachedMessages.length > 0
  );
  const optimisticPendingRef = useRef(false);
  const pendingClearTimeoutRef = useRef(null);
  const conversationPromiseRef = useRef(null);

  // WebSocket lifecycle refs
  const wsRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const isReconnectRef = useRef(false);
  const connectedRecoveryTimerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selfTypingTimeoutRef = useRef(null);

  // Sync with Redux cache if updated from other components
  useEffect(() => {
    if (Array.isArray(reduxCachedMessages)) {
      setMessages(reduxCachedMessages);
    }
  }, [reduxCachedMessages]);

  // Handle smooth enter/exit animations based on isOpen prop
  useEffect(() => {
    if (isOpen) {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender && !isClosing) {
      setIsClosing(true);
      closeTimeoutRef.current = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 300);
    }
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, [isOpen]);

  // Clean up WebSocket connection and timers
  const cleanupWebSocket = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (selfTypingTimeoutRef.current) {
      clearTimeout(selfTypingTimeoutRef.current);
      selfTypingTimeoutRef.current = null;
    }
    if (pendingClearTimeoutRef.current) {
      clearTimeout(pendingClearTimeoutRef.current);
      pendingClearTimeoutRef.current = null;
    }
    if (connectedRecoveryTimerRef.current) {
      clearTimeout(connectedRecoveryTimerRef.current);
      connectedRecoveryTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (e) {
        /* ignore */
      }
      wsRef.current = null;
    }
    setWsConnected(false);
    setOperatorTyping(false);
    optimisticPendingRef.current = false;
    isReconnectRef.current = false;
  }, []);

  // Queue the read receipt via the shared mechanism. It is only sent when the
  // thread actually holds unread agency messages, so no-op threads cost nothing.
  // Declared before connectWebSocket, whose useCallback dependency array
  // references it — dependency arrays are evaluated eagerly during render, so
  // referencing it from a later declaration is a temporal-dead-zone error.
  const markThreadRead = useCallback((convId, messages) => {
    scheduleReadReceipt(convId, messages);
  }, []);

  // Connect single persistent WebSocket for active conversation
  const connectWebSocket = useCallback((convId) => {
    if (!convId || !currentUser) return;

    // Prevent duplicate connection to the same conversation
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) &&
      wsRef.current.__convId === convId
    ) {
      return;
    }

    // Clean up previous socket if switching conversation
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (e) {
        /* ignore */
      }
      wsRef.current = null;
    }

    try {
      const wsUrl = getChatWebSocketUrl(convId);
      // The handshake is authenticated by the httpOnly session cookie (B2).
      // The API must be same-site with the app (api.mygrouptrip.in); in local
      // dev run the API on localhost rather than a different-site tunnel.
      const ws = new WebSocket(wsUrl);
      ws.__convId = convId;
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setOperatorOnline(true);
        // Record whether this open follows a drop before resetting the counter,
        // so the (debounced) recovery fetch runs on reconnects only.
        isReconnectRef.current = reconnectAttemptsRef.current > 0;
        reconnectAttemptsRef.current = 0;

        // Keepalive heartbeat every 25s
        if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (!payload || !payload.type) return;

          switch (payload.type) {
            case "connected": {
              setWsConnected(true);
              // Reconnect/missed-message recovery via REST. Runs only after the
              // server confirms authentication with `type: "connected"` and only
              // on reconnects (or when nothing was seeded yet), debounced, and
              // never while a send is in flight. A socket that is rejected
              // (4401/4403) never sends `connected`, so a flapping/unauthorized
              // connection can no longer trigger a loop of REST GETs.
              if (connectedRecoveryTimerRef.current) {
                clearTimeout(connectedRecoveryTimerRef.current);
                connectedRecoveryTimerRef.current = null;
              }
              connectedRecoveryTimerRef.current = setTimeout(() => {
                connectedRecoveryTimerRef.current = null;
                if (ws.readyState !== WebSocket.OPEN) return;
                if (!isReconnectRef.current && seededRef.current) return;
                if (optimisticPendingRef.current) return;
                getAgencyConversationMessages(convId)
                  .then((freshMessages) => {
                    if (Array.isArray(freshMessages) && freshMessages.length > 0) {
                      setMessages(freshMessages);
                      dispatch(
                        setAgencyMessages({
                          convKey,
                          conversationId: convId,
                          messages: freshMessages,
                        })
                      );
                    }
                  })
                  .catch(() => {
                    /* ignore non-critical recovery notice */
                  });
              }, 600);
              break;
            }

            case "new_message": {
              const newMsg = payload.data;
              if (!newMsg) return;
              const canonicalMsg = {
                ...newMsg,
                id: newMsg.id || newMsg.message_id,
                message_id: newMsg.message_id || newMsg.id,
                text: newMsg.text || newMsg.message || "",
                message: newMsg.message || newMsg.text || "",
              };

              setMessages((prev) => {
                // If sent by customer, reconcile with temporary optimistic message
                const tempIdx = prev.findIndex(
                  (m) =>
                    String(m.id).startsWith("temp-") &&
                    (m.text === canonicalMsg.text || m.message === canonicalMsg.message)
                );
                if (tempIdx !== -1) {
                  const copy = [...prev];
                  copy[tempIdx] = canonicalMsg;
                  optimisticPendingRef.current = false;
                  return copy;
                }

                // Avoid duplicates by message_id or id
                const exists = prev.some(
                  (m) =>
                    (m.message_id && m.message_id === canonicalMsg.message_id) ||
                    (m.id && m.id === canonicalMsg.id)
                );
                if (exists) return prev;

                return [...prev, canonicalMsg];
              });

              dispatch(addAgencyMessage({ convKey, message: canonicalMsg }));

              // A new operator message is on screen -> send the read receipt
              // straight away so their tick flips without waiting for a poll.
              markThreadRead(convId, [canonicalMsg]);
              break;
            }

            case "message_sent": {
              const sentMsg = payload.data;
              const tempId = payload.temp_id;
              if (sentMsg && tempId) {
                const canonicalSent = {
                  ...sentMsg,
                  id: sentMsg.id || sentMsg.message_id,
                  message_id: sentMsg.message_id || sentMsg.id,
                  text: sentMsg.text || sentMsg.message || "",
                  message: sentMsg.message || sentMsg.text || "",
                };
                setMessages((prev) =>
                  prev.map((m) =>
                    (m.id === tempId || m.message_id === tempId) ? canonicalSent : m
                  )
                );
                dispatch(addAgencyMessage({ convKey, message: canonicalSent }));
                optimisticPendingRef.current = false;
              }
              break;
            }

            case "message_edited": {
              const editedMsg = payload.data;
              if (editedMsg) {
                const targetId = editedMsg.id || editedMsg.message_id;
                const newText = editedMsg.text || editedMsg.message || "";
                setMessages((prev) =>
                  prev.map((m) =>
                    (m.id === targetId || m.message_id === targetId)
                      ? {
                        ...m,
                        ...editedMsg,
                        text: newText || m.text,
                        message: newText || m.message,
                        edited: true,
                      }
                      : m
                  )
                );
                if (targetId) {
                  dispatch(updateAgencyMessage({ convKey, messageId: targetId, text: newText }));
                }
              }
              break;
            }

            case "message_deleted": {
              const deletedId = payload.message_id || payload.id;
              if (deletedId) {
                setMessages((prev) =>
                  prev.filter((m) => m.id !== deletedId && m.message_id !== deletedId)
                );
                dispatch(deleteAgencyMessage({ convKey, messageId: deletedId }));
              }
              break;
            }

            case "typing": {
              // Show typing indicator only when someone else (or agency) is typing
              if (payload.role === "agency" || (currentUser && payload.user_id !== currentUser.user_id)) {
                setOperatorTyping(Boolean(payload.is_typing));
                if (payload.is_typing) {
                  if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                  typingTimeoutRef.current = setTimeout(() => {
                    setOperatorTyping(false);
                  }, 3500);
                }
              }
              break;
            }

            case "presence": {
              if (payload.role === "agency" || (currentUser && payload.user_id !== currentUser.user_id)) {
                setOperatorOnline(payload.status === "online");
              }
              break;
            }

            case "pong":
              break;

            default:
              break;
          }
        } catch (err) {
          console.warn("[AgencyChatDrawer] WS message error:", err);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }

        // Reconnect continuously with exponential backoff while drawer is open
        if (shouldRender && !isClosing) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 5000);
          reconnectAttemptsRef.current = Math.min(reconnectAttemptsRef.current + 1, 5);
          reconnectTimerRef.current = setTimeout(() => {
            connectWebSocket(convId);
          }, delay);
        }
      };

      ws.onerror = (err) => {
        console.warn("[AgencyChatDrawer] WS error:", err);
      };
    } catch (err) {
      console.warn("[AgencyChatDrawer] Failed to start WebSocket:", err);
    }
  }, [convKey, currentUser, dispatch, shouldRender, isClosing, markThreadRead]);

  // Reset conversation and seeding state when target trip/agency changes
  useEffect(() => {
    activeConversationIdRef.current = null;
    seededRef.current = false;
  }, [convKey]);

  // Single-flight create-or-get: both the mount load and the first send used to
  // fire parallel POST /conversations calls. This shares one in-flight promise so
  // exactly one request runs for the same conversation (dedupe repeated API calls).
  const ensureConversation = useCallback(() => {
    if (activeConversationIdRef.current) return Promise.resolve(null);
    if (conversationPromiseRef.current) return conversationPromiseRef.current;
    conversationPromiseRef.current = getOrCreateAgencyConversation({
      host_profile_id: effectiveHostId,
      agency_id: effectiveHostId,
      trip_id: tripId,
      tour_id: tripId,
      trip_name: tripName,
    }).finally(() => {
      conversationPromiseRef.current = null;
    });
    return conversationPromiseRef.current;
  }, [effectiveHostId, tripId, tripName]);

  // Initial Load: Fetch conversation history via REST and connect WebSocket
  const loadConversation = useCallback(async () => {
    if (!currentUser || inFlightRef.current) return;
    inFlightRef.current = true;
    const seq = ++loadSeqRef.current;
    try {
      // Only show the loader on the very first seed; later re-runs (e.g. trip
      // status flips) refresh silently without blinking the drawer.
      if (!seededRef.current && !optimisticPendingRef.current) setLoading(true);

      let cId = activeConversationIdRef.current;
      let fetchedMessages = null;

      if (!cId) {
        const conv = await ensureConversation();
        if (seq !== loadSeqRef.current) return;
        if (conv) {
          cId = conv.conversation_id || conv.id;
          activeConversationIdRef.current = cId;
          fetchedMessages = conv.messages;
        }
      } else {
        fetchedMessages = await getAgencyConversationMessages(cId);
        if (seq !== loadSeqRef.current) return;
      }

      if (cId && Array.isArray(fetchedMessages)) {
        setMessages((prev) => {
          // Reconcile: keep any temp messages that are truly in-flight
          const pendingTemps = prev.filter(
            (m) =>
              String(m.id).startsWith("temp-") &&
              !fetchedMessages.some(
                (fm) =>
                  fm.id === m.id ||
                  fm.message_id === m.id ||
                  (fm.text === (m.text || m.message) || fm.message === (m.text || m.message))
              )
          );
          return [...fetchedMessages, ...pendingTemps];
        });

        // Reconcile editingMsg if it currently points to a temporary ID
        setEditingMsg((curr) => {
          if (curr && String(curr.id).startsWith("temp-")) {
            const match = fetchedMessages.find(
              (fm) => fm.text === curr.text || fm.message === curr.text
            );
            if (match) {
              return { ...curr, id: match.id || match.message_id };
            }
          }
          return curr;
        });

        dispatch(
          setAgencyMessages({
            convKey,
            conversationId: cId,
            messages: fetchedMessages,
          })
        );
        seededRef.current = true;

        // Viewing the thread counts as reading it. Only fires when there are
        // genuinely unread agency messages to mark.
        markThreadRead(cId, fetchedMessages);

        // Establish single persistent WebSocket connection
        connectWebSocket(cId);
      }
    } catch (err) {
      console.warn("[AgencyChatDrawer] Initial REST load error:", err);
    } finally {
      if (seq === loadSeqRef.current) {
        inFlightRef.current = false;
        setLoading(false);
      }
    }
  }, [currentUser, convKey, dispatch, connectWebSocket, ensureConversation, markThreadRead]);

  // Lifecycle when drawer opens / closes
  useEffect(() => {
    if (shouldRender && !isClosing) {
      document.body.style.overflow = "hidden";
      loadConversation();

      if (!isTripStarted) {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 200);
      }
    } else {
      document.body.style.overflow = "";
      cleanupWebSocket();
      // Push out any queued receipt now. A viewer who opens a thread and closes
      // it straight away must still leave a persisted receipt, rather than
      // falling back to the operator's 8s poll.
      flushReadReceipt(activeConversationIdRef.current);
    }

    return () => {
      document.body.style.overflow = "";
      cleanupWebSocket();
      flushReadReceipt(activeConversationIdRef.current);
    };
  }, [shouldRender, isClosing, isTripStarted, loadConversation, cleanupWebSocket]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (shouldRender) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, operatorTyping, shouldRender]);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    cleanupWebSocket();
    // Flush immediately on close so a fast view-then-close still persists.
    flushReadReceipt(activeConversationIdRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setShouldRender(false);
      setIsClosing(false);
      dispatch(closeChat());
      onClose();
    }, 300);
  }, [isClosing, dispatch, onClose, cleanupWebSocket]);

  const handleLoginClick = () => {
    handleClose();
    const currentPath = window.location.pathname + window.location.search;
    setPendingRedirect(currentPath);
    navigate(`/login?redirect=${encodeURIComponent(currentPath)}`);
  };

  if (!shouldRender) return null;

  // Send typing event debounced on input change
  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputVal(val);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: "typing", is_typing: true }));

        if (selfTypingTimeoutRef.current) clearTimeout(selfTypingTimeoutRef.current);
        selfTypingTimeoutRef.current = setTimeout(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "typing", is_typing: false }));
          }
        }, 2000);
      } catch (err) {
        /* ignore */
      }
    }
  };

  // Send message over WebSocket (fallback to REST if offline)
  const handleSendMessage = async (textToSend) => {
    if (isTripStarted) {
      toast.error("This trip has already started. Inquiries are closed.");
      return;
    }

    const text = (textToSend || inputVal).trim();
    if (!text || sending) return;

    if (!currentUser) {
      toast.error("Please log in to chat directly with the tour operator.");
      return;
    }

    setSending(true);
    const tempId = `temp-${Date.now()}`;
    const tempTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const optimisticMsg = {
      id: tempId,
      message_id: tempId,
      sender: "customer",
      sender_role: "CUSTOMER",
      text,
      message: text,
      timestamp: tempTime,
      time: tempTime,
      created_at: new Date().toISOString(),
    };

    // Immediate optimistic update in UI
    setMessages((prev) => [...prev, optimisticMsg]);
    dispatch(addAgencyMessage({ convKey, message: optimisticMsg }));
    setInputVal("");
    // Guard recovery fetches / reloads from overwriting this in-flight message
    // with a stale server snapshot (cleared on WS echo/reconciliation/failure).
    optimisticPendingRef.current = true;
    if (pendingClearTimeoutRef.current) clearTimeout(pendingClearTimeoutRef.current);
    pendingClearTimeoutRef.current = setTimeout(() => {
      // Safety net: if no echo ever arrives (dropped message), resume recovery
      // after a grace window instead of leaving the guard on forever.
      optimisticPendingRef.current = false;
    }, 8000);

    // Stop typing status
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: "typing", is_typing: false }));
      } catch (err) {
        /* ignore */
      }
    }

    try {
      let convId = activeConversationIdRef.current;

      // Primary: Send over WebSocket if open
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && convId) {
        wsRef.current.send(
          JSON.stringify({
            type: "message",
            text,
            temp_id: tempId,
            sender_role: "CUSTOMER",
          })
        );
      } else {
        // Fallback: REST send if socket is not open yet.
        // If the conversation doesn't exist yet, reuse the single in-flight
        // POST /conversations (mount may already be creating it) instead of
        // firing a second one, then POST the message.
        if (!convId) {
          const conv = await ensureConversation();
          const cId = conv ? conv.conversation_id || conv.id : activeConversationIdRef.current;
          if (!cId) {
            throw new Error("Could not establish conversation");
          }
          activeConversationIdRef.current = cId;
          convId = cId;
          connectWebSocket(convId);

          const sent = await sendAgencyConversationMessage(convId, text);
          if (sent) {
            const canonicalSent = {
              ...sent,
              id: sent.id || sent.message_id,
              message_id: sent.message_id || sent.id,
              text: sent.text || sent.message || text,
              message: sent.message || sent.text || text,
            };
            setMessages((prev) =>
              prev.map((m) => (m.id === tempId || m.message_id === tempId ? canonicalSent : m))
            );
            dispatch(addAgencyMessage({ convKey, message: canonicalSent }));
            optimisticPendingRef.current = false;
          }
        } else {
          const sent = await sendAgencyConversationMessage(convId, text);
          if (sent) {
            const canonicalSent = {
              ...sent,
              id: sent.id || sent.message_id,
              message_id: sent.message_id || sent.id,
              text: sent.text || sent.message || text,
              message: sent.message || sent.text || text,
            };
            setMessages((prev) =>
              prev.map((m) => (m.id === tempId || m.message_id === tempId ? canonicalSent : m))
            );
            dispatch(addAgencyMessage({ convKey, message: canonicalSent }));
            optimisticPendingRef.current = false;
          }
        }
      }
      // Single-flight conversation create + send handled above — no parallel
      // duplicate POST /conversations calls.
    } catch (err) {
      console.error("[AgencyChatDrawer] Delivery error:", err);
      toast.error("Failed to deliver message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const startEdit = (m) => {
    let msgId = m.id || m.message_id;
    if (!msgId) return;

    // If still temp, try resolving from real messages state
    if (String(msgId).startsWith("temp-")) {
      const match = messages.find(
        (existing) =>
          !String(existing.id || existing.message_id).startsWith("temp-") &&
          (existing.text === (m.text || m.message) || existing.message === (m.text || m.message))
      );
      if (match) {
        msgId = match.id || match.message_id;
      } else {
        toast.error("Message is still sending. Please wait a moment.");
        return;
      }
    }

    setEditingMsg({ id: msgId, text: m.text || m.message || "" });
    setInputVal(m.text || m.message || "");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const cancelEdit = () => {
    setEditingMsg(null);
    setInputVal("");
  };

  const saveEdit = async () => {
    const trimmed = (inputVal || "").trim();
    if (!trimmed) {
      toast.error("Message cannot be empty");
      return;
    }
    const convId = activeConversationIdRef.current;
    if (!convId || !editingMsg?.id) return;

    let targetMsgId = editingMsg.id;
    if (String(targetMsgId).startsWith("temp-")) {
      // Find matching server message by text if available
      const match = messages.find(
        (m) =>
          !String(m.id || m.message_id).startsWith("temp-") &&
          (m.text === editingMsg.text || m.message === editingMsg.text)
      );
      if (match) {
        targetMsgId = match.id || match.message_id;
      } else {
        toast.error("Message is still sending. Please wait a moment.");
        return;
      }
    }

    setSavingEdit(true);
    try {
      await editAgencyConversationMessage(convId, targetMsgId, trimmed);
      setMessages((prev) =>
        prev.map((m) =>
          (m.id === targetMsgId || m.message_id === targetMsgId || m.id === editingMsg.id)
            ? { ...m, id: targetMsgId, message_id: targetMsgId, text: trimmed, message: trimmed, edited: true }
            : m
        )
      );
      dispatch(updateAgencyMessage({ convKey, messageId: targetMsgId, text: trimmed }));
      cancelEdit();
      toast.success("Message updated");
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to edit message");
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteMessage = async (msgId) => {
    const convId = activeConversationIdRef.current;
    if (!convId || !msgId) return;

    if (String(msgId).startsWith("temp-")) {
      const match = messages.find(
        (m) =>
          !String(m.id || m.message_id).startsWith("temp-") &&
          (m.id === msgId || m.message_id === msgId)
      );
      if (!match) {
        setMessages((prev) =>
          prev.filter((m) => m.id !== msgId && m.message_id !== msgId)
        );
        if (editingMsg?.id === msgId) {
          cancelEdit();
        }
        setMsgToDelete(null);
        return;
      }
      msgId = match.id || match.message_id;
    }

    setDeletingMsgId(msgId);
    try {
      await deleteAgencyConversationMessage(convId, msgId);
      setMessages((prev) =>
        prev.filter((m) => m.id !== msgId && m.message_id !== msgId)
      );
      dispatch(deleteAgencyMessage({ convKey, messageId: msgId }));
      if (editingMsg?.id === msgId) {
        cancelEdit();
      }
      setMsgToDelete(null);
      toast.success("Message deleted");
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to delete message");
    } finally {
      setDeletingMsgId(null);
    }
  };

  const handleCopyText = async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Text copied to clipboard");
    } catch {
      toast.error("Failed to copy text");
    }
  };

  const handleFormSubmit = (e) => {
    e?.preventDefault();
    if (editingMsg) {
      saveEdit();
    } else {
      handleSendMessage();
    }
  };

  const drawerContent = (
    <div
      className={`fixed inset-0 !m-0 !mt-0 z-[9999] flex justify-end font-sans transition-opacity duration-300 ${isClosing ? "opacity-0 pointer-events-none" : "opacity-100 animate-in fade-in duration-300"
        }`}
      style={{ margin: 0, marginTop: 0 }}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${isClosing ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        onClick={handleClose}
      />

      {/* Drawer Panel */}
      <div
        className={`relative w-full sm:w-[480px] bg-card h-full flex flex-col z-10 border-l border-border shadow-2xl transition-transform duration-300 ease-in-out ${isClosing
          ? "translate-x-full pointer-events-none"
          : "translate-x-0 animate-in slide-in-from-right duration-300"
          }`}
      >
        {/* 1. Drawer Header */}
        <div className="p-4 border-b border-border bg-card flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-card border-2 border-emerald-500/30 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
              {showAgencyLogo ? (
                <img
                  src={agencyLogo}
                  alt={agencyName}
                  className="w-full h-full object-cover"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <Building2 className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-foreground truncate font-display">
                  {agencyName}
                </span>
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
              {isTripStarted ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                  <History className="w-3.5 h-3.5" />
                  Trip Started • Inquiry Closed
                </p>
              ) : (
                <p className="text-[11px] font-semibold flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full transition-colors ${operatorOnline ? "bg-emerald-500 animate-pulse" : "bg-stone-400"
                      }`}
                  />
                  <span className={operatorOnline ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
                    {operatorOnline ? "Online" : "Away"}
                  </span>
                  {wsConnected && (
                    <span className="text-[9px] text-muted-foreground/60 font-normal">
                      • Live
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-foreground transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Trip Context Badge */}
        {tripName && (
          <div className="p-3 bg-muted/40 border-b border-border/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-foreground truncate block">
                  {tripName}
                </span>
                {tripPrice && (
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    ₹{Number(tripPrice).toLocaleString()} / traveler
                  </span>
                )}
              </div>
            </div>
            <Badge
              variant="outline"
              className={`text-[10px] shrink-0 ${isTripStarted
                ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                : "bg-primary/10 text-primary border-primary/20"
                }`}
            >
              {isTripStarted ? "Past Departure" : "Trip Inquiry"}
            </Badge>
          </div>
        )}

        {/* 3. Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/10 scroll-thin">
          <div className="text-center my-2">
            <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase px-2.5 py-1 bg-card rounded-full border border-border/80">
              {isTripStarted ? "Historical Inquiry Conversation" : "Live Support Chat"}
            </span>
          </div>

          {/* Clean empty state when no messages exist yet */}
          {messages.length === 0 && !loading && (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-500/20 shadow-xs">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-foreground font-display">
                  Direct inquiry with {agencyName}
                </h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Ask anything about the itinerary, pickup locations, or booking details.
                </p>
              </div>
            </div>
          )}

          {loading && messages.length === 0 && (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}

          {messages.map((m, idx) => {
            const msgId = m.id || m.message_id;
            const isExplicitCustomer = m.sender_role === "CUSTOMER" || m.sender === "customer";
            const isExplicitAgency = m.sender_role === "AGENCY" || m.sender === "agency";
            const isSentByMe = Boolean(
              currentUser?.user_id &&
              (m.sender_id === currentUser.user_id || m.senderId === currentUser.user_id)
            );
            // In the consumer drawer, messages with customer role or sent by me (when not agency-replied) are "mine"
            const isMine = isExplicitCustomer || (isSentByMe && !isExplicitAgency);
            const isAgency = !isMine;
            const isBeingEdited = editingMsg?.id === msgId;

            return (
              <MessageBubble
                key={msgId || idx}
                message={m}
                isMine={isMine}
                canCopy={Boolean(m.text || m.message)}
                canReply={false}
                canEdit={isMine && Boolean(msgId) && !String(msgId).startsWith("temp-")}
                canDelete={isMine && Boolean(msgId)}
                isBeingEdited={isBeingEdited}
                showInlineMeta={true}
                timeString={formatMessageTime(m)}
                senderAvatar={
                  isAgency ? (
                    <div className="w-8 h-8 rounded-2xl bg-card border border-emerald-500/20 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                      {showAgencyLogo ? (
                        <img
                          src={agencyLogo}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={() => setLogoFailed(true)}
                        />
                      ) : (
                        <Building2 className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                  ) : null
                }
                bubbleClassName="leading-snug text-xs sm:text-sm"
                mineBubbleClassName="bg-primary text-primary-foreground rounded-tr-xs"
                otherBubbleClassName="bg-card border border-border text-foreground rounded-tl-xs"
                onCopy={() => handleCopyText(m.text || m.message)}
                onEdit={() => startEdit(m)}
                onDelete={() => setMsgToDelete(m)}
                onCancelEdit={cancelEdit}
              />
            );
          })}

          {/* Typing Indicator */}
          {operatorTyping && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground italic py-1 px-3 bg-muted/60 rounded-full w-fit animate-in fade-in duration-200">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{agencyName} is typing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 4. Suggested Questions Pills */}
        {!isTripStarted && currentUser && !loading && messages.length === 0 && (
          <div className="p-3 border-t border-border/80 bg-card space-y-2 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>SUGGESTED QUESTIONS</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="px-3 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-medium shrink-0 transition-colors border border-border/60 text-left cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. Input Bar */}
        <div className="p-3 sm:p-4 border-t border-border bg-card shrink-0">
          <EditMessageBanner
            editingMsg={editingMsg}
            onCancel={cancelEdit}
          />

          {isTripStarted ? (
            <div className="p-3 rounded-2xl bg-muted/60 border border-border/80 flex items-center gap-2.5 text-xs text-muted-foreground">
              <Lock className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <span className="font-semibold text-foreground block">
                  Inquiries Closed
                </span>
                <span>
                  This trip has started. Inquiries for this departure are now closed. Historical messages are kept for reference.
                </span>
              </div>
            </div>
          ) : !currentUser ? (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/5 via-primary/[0.02] to-transparent border border-primary/20 space-y-3 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-foreground font-display">
                    Have questions about this trip?
                  </h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Sign in to chat directly with {agencyName} and get instant answers about itinerary, pickup, and bookings.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleLoginClick}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-2 shadow-sm hover:shadow-md active:scale-98 transition-all cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Chat</span>
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2"
            >
              <Input
                ref={inputRef}
                value={inputVal}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && editingMsg) cancelEdit();
                }}
                placeholder={editingMsg ? "Edit your message... (Esc to cancel)" : "Ask the tour operator any question..."}
                disabled={sending || savingEdit}
                className="rounded-2xl text-xs sm:text-sm h-11 bg-muted/30 focus-visible:ring-1"
              />
              <Button
                type="submit"
                disabled={!inputVal.trim() || sending || savingEdit}
                className="h-11 px-4 rounded-2xl bg-primary text-primary-foreground font-bold text-xs gap-1.5 shadow-md cursor-pointer shrink-0"
              >
                {sending || savingEdit ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : editingMsg ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </>
                )}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Delete Message Confirmation Dialog */}
      <DeleteMessageDialog
        open={Boolean(msgToDelete)}
        onOpenChange={(open) => !open && !deletingMsgId && setMsgToDelete(null)}
        loading={Boolean(deletingMsgId)}
        title="Delete message?"
        description="Are you sure you want to delete this message? This action cannot be undone."
        onConfirm={() => deleteMessage(msgToDelete?.id || msgToDelete?.message_id)}
      />
    </div>
  );

  return typeof document !== "undefined" ? createPortal(drawerContent, document.body) : drawerContent;
}
