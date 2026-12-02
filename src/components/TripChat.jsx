import { useEffect, useRef, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { api, formatApiError, BACKEND_BASE } from "@/lib/api";
import { openBackendSocket, canReconnectSocket } from "@/lib/websocket";
import { formatChatStamp } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import UserAvatar from "@/components/UserAvatar";
import {
  ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator as DmSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Send, Image as ImageIcon, X, Loader2, Check, ArrowDown,
  Mic, Play, Pause, Square,
  Copy, Pencil, Trash2, Reply, RotateCcw, AlertCircle, Building2,
  Lock, History, ShieldCheck, ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import {
  MessageBubble,
  ReplyMessageBanner,
  EditMessageBanner,
  DeleteMessageDialog,
} from "@/components/chat";
import {
  setMessages, prependMessages, addMessage, updateMessage, markDeleted, setConnected,
} from "@/store/slices/chatSlice";
import { isCommercialTrip } from "@/lib/tripClassification";

import { upsertTrip } from "@/store/slices/tripsSlice";

const MAX_VOICE_MS = 60_000;

const fmtDuration = (ms) => {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * One message list, one API, one WS event family (message / message_edited
 * / message_deleted). Voice notes are just chat_messages documents with an
 * audio_url field — recorded here, sent through the same send path as
 * text/images, no separate collection, endpoint, or frontend merge step.
 */
const EMPTY_MESSAGES = [];

export default function TripChat({ tripId, onClose }) {
  const { user } = useAuth();
  const { agencyProfile, isTourOperator, isApprovedAgency } = useWorkspace();
  const dispatch = useDispatch();

  // Read trip metadata directly from normalized Redux cache
  const reduxTrip = useSelector((s) => s.trips?.byId[tripId]);
  const [tripInfo, setTripInfo] = useState(() => reduxTrip || null);

  useEffect(() => {
    if (!tripId) return;
    if (reduxTrip) setTripInfo(reduxTrip);

    let mounted = true;
    api.get(`/trips/${tripId}`).then((res) => {
      if (mounted && res.data) {
        setTripInfo(res.data);
        dispatch(upsertTrip(res.data));
      }
    }).catch(() => { });
    return () => { mounted = false; };
  }, [tripId, reduxTrip, dispatch]);

  const rawStatus = (tripInfo?.status || tripInfo?.trip_status || "").trim().toLowerCase();
  const isCompleted = rawStatus === "completed" || tripInfo?.is_completed === true;
  const isArchived = rawStatus === "archived" || rawStatus === "cancelled";
  const isReadOnly = isCompleted || isArchived;

  const isTripAgencyHost = Boolean(
    isApprovedAgency ||
    isTourOperator ||
    (isCommercialTrip(tripInfo) && tripInfo?.leader_id === user?.user_id)
  );



  const myAgencyLogo =
    agencyProfile?.logo_url ||
    user?.agency_logo ||
    user?.agency_profile?.logo_url ||
    tripInfo?.agency_logo ||
    tripInfo?.host_logo;

  const myAgencyName =
    agencyProfile?.display_name ||
    user?.agency_name ||
    user?.agency_profile?.display_name ||
    tripInfo?.agency_name ||
    "Travel Agency";

  const messages = useSelector((s) => s.chat?.byTrip[tripId]?.messages || EMPTY_MESSAGES);
  const connected = useSelector((s) => !!s.chat.byTrip[tripId]?.connected);

  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [sending, setSending] = useState(false);
  const [editingMsg, setEditingMsg] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingMsgId, setDeletingMsgId] = useState(null);
  const [msgToDelete, setMsgToDelete] = useState(null);
  const [replyingMsg, setReplyingMsg] = useState(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const scrollToAndHighlightMessage = (targetMsgId) => {
    if (!targetMsgId) return;
    const el = document.getElementById(`chat-msg-${targetMsgId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMsgId(targetMsgId);
      setTimeout(() => setHighlightedMsgId(null), 2200);
    } else {
      toast.info("Original message is further up in history");
    }
  };




  // --- Voice note recording (sends through the same chat send path) ---
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(0);
  const voiceTimerRef = useRef(null);
  const streamRef = useRef(null);

  const wsRef = useRef(null);
  const scrollRef = useRef(null);
  const fileRef = useRef(null);
  const editFileRef = useRef(null);
  const pingRef = useRef(null);
  const reconnectRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const isInitialScrollDone = useRef(false);

  useEffect(() => {
    isInitialScrollDone.current = false;
  }, [tripId]);

  const [loadingHistory, setLoadingHistory] = useState(() => messages.length === 0);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [hasMoreEarlier, setHasMoreEarlier] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/chat`, { params: { limit: 25 } });
      const fresh = data || [];
      if (fresh.length < 25) setHasMoreEarlier(false);
      dispatch(setMessages({ tripId, messages: fresh }));
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message);
    } finally {
      setLoadingHistory(false);
      isInitialScrollDone.current = false;
    }
  }, [tripId, dispatch]);

  const loadEarlierMessages = useCallback(async () => {
    if (loadingEarlier || !hasMoreEarlier || messages.length === 0) return;
    const oldest = messages[0];
    const cursor = oldest?.created_at || oldest?.msg_id;
    if (!cursor) return;
    setLoadingEarlier(true);
    try {
      const { data } = await api.get(`/trips/${tripId}/chat`, {
        params: { limit: 25, before: cursor },
      });
      if (!data || data.length < 25) {
        setHasMoreEarlier(false);
      }
      if (data && data.length > 0) {
        const prevScrollHeight = scrollRef.current?.scrollHeight || 0;
        const prevScrollTop = scrollRef.current?.scrollTop || 0;
        dispatch(prependMessages({ tripId, messages: data }));
        requestAnimationFrame(() => {
          if (scrollRef.current) {
            const newScrollHeight = scrollRef.current.scrollHeight;
            scrollRef.current.scrollTop = prevScrollTop + (newScrollHeight - prevScrollHeight);
          }
        });
      }
    } catch (err) {
      console.error("Failed to load earlier chat messages", err);
    } finally {
      setLoadingEarlier(false);
    }
  }, [tripId, dispatch, loadingEarlier, hasMoreEarlier, messages]);

  const onScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 150);
    if (scrollTop < 30 && hasMoreEarlier && !loadingEarlier && messages.length >= 25) {
      loadEarlierMessages();
    }
  };

  const openWS = useCallback(() => {
    if (!user?.user_id || !tripId || !BACKEND_BASE) return;
    // Auth via the httpOnly session cookie sent with the handshake (B2, WEB-13).
    const ws = openBackendSocket(`/api/ws/trips/${encodeURIComponent(tripId)}/chat`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      dispatch(setConnected({ tripId, connected: true }));
      pingRef.current = setInterval(() => {
        if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
      }, 25000);
    };

    ws.onmessage = (ev) => {
      if (wsRef.current !== ws) return;
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "message" && msg.data) {
          dispatch(addMessage({ tripId, message: msg.data }));
        } else if (msg.type === "message_edited" && msg.data) {
          dispatch(updateMessage({ tripId, message: { ...msg.data, edited: true } }));
        } else if (msg.type === "message_deleted" && msg.data?.msg_id) {
          dispatch(markDeleted({ tripId, msg_id: msg.data.msg_id }));
        } else if (msg.type === "error") {
          toast.error(msg.detail || "Chat error");
        }
      } catch (e) {
        console.error("WS parse error:", e);
      }
    };

    ws.onclose = (event) => {
      if (wsRef.current !== ws) return;
      dispatch(setConnected({ tripId, connected: false }));
      if (pingRef.current) clearInterval(pingRef.current);
      if (canReconnectSocket(event)) {
        reconnectRef.current = setTimeout(() => { if (wsRef.current === ws) openWS(); }, 3000);
      }
    };

    ws.onerror = () => { try { ws.close(); } catch { } };
  }, [tripId, user?.user_id, dispatch]);

  useEffect(() => {
    if (!tripId || !user?.user_id) return;
    let cancelled = false;
    setLoadingHistory(true);
    loadHistory();
    const t = setTimeout(() => { if (!cancelled) openWS(); }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
      clearTimeout(reconnectRef.current);
      dispatch(setConnected({ tripId, connected: false }));
      if (pingRef.current) clearInterval(pingRef.current);
      if (wsRef.current) {
        const w = wsRef.current;
        wsRef.current = null;
        try { w.close(); } catch { }
      }
    };
  }, [tripId, user?.user_id, dispatch, loadHistory, openWS]);

  // Keep view position at the latest message automatically without requiring manual scroll
  useEffect(() => {
    if (!scrollRef.current || messages.length === 0) return;

    if (!isInitialScrollDone.current) {
      // First load: position at bottom instantly before paint
      const el = scrollRef.current;
      el.scrollTop = el.scrollHeight;
      isInitialScrollDone.current = true;

      // Lock bottom position across layout/image loads
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      });
      setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 100);
      setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 300);
      return;
    }

    // Subsequent messages: scroll to bottom if near bottom or if current user sent message
    const el = scrollRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 200;
    const lastMsg = messages[messages.length - 1];
    const currentUserId = user?.user_id || user?.id;
    const msgAuthorId = lastMsg?.user_id || lastMsg?.sender_id || lastMsg?.userId;
    const isMine = Boolean(currentUserId && msgAuthorId && String(currentUserId) === String(msgAuthorId));

    if (nearBottom || isMine) {
      scrollToBottom("smooth");
    }
  }, [messages, tripId, user?.user_id, user?.id, scrollToBottom]);


  useEffect(() => {
    if (editingMsg) inputRef.current?.focus();
  }, [editingMsg]);

  // Clean up mic/timer if this component unmounts mid-recording.
  useEffect(() => () => {
    if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
  }, []);

  const compressAndPreview = (file) => {
    if (!file.type.startsWith("image/")) { toast.error("Please pick an image"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be under 5 MB"); return; }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      const MAX_DIM = 1200;
      let width = img.width;
      let height = img.height;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      setImagePreview(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = url;
  };

  const onPickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressAndPreview(file);
  };

  const onReplaceImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressAndPreview(file);
  };


  // Single send path for text, image, AND voice — same endpoint, same WS
  // message type, just different fields on the payload.
  const sendPayload = async (payload) => {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: "message", ...payload }));
      return null;
    } else {
      const { data } = await api.post(`/trips/${tripId}/chat`, payload);
      return data;
    }
  };

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed && !imagePreview) return;

    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const currentImg = imagePreview;
    const currentText = trimmed;
    const replyToId = replyingMsg ? replyingMsg.msg_id : null;
    const replyToText = replyingMsg
      ? replyingMsg.text || (replyingMsg.image ? "[Photo]" : "[Voice Note]")
      : null;
    const replyToUserName = replyingMsg ? replyingMsg.user_name : null;

    // Optimistic local message insertion
    const currentUserId = user?.user_id || user?.id;
    const tempMsg = {
      msg_id: tempId,
      trip_id: tripId,
      user_id: currentUserId,
      user_name: user?.name || "Me",
      user_picture: user?.picture || "",
      text: currentText,
      image: currentImg,
      local_preview: currentImg,
      reply_to_id: replyToId,
      reply_to_text: replyToText,
      reply_to_user_name: replyToUserName,
      created_at: new Date().toISOString(),
      status: currentImg ? "uploading" : "sent",
    };

    dispatch(addMessage({ tripId, message: tempMsg }));
    setText("");
    setImagePreview(null);
    setReplyingMsg(null);
    if (fileRef.current) fileRef.current.value = "";
    setTimeout(() => scrollToBottom(), 0);

    try {
      const serverMsg = await sendPayload({
        text: currentText,
        image: currentImg,
        reply_to_id: replyToId,
        reply_to_text: replyToText,
        reply_to_user_name: replyToUserName,
      });
      if (serverMsg) {
        dispatch(addMessage({ tripId, message: serverMsg }));
      } else {
        dispatch(updateMessage({ tripId, message: { msg_id: tempId, status: "sent" } }));
      }
    } catch (err) {
      dispatch(updateMessage({ tripId, message: { msg_id: tempId, status: "failed" } }));
    }
  };


  const retrySendMessage = async (msg) => {
    const imgData = msg.local_preview || msg.image;
    dispatch(updateMessage({ tripId, message: { msg_id: msg.msg_id, status: "uploading" } }));
    try {
      const serverMsg = await sendPayload({ text: msg.text || "", image: imgData });
      if (serverMsg) {
        dispatch(addMessage({ tripId, message: serverMsg }));
      } else {
        dispatch(updateMessage({ tripId, message: { msg_id: msg.msg_id, status: "sent" } }));
      }
    } catch (err) {
      dispatch(updateMessage({ tripId, message: { msg_id: msg.msg_id, status: "failed" } }));
    }
  };


  const cancelFailedMessage = (msgId) => {
    dispatch(markDeleted({ tripId, msg_id: msgId }));
  };


  const startEdit = (msg) => {
    if (msg.deleted || msg.audio_url) return; // voice notes aren't editable
    setEditingMsg({ msg_id: msg.msg_id, original_text: msg.text || "", original_image: msg.image || null });
    setText(msg.text || "");
    setImagePreview(msg.image || null);
    if (fileRef.current) fileRef.current.value = "";
    if (editFileRef.current) editFileRef.current.value = "";
  };

  const cancelEdit = () => {
    setEditingMsg(null);
    setText("");
    setImagePreview(null);
    if (editFileRef.current) editFileRef.current.value = "";
  };

  const saveEdit = async () => {
    const trimmed = text.trim();
    if (!trimmed && !imagePreview) { toast.error("Message cannot be empty"); return; }
    setSavingEdit(true);
    try {
      const { data } = await api.put(`/trips/${tripId}/chat/${editingMsg.msg_id}`, {
        text: trimmed,
        image: imagePreview,
      });
      dispatch(updateMessage({
        tripId,
        message: {
          msg_id: editingMsg.msg_id,
          ...data,
          text: data?.text ?? trimmed,
          image: data?.image ?? imagePreview,
          edited: true,
        },
      }));
      setEditingMsg(null);
      setText("");
      setImagePreview(null);
      toast.success("Message updated");
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message || "Failed to edit message");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSubmit = () => {
    if (editingMsg) saveEdit();
    else sendMessage();
  };

  const deleteMessage = async (msgId) => {
    setDeletingMsgId(msgId);
    try {
      await api.delete(`/trips/${tripId}/chat/${msgId}`);
      dispatch(markDeleted({ tripId, msg_id: msgId }));
      if (editingMsg?.msg_id === msgId) cancelEdit();

    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message || "Failed to delete message");
    } finally {
      setDeletingMsgId(null);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    if (e.key === "Escape" && editingMsg) cancelEdit();
  };

  const canSend = editingMsg
    ? (text.trim() || imagePreview) &&
    (text.trim() !== editingMsg.original_text || imagePreview !== editingMsg.original_image)
    : text.trim() || imagePreview;

  // --- Voice note recording ---
  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { toast.error("Mic not supported"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "audio/ogg";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      mediaRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => finalizeVoice(mime);
      rec.start(200); // 200ms timeslice ensures chunks stream continuously!
      startedAtRef.current = Date.now();
      setElapsed(0);
      setRecording(true);
      voiceTimerRef.current = setInterval(() => {
        const ms = Date.now() - startedAtRef.current;
        setElapsed(ms);
        if (ms >= MAX_VOICE_MS) stopRecording(); // hard cap
      }, 100);
    } catch {
      toast.error("Microphone permission denied");
    }
  };

  const stopRecording = () => {
    try { mediaRef.current?.stop(); } catch { }
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
    if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
    setRecording(false);
  };

  const cancelRecording = () => {
    chunksRef.current = []; // finalizeVoice() no-ops on empty chunks
    stopRecording();
    setElapsed(0);
  };

  const finalizeVoice = async (mime) => {
    if (!chunksRef.current || !chunksRef.current.length) return;
    const dur = Math.max(500, Date.now() - (startedAtRef.current || Date.now()));
    const blob = new Blob(chunksRef.current, { type: mime });
    if (blob.size === 0) return;
    setSending(true);
    try {
      const b64 = await new Promise((res) => {
        const r = new FileReader();
        r.onloadend = () => res(String(r.result).split(",", 2)[1]);
        r.readAsDataURL(blob);
      });
      const cleanMime = (mime || "audio/webm").split(";")[0].trim();
      const serverMsg = await sendPayload({ text: "", image: null, audio_b64: b64, audio_mime: cleanMime, audio_duration_ms: dur });
      if (serverMsg) {
        dispatch(addMessage({ tripId, message: serverMsg }));
      }
      setTimeout(() => scrollToBottom(), 0);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message || "Failed to send voice note");
    } finally {
      setSending(false);
      setElapsed(0);
      chunksRef.current = [];
    }
  };

  return (
    <div
      className="flex flex-col h-full w-full min-h-0 max-h-full bg-card overflow-hidden flex-1"
      data-testid="trip-chat-panel"
    >

      {/* Header */}
      {/* <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 -ml-1 text-muted-foreground hover:text-foreground md:hidden"
              aria-label="Back to Map"
              data-testid="chat-mobile-back-btn"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="font-display font-bold tracking-tight text-base">Group Chat</div>
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-[#34C759]" : "bg-[#FFCC00]"}`} />
          {connected ? "Live" : "Reconnecting…"}
        </div>
      </div> */}


      {/* Messages + scroll-down button */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3 scroll-thin relative"
          data-testid="chat-messages"
        >

          {loadingHistory && messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2 text-xs font-semibold">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Loading chat history…</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-12">
              <div className="font-display text-base mb-1">No messages yet</div>
              Be the first to say hi to the group.
            </div>
          ) : null}

          {hasMoreEarlier && messages.length >= 25 && (
            <div className="flex justify-center py-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={loadEarlierMessages}
                disabled={loadingEarlier}
                className="text-xs text-muted-foreground hover:text-foreground h-7 px-3 rounded-full bg-muted/40 hover:bg-muted"
              >
                {loadingEarlier ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    Loading earlier messages…
                  </>
                ) : (
                  "↑ Load earlier messages"
                )}
              </Button>
            </div>
          )}

          {messages.map((m) => {
            const currentUserId = user?.user_id || user?.id;
            const msgAuthorId = m.user_id || m.sender_id || m.userId;
            const mine = Boolean(currentUserId && msgAuthorId && String(currentUserId) === String(msgAuthorId));
            const isBeingEdited = editingMsg?.msg_id === m.msg_id;
            const canEdit = mine && !m.deleted && !m.audio_url;
            const canDelete = mine && !m.deleted;
            const canCopy = Boolean(m.text && !m.deleted);

            const isMsgFromAgencyHost = Boolean(
              m.sender_role === "AGENCY" ||
              m.is_host ||
              (isCommercialTrip(tripInfo) && m.user_id === tripInfo.leader_id) ||
              (mine && isTripAgencyHost)
            );

            const senderAvatar = mine
              ? (isTripAgencyHost ? (myAgencyLogo || user?.picture) : user?.picture)
              : (isMsgFromAgencyHost ? (m.agency_logo || tripInfo?.agency_logo || tripInfo?.host_logo || m.user_picture) : m.user_picture);

            const senderDisplayName = mine
              ? (isTripAgencyHost ? myAgencyName : "You")
              : (isMsgFromAgencyHost ? (m.agency_name || tripInfo?.agency_name || m.user_name || "Travel Agency") : m.user_name);

            return (
              <MessageBubble
                key={m.msg_id}
                message={m}
                isMine={mine}
                canCopy={canCopy}
                canReply={!m.deleted}
                canEdit={canEdit}
                canDelete={canDelete}
                isBeingEdited={isBeingEdited}
                isHighlighted={highlightedMsgId === m.msg_id}
                showSenderMeta={true}
                senderAvatar={
                  <UserAvatar
                    src={senderAvatar}
                    name={senderDisplayName}
                    size="sm"
                    className="w-8 h-8 flex-shrink-0"
                  />
                }
                senderName={senderDisplayName}
                senderBadge={
                  isMsgFromAgencyHost ? (
                    <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                      <Building2 className="w-2.5 h-2.5" /> Host
                    </span>
                  ) : null
                }
                onReply={(msg) => setReplyingMsg(msg)}
                onEdit={(msg) => startEdit(msg)}
                onDelete={(msg) => setMsgToDelete(msg)}
                onCancelEdit={cancelEdit}
                onQuoteClick={scrollToAndHighlightMessage}
                onRetryImage={retrySendMessage}
                onCancelImageUpload={cancelFailedMessage}
              />
            );
          })}
        </div>

        {/* Scroll-to-bottom floating button */}
        {showScrollBtn && (
          <button
            type="button"
            onClick={() => scrollToBottom()}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-card border border-border shadow-md flex items-center justify-center text-primary hover:bg-muted active:scale-95 transition-all z-10"
            title="Scroll to latest"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <DeleteMessageDialog
        open={Boolean(msgToDelete)}
        onOpenChange={(open) => { if (!open) setMsgToDelete(null); }}
        loading={deletingMsgId === msgToDelete?.msg_id}
        title="Delete message?"
        description="This message will be permanently deleted for everyone in this trip group. This action cannot be undone."
        onConfirm={async () => {
          if (!msgToDelete) return;
          const targetId = msgToDelete.msg_id;
          setMsgToDelete(null);
          await deleteMessage(targetId);
        }}
      />

      {/* Replying banner */}
      <ReplyMessageBanner
        replyingMsg={replyingMsg}
        onCancel={() => setReplyingMsg(null)}
      />

      {/* Editing banner */}
      <EditMessageBanner
        editingMsg={editingMsg}
        onCancel={cancelEdit}
        className="mx-3 mt-2 mb-0"
      />

      {/* Image preview strip */}

      {imagePreview && (
        <div className="px-4 py-2 border-t border-neutral-200 flex items-center gap-2 bg-neutral-50">
          <img src={imagePreview} alt="preview" className="h-12 w-12 object-cover rounded" />
          <div className="text-xs text-muted-foreground flex-1">
            {editingMsg ? "Replacing image" : "Image ready to send"}
          </div>
          {editingMsg && (
            <>
              <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={onReplaceImage} />
              <button
                type="button"
                className="text-xs text-blue-600 hover:underline mr-1"
                onClick={() => editFileRef.current?.click()}
              >
                Swap
              </button>
            </>
          )}
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              setImagePreview(null);
              if (fileRef.current) fileRef.current.value = "";
              if (editFileRef.current) editFileRef.current.value = "";
            }}
            data-testid="chat-remove-image-btn"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* ─── Bottom Bar: Active Input OR View-Only / Historical Banner ────── */}
      {isArchived ? (
        <div className="px-4 py-3.5 border-t border-border bg-muted/40 text-center flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground select-none shrink-0 shadow-inner">
          <History className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Archived Departure · Preserved as a historical record</span>
        </div>
      ) : isCompleted ? (
        <div className="px-4 py-3.5 border-t border-border bg-muted/30 text-center flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground select-none shrink-0 shadow-inner">
          <Lock className="w-4 h-4 text-primary shrink-0" />
          <span>Trip Completed · Chat is preserved in view-only mode</span>
        </div>
      ) : recording ? (
        <div className="px-3 py-3 border-t border-neutral-200 flex items-center gap-3" data-testid="voice-recording-bar">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF3B30] animate-pulse shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-mono font-semibold">{fmtDuration(elapsed)} / 1:00</div>
            <div className="h-1 bg-muted rounded-full overflow-hidden mt-1">
              <div className="h-full bg-[#FF3B30] transition-all" style={{ width: `${Math.min(100, (elapsed / MAX_VOICE_MS) * 100)}%` }} />
            </div>
          </div>
          <Button type="button" variant="outline" onClick={cancelRecording} data-testid="voice-cancel-btn">
            Cancel
          </Button>
          <Button type="button" onClick={stopRecording} className="bg-[#34C759] hover:bg-[#16a34a] text-white" data-testid="voice-stop-send-btn">
            <Square className="w-4 h-4 mr-2" /> Send
          </Button>
        </div>
      ) : (
        <div className="px-3 py-3 border-t border-neutral-200 flex items-center gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickImage} data-testid="chat-image-input" />
          <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={onReplaceImage} />

          <Button
            size="icon"
            variant="ghost"
            onClick={() => editingMsg ? editFileRef.current?.click() : fileRef.current?.click()}
            disabled={sending || savingEdit}
            data-testid="chat-pick-image-btn"
            title={editingMsg ? "Replace image" : "Attach image"}
          >
            <ImageIcon className={`w-5 h-5 ${editingMsg ? "text-blue-500" : "text-muted-foreground"}`} />
          </Button>

          {!editingMsg && (
            <Button
              size="icon"
              variant="ghost"
              onClick={startRecording}
              disabled={sending}
              data-testid="chat-record-voice-btn"
              title="Record a voice note"
            >
              {sending ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /> : <Mic className="w-5 h-5 text-muted-foreground" />}
            </Button>
          )}

          <Input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={editingMsg ? "Edit your message…" : "Type a message…"}
            className={`flex-1 transition-colors ${editingMsg ? "border-blue-400 focus-visible:ring-blue-400" : ""}`}
            disabled={sending || savingEdit}
            data-testid="chat-input"
          />

          <Button
            onClick={handleSubmit}
            disabled={sending || savingEdit || !canSend}
            className={`text-white transition-colors ${editingMsg ? "bg-blue-600 hover:bg-blue-700" : "bg-[#002FA7] hover:bg-[#001f6e]"
              }`}
            data-testid="chat-send-btn"
          >
            {sending || savingEdit ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingMsg ? (
              <Check className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
