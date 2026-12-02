import React from "react";
import { Check, CheckCheck, Loader2, AlertCircle, RotateCcw, Reply } from "lucide-react";
import MessageActionMenu from "./MessageActionMenu";
import AudioBubble from "./AudioBubble";

/**
 * Format timestamp safely for message display
 */
export function formatChatTimestamp(val) {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/**
 * Reusable MessageBubble component.
 * Shared across Group Chat (TripChat) and Inquiry Chat (AgencyChatDrawer).
 */
export default function MessageBubble({
  message,
  isMine = false,
  canCopy = true,
  canReply = false,
  canEdit = false,
  canDelete = false,
  showReadReceipt = false,
  isRead = false,
  isBeingEdited = false,
  isHighlighted = false,

  // Metadata / Sender Display
  senderAvatar = null,
  senderName = "",
  senderBadge = null,
  showSenderMeta = false,
  showInlineMeta = false,
  timeString = "",

  // Action callbacks
  onCopy,
  onReply,
  onEdit,
  onDelete,
  onCancelEdit,
  onQuoteClick,
  onRetryImage,
  onCancelImageUpload,

  // Custom styles
  className = "",
  bubbleClassName = "",
  mineBubbleClassName = "bg-[#002FA7] text-white rounded-tr-sm",
  otherBubbleClassName = "bg-neutral-100 dark:bg-card border border-border/80 text-foreground rounded-tl-sm",
  children,
}) {
  const msgId = message?.msg_id || message?.id || message?.message_id;
  const isDeleted = Boolean(message?.deleted);
  const textContent = message?.text || message?.message || "";
  const displayTime = timeString || formatChatTimestamp(message?.created_at || message?.sent_at || message?.timestamp);

  const handleCopy = async () => {
    if (onCopy) {
      onCopy(textContent);
      return;
    }
    if (textContent) {
      try {
        await navigator.clipboard.writeText(textContent);
      } catch (err) {
        console.error("Failed to copy message:", err);
      }
    }
  };

  return (
    <div
      id={msgId ? `chat-msg-${msgId}` : undefined}
      data-testid={msgId ? `chat-msg-${msgId}` : undefined}
      className={`flex items-start gap-2 transition-all duration-300 rounded-xl p-1.5 ${isMine ? "flex-row-reverse" : "flex-row"
        } ${isHighlighted
          ? "bg-amber-100 dark:bg-amber-900/40 ring-2 ring-amber-400 scale-[1.01]"
          : ""
        } ${className}`}
    >
      {/* Sender Avatar (Optional) */}
      {senderAvatar && <div className="shrink-0">{senderAvatar}</div>}

      <div className={`max-w-[78%] flex flex-col ${isMine ? "items-end" : "items-start"}`}>
        {/* Top Meta Row (Group Chat style) */}
        {showSenderMeta && (
          <div className="text-[11px] text-muted-foreground mb-0.5 px-1 flex items-center gap-1.5 flex-wrap">
            {!isMine && senderName && (
              <>
                <span className="font-semibold text-foreground/90">{senderName}</span>
                {senderBadge}
                <span>·</span>
              </>
            )}
            {displayTime && <span>{displayTime}</span>}
            {message?.edited && !isDeleted && <span>· edited</span>}
            {isBeingEdited && (
              <button
                type="button"
                className="text-orange-500 hover:underline ml-1 cursor-pointer font-medium"
                onClick={onCancelEdit}
                data-testid={`chat-cancel-edit-${msgId}`}
              >
                Cancel
              </button>
            )}
          </div>
        )}

        {/* Bubble Core */}
        {isDeleted ? (
          <div
            className={`rounded-2xl px-3 py-2 text-sm italic opacity-70 ${isMine ? mineBubbleClassName : otherBubbleClassName
              }`}
          >
            This message was deleted
          </div>
        ) : message?.audio_url ? (
          <div data-testid={`chat-msg-body-${msgId}`} className="relative group/bubble">
            <AudioBubble
              mine={isMine}
              url={message.audio_url}
              durationMs={message.audio_duration_ms}
              voiceId={message.voice_id}
            />
            {/* Action menu for audio notes (e.g. Delete) */}
            <div className="absolute top-1 right-1.5 z-10">
              <MessageActionMenu
                isMine={isMine}
                canCopy={false}
                canReply={canReply}
                canEdit={false}
                canDelete={canDelete}
                onReply={() => onReply?.(message)}
                onDelete={() => onDelete?.(message)}
              />
            </div>
          </div>
        ) : (
          <div
            data-testid={`chat-msg-body-${msgId}`}
            className={`rounded-2xl px-3.5 py-2 text-sm break-words transition-all select-text relative group group/bubble pr-6 ${isBeingEdited ? "opacity-60 ring-2 ring-blue-400 ring-offset-1" : ""
              } ${isMine ? mineBubbleClassName : otherBubbleClassName} ${bubbleClassName}`}
          >
            {/* WhatsApp-Style Hover Dropdown Trigger */}
            <div className="absolute top-1 right-1.5 z-10">
              <MessageActionMenu
                isMine={isMine}
                canCopy={canCopy && Boolean(textContent)}
                canReply={canReply}
                canEdit={canEdit}
                canDelete={canDelete}
                onCopy={handleCopy}
                onReply={() => onReply?.(message)}
                onEdit={() => onEdit?.(message)}
                onDelete={() => onDelete?.(message)}
              />
            </div>

            {/* Quoted Message Preview (Reply) */}
            {message?.reply_to_text && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onQuoteClick?.(message.reply_to_id);
                }}
                className={`text-xs border-l-2 pl-2 py-1 mb-1.5 rounded-sm cursor-pointer transition-all hover:opacity-90 active:scale-[0.99] ${isMine
                    ? "border-white/70 bg-black/25 text-white/95"
                    : "border-primary/70 bg-muted/80 text-foreground/95"
                  }`}
                title="Click to jump to original message"
                data-testid={`reply-quote-${msgId}`}
              >
                <div className="font-semibold text-[10px] opacity-90 truncate flex items-center justify-between gap-1">
                  <span>Replying to {message.reply_to_user_name || "member"}</span>
                  <Reply className="w-3 h-3 opacity-60 shrink-0" />
                </div>
                <div className="truncate text-[11px] opacity-80">{message.reply_to_text}</div>
              </div>
            )}

            {/* Image Attachment with Status Overlay */}
            {(message?.image || message?.local_preview) && (
              <div className="relative group overflow-hidden rounded-md mb-1 max-h-60 max-w-full">
                <img
                  src={message.local_preview || message.image}
                  alt="attached"
                  className="max-h-60 max-w-full object-contain bg-white/10 rounded-md"
                  onError={(e) => {
                    if (message.image && e.target.src !== message.image) {
                      e.target.src = message.image;
                    }
                  }}
                />
                {message?.status === "uploading" && (
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex flex-col items-center justify-center text-white text-xs gap-1.5 p-2 rounded-md">
                    <Loader2 className="w-5 h-5 animate-spin text-white" />
                    <span className="font-semibold text-[11px]">Uploading image…</span>
                  </div>
                )}
                {message?.status === "failed" && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-[2px] text-white flex flex-col items-center justify-center p-2 text-xs gap-1.5 text-center rounded-md">
                    <div className="flex items-center gap-1 text-red-400 font-bold text-[11px]">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Upload failed</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRetryImage?.(message);
                        }}
                        className="px-2.5 py-1 bg-primary text-primary-foreground font-bold rounded hover:opacity-90 text-[11px] shadow-xs flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Try again
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCancelImageUpload?.(msgId);
                        }}
                        className="px-2.5 py-1 bg-white/20 text-white font-medium rounded hover:bg-white/30 text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Custom Children or Text Body */}
            {children ? (
              children
            ) : (
              textContent && (
                <p className="whitespace-pre-line break-words pr-5">{textContent}</p>
              )
            )}

            {/* Inline Meta Row (Inquiry Chat style: time, edited tag, read receipts) */}
            {showInlineMeta && (
              <div
                className={`text-[9px] select-none flex items-center justify-end gap-1.5 leading-none mt-1 ${isMine ? "text-primary-foreground/75" : "text-muted-foreground"
                  }`}
              >
                {displayTime && <span>{displayTime}</span>}
                {message?.edited && !isDeleted && (
                  <span className="opacity-75 italic ml-0.5">· edited</span>
                )}
                {isBeingEdited && (
                  <button
                    type="button"
                    onClick={onCancelEdit}
                    className="hover:underline cursor-pointer ml-1 font-semibold text-amber-300"
                    title="Cancel editing"
                  >
                    Cancel
                  </button>
                )}
                {showReadReceipt && (
                  <span
                    className="inline-flex items-center shrink-0 ml-0.5"
                    title={isRead ? "Read by traveler" : "Sent"}
                  >
                    {isRead ? (
                      <CheckCheck className="w-3.5 h-3.5 text-sky-200" />
                    ) : (
                      <Check className="w-3.5 h-3.5 opacity-70" />
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
