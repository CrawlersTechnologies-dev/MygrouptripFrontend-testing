import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ADMIN_SECTIONS } from "@/lib/adminAccess";

const EMPTY = { name: "", description: "", permissions: [] };

export default function AdminRoleDialog({ open, role, saving, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (open) setForm(role ? { name: role.name, description: role.description || "", permissions: role.permissions || [] } : EMPTY);
  }, [open, role]);

  const toggle = (id, checked) =>
    setForm((f) => ({ ...f, permissions: checked ? [...f.permissions, id] : f.permissions.filter((p) => p !== id) }));

  const allChecked = form.permissions.length === ADMIN_SECTIONS.length;
  const canSave = form.name.trim().length >= 2 && form.permissions.length > 0 && !saving;

  const submit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    const ordered = ADMIN_SECTIONS.map((s) => s.id).filter((id) => form.permissions.includes(id));
    onSave({ name: form.name.trim(), description: form.description.trim(), permissions: ordered });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display">{role ? "Edit role" : "Create role"}</DialogTitle>
            <DialogDescription className="text-xs">
              Pick the Control Center sections people with this role can open. Only Super Admins can manage the team.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <label htmlFor="admin-role-name" className="text-xs font-bold text-foreground">Role name</label>
            <Input
              id="admin-role-name"
              value={form.name}
              maxLength={40}
              placeholder="For example, Finance or Support"
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-10 rounded-xl text-sm"
              autoComplete="off"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-role-description" className="text-xs font-bold text-foreground">
              Description <span className="font-medium text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id="admin-role-description"
              value={form.description}
              maxLength={200}
              rows={2}
              placeholder="What this role is for"
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="rounded-xl text-sm resize-none"
            />
          </div>

          <fieldset className="space-y-2">
            <div className="flex items-center justify-between">
              <legend className="text-xs font-bold text-foreground">Sections this role can open</legend>
              <button
                type="button"
                className="text-[11px] font-bold text-primary hover:underline"
                onClick={() => setForm((f) => ({ ...f, permissions: allChecked ? [] : ADMIN_SECTIONS.map((s) => s.id) }))}
              >
                {allChecked ? "Clear all" : "Select all"}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {ADMIN_SECTIONS.map((section) => {
                const checked = form.permissions.includes(section.id);
                return (
                  <label
                    key={section.id}
                    className={`flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition-colors ${checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
                  >
                    <Checkbox checked={checked} onCheckedChange={(v) => toggle(section.id, v === true)} className="mt-0.5" aria-label={section.label} />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-foreground">{section.label}</span>
                      <span className="block text-[11px] text-muted-foreground">{section.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {form.permissions.length === 0 && <p className="text-[11px] text-muted-foreground">Choose at least one section.</p>}
          </fieldset>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl text-xs font-bold" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" className="rounded-xl text-xs font-bold gap-1" disabled={!canSave}>
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {role ? "Save changes" : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
