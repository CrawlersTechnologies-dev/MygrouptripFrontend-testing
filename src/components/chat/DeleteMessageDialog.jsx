import React from "react";
import { Trash2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * DeleteMessageDialog
 * Reusable modal for confirming message deletion.
 */
export default function DeleteMessageDialog({
  open = false,
  onOpenChange,
  onConfirm,
  loading = false,
  title = "Delete message?",
  description = "This message will be permanently deleted. This action cannot be undone.",
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6" data-testid="chat-delete-confirm-modal">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-row items-center justify-end gap-2 mt-4">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange?.(false)}
            className="rounded-full text-xs font-semibold px-4 py-2 cursor-pointer"
            data-testid="cancel-delete-msg-btn"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-full text-xs font-semibold px-4 py-2 bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            data-testid="confirm-delete-msg-btn"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
            ) : (
              <Trash2 className="w-4 h-4 mr-1.5" />
            )}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
