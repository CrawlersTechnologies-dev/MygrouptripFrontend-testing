import React from "react";
import { ChevronDown, Copy, Reply, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

/**
 * MessageActionMenu
 * Reusable WhatsApp-style hover down-arrow trigger + actions menu.
 * Used across Group Chat (TripChat) and Inquiry Chat (AgencyChatDrawer).
 */
export default function MessageActionMenu({
  isMine = false,
  canCopy = true,
  canReply = false,
  canEdit = false,
  canDelete = false,
  onCopy,
  onReply,
  onEdit,
  onDelete,
  align = isMine ? "end" : "start",
  triggerClassName = "",
  contentClassName = "",
}) {
  // If no action is available, don't render menu
  if (!canCopy && !canReply && !canEdit && !canDelete) {
    return null;
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        className={`w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 group-hover/bubble:opacity-100 data-[state=open]:opacity-100 transition-opacity cursor-pointer shadow-xs outline-none ${isMine
          ? "bg-black/25 hover:bg-black/40 text-white/90 hover:text-white"
          : "bg-neutral-200/80 hover:bg-neutral-300 dark:bg-muted/80 dark:hover:bg-muted text-neutral-700 dark:text-neutral-200"
          } ${triggerClassName}`}
        title="Message options"
        aria-label="Message options"
      >
        <ChevronDown className="w-3.5 h-3.5 pointer-events-none" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side="bottom"
        sideOffset={4}
        className={`w-44 p-1.5 rounded-2xl shadow-xl border border-border bg-card !z-[99999] ${contentClassName}`}
      >
        {canCopy && (
          <DropdownMenuItem
            onSelect={() => onCopy?.()}
            className="cursor-pointer gap-2.5 py-2 px-3 rounded-xl text-xs font-medium"
          >
            <Copy className="w-4 h-4 text-muted-foreground pointer-events-none" />
            <span>Copy</span>
          </DropdownMenuItem>
        )}

        {canReply && (
          <DropdownMenuItem
            onSelect={() => onReply?.()}
            className="cursor-pointer gap-2.5 py-2 px-3 rounded-xl text-xs font-medium"
          >
            <Reply className="w-4 h-4 text-muted-foreground pointer-events-none" />
            <span>Reply</span>
          </DropdownMenuItem>
        )}

        {canEdit && (
          <DropdownMenuItem
            onSelect={() => onEdit?.()}
            className="cursor-pointer gap-2.5 py-2 px-3 rounded-xl text-xs font-medium"
          >
            <Pencil className="w-4 h-4 text-muted-foreground pointer-events-none" />
            <span>Edit</span>
          </DropdownMenuItem>
        )}

        {canDelete && (
          <>
            {(canCopy || canReply || canEdit) && (
              <DropdownMenuSeparator className="my-1 bg-border" />
            )}
            <DropdownMenuItem
              onSelect={() => onDelete?.()}
              className="cursor-pointer gap-2.5 py-2 px-3 rounded-xl text-xs font-medium text-destructive focus:text-destructive focus:bg-destructive/10"
            >
              <Trash2 className="w-4 h-4 text-destructive pointer-events-none" />
              <span>Delete</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
