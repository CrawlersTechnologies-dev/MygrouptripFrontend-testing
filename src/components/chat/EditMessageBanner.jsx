import React from "react";
import { Pencil, X } from "lucide-react";

/**
 * EditMessageBanner
 * Reusable banner displayed above the message input when editing a message.
 */
export default function EditMessageBanner({
  editingMsg,
  onCancel,
  className = "",
}) {
  if (!editingMsg) return null;

  const textPreview =
    editingMsg.text || editingMsg.message || editingMsg.original_text || "";

  return (
    <div
      className={`flex items-center justify-between px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl mb-2 text-xs text-amber-900 dark:text-amber-200 ${className}`}
      data-testid="chat-edit-banner"
    >
      <div className="flex items-center gap-2 truncate min-w-0">
        <Pencil className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="font-bold shrink-0">Edit message:</span>
        <span className="text-muted-foreground truncate max-w-[280px]">
          "{textPreview}"
        </span>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors cursor-pointer shrink-0 ml-2"
        title="Cancel edit (Esc)"
        aria-label="Cancel edit"
        data-testid="cancel-edit-banner-btn"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
