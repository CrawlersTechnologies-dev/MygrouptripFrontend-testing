import { useState, useCallback } from "react";
import { toast } from "sonner";

/**
 * useChatActions
 * Headless hook for managing common chat message interactions:
 * - editing message state
 * - replying message state
 * - deleting confirmation state
 * - clipboard copying
 */
export function useChatActions() {
  const [editingMsg, setEditingMsg] = useState(null);
  const [replyingMsg, setReplyingMsg] = useState(null);
  const [msgToDelete, setMsgToDelete] = useState(null);

  const startEdit = useCallback((msg, setText) => {
    setEditingMsg(msg);
    if (typeof setText === "function") {
      setText(msg?.text || msg?.message || "");
    }
  }, []);

  const cancelEdit = useCallback((resetText) => {
    setEditingMsg(null);
    if (typeof resetText === "function") {
      resetText("");
    }
  }, []);

  const startReply = useCallback((msg) => {
    setReplyingMsg(msg);
  }, []);

  const cancelReply = useCallback(() => {
    setReplyingMsg(null);
  }, []);

  const copyText = useCallback(async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Text copied to clipboard");
    } catch {
      toast.error("Failed to copy text");
    }
  }, []);

  return {
    editingMsg,
    setEditingMsg,
    startEdit,
    cancelEdit,
    replyingMsg,
    setReplyingMsg,
    startReply,
    cancelReply,
    msgToDelete,
    setMsgToDelete,
    copyText,
  };
}
