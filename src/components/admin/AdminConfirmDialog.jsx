import React from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * `request` is `{ title, description, confirmLabel, tone, sections, note, resolve }`;
 * `resolve(true|false)` settles the promise returned by the caller's confirm helper.
 */
export default function AdminConfirmDialog({ request, onClose }) {
  const danger = request?.tone === "danger";
  const Icon = danger ? AlertTriangle : ShieldCheck;

  const settle = (answer) => {
    request?.resolve(answer);
    onClose();
  };

  return (
    <AlertDialog open={Boolean(request)} onOpenChange={(open) => !open && settle(false)}>
      <AlertDialogContent className="max-w-md rounded-2xl p-6 gap-5 sm:rounded-2xl">
        {request && (
          <>
            <AlertDialogHeader className="space-y-3 text-left sm:text-left">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${danger ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <AlertDialogTitle className="text-lg font-extrabold font-display text-foreground">{request.title}</AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-muted-foreground">{request.description}</AlertDialogDescription>
            </AlertDialogHeader>

            {request.sections?.length > 0 && (
              <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">They can open</p>
                <div className="flex flex-wrap gap-1.5">
                  {request.sections.map((label) => (
                    <Badge key={label} variant="outline" className="bg-background text-[11px] font-bold px-2 py-0.5">{label}</Badge>
                  ))}
                </div>
              </div>
            )}

            {request.note && <p className="text-xs text-muted-foreground">{request.note}</p>}

            <AlertDialogFooter className="gap-2 sm:space-x-0">
              <AlertDialogCancel className="rounded-xl text-sm font-bold mt-0">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => settle(true)}
                className={`rounded-xl text-sm font-bold ${danger ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}`}
              >
                {request.confirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
