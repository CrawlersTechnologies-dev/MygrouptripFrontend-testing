import React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";

/**
 * Reusable Confirmation & Destructive Action Dialog Box
 *
 * @param {Object} props
 * @param {boolean} props.open - Whether the dialog is visible
 * @param {(open: boolean) => void} props.onOpenChange - Open state change handler
 * @param {string} props.title - Title header of the confirmation
 * @param {string|React.ReactNode} props.description - Detailed explanation/warning
 * @param {React.ReactNode} [props.icon] - Optional custom icon
 * @param {string} [props.confirmText="Confirm"] - Text for the confirmation action button
 * @param {string} [props.cancelText="Cancel"] - Text for the cancel action button
 * @param {"destructive"|"default"|"warning"} [props.variant="destructive"] - Visual styling variant
 * @param {() => void} props.onConfirm - Action callback on user confirmation
 * @param {() => void} [props.onCancel] - Action callback on cancellation
 * @param {boolean} [props.loading=false] - Loading state on confirm button
 */
export default function ConfirmationDialog({
  open,
  onOpenChange,
  title = "Confirm Action",
  description = "Are you sure you want to proceed?",
  icon,
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "destructive",
  onConfirm,
  onCancel,
  loading = false,
}) {
  const getIcon = () => {
    if (icon !== undefined) return icon;
    if (variant === "destructive") {
      return <Trash2 className="w-5 h-5 text-destructive shrink-0" />;
    }
    return <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />;
  };

  const getActionBtnClasses = () => {
    if (variant === "destructive") {
      return "bg-destructive text-destructive-foreground hover:bg-destructive/90";
    }
    if (variant === "warning") {
      return "bg-amber-600 text-white hover:bg-amber-700";
    }
    return "bg-primary text-primary-foreground hover:bg-primary/90";
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    if (onConfirm) onConfirm();
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
    if (onOpenChange) onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-3xl p-6 sm:p-7 max-w-md bg-card border-border shadow-2xl animate-in fade-in-50 zoom-in-95">
        <AlertDialogHeader className="space-y-2 text-left">
          <AlertDialogTitle className="text-lg font-extrabold text-foreground flex items-center gap-2.5">
            {getIcon()}
            <span>{title}</span>
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex items-center justify-end gap-2.5 pt-3">
          <AlertDialogCancel
            onClick={handleCancel}
            disabled={loading}
            className="rounded-xl h-10 px-4 text-xs font-bold border-border hover:bg-muted/60"
          >
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={loading}
            className={`rounded-xl h-10 px-5 text-xs font-bold shadow-sm gap-1.5 ${getActionBtnClasses()}`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmText}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
