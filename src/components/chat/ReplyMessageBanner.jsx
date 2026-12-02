import React from "react";
import { Reply, X } from "lucide-react";

/**
 * ReplyMessageBanner
 * Reusable banner displayed above the message input when replying to a message.
 */
export default function ReplyMessageBanner({
  replyingMsg,
  onCancel,
  className = "",
}) {
  if (!replyingMsg) return null;

  const targetName =
    replyingMsg.user_name ||
    replyingMsg.sender_name ||
    replyingMsg.customerName ||
    replyingMsg.agencyName ||
    "member";

  const previewSnippet =
    replyingMsg.text ||
    replyingMsg.message ||
    (replyingMsg.image ? "[Photo]" : replyingMsg.audio_url ? "[Voice Note]" : "");

  return (
    <div
      className={`px-4 py-2 border-t border-border flex items-center justify-between bg-muted/40 text-xs ${className}`}
      data-testid="chat-reply-banner"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Reply className="w-4 h-4 text-primary shrink-0" />
        <div className="min-w-0">
          <div className="font-semibold text-foreground truncate">
            Replying to {targetName}
          </div>
          <div className="text-muted-foreground truncate text-[11px]">
            {previewSnippet}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="p-1 text-muted-foreground hover:text-foreground shrink-0 rounded-full hover:bg-muted transition-colors cursor-pointer"
        title="Cancel reply"
        aria-label="Cancel reply"
        data-testid="cancel-reply-btn"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
