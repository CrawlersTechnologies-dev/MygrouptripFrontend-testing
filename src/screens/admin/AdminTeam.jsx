import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Crown, KeyRound, Loader2, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserCog, UserMinus, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import AdminRoleDialog from "@/components/admin/AdminRoleDialog";
import AdminConfirmDialog from "@/components/admin/AdminConfirmDialog";
import { ADMIN_SECTION_LABELS } from "@/lib/adminAccess";
import {
  createAdminRole,
  deleteAdminRole,
  formatApiError,
  getAdminRoles,
  getAdminTeam,
  removeAdminTeamMember,
  searchAdminTeamCandidates,
  setAdminTeamRole,
  updateAdminRole,
} from "@/lib/api";

const ROLES = {
  SUPER_ADMIN: { label: "Super Admin", description: "Full access, and can add, change or remove admins.", icon: Crown },
  ADMIN: { label: "Admin", description: "Full access to the Control Center, except managing the admin team.", icon: ShieldCheck },
};

const CUSTOM_PREFIX = "CUSTOM:";
const memberRoleValue = (member) => (member.admin_role === "CUSTOM" ? `${CUSTOM_PREFIX}${member.role_id}` : member.admin_role);
const parseRoleValue = (value) =>
  value.startsWith(CUSTOM_PREFIX) ? { adminRole: "CUSTOM", roleId: value.slice(CUSTOM_PREFIX.length) } : { adminRole: value, roleId: null };

const initials = (name) => (name || "?").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function Person({ person, you }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <Avatar className="w-9 h-9 rounded-full border shrink-0">
        <AvatarImage src={person.picture} />
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-extrabold">{initials(person.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="font-bold text-foreground truncate flex items-center gap-1.5">
          {person.name || "Unnamed user"}
          {you && <Badge variant="outline" className="text-[9px] font-extrabold px-1.5 py-0">YOU</Badge>}
          {person.is_partner && (
            <Badge
              variant="outline"
              className="text-[9px] font-extrabold px-1.5 py-0 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
              title="Also an agency or host partner. They can't review or change their own partner profile here."
            >
              PARTNER
            </Badge>
          )}
        </div>
        <div className="text-[11px] text-muted-foreground truncate">{person.email || person.phone || "No contact details"}</div>
      </div>
    </div>
  );
}

function RoleSelect({ value, onChange, disabled, customRoles }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="h-9 w-44 rounded-xl text-xs font-bold" aria-label="Admin role">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(ROLES).map(([id, role]) => (
          <SelectItem key={id} value={id} className="text-xs font-bold">{role.label}</SelectItem>
        ))}
        {customRoles.length > 0 && (
          <>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Custom roles</SelectLabel>
              {customRoles.map((role) => (
                <SelectItem key={role.role_id} value={`${CUSTOM_PREFIX}${role.role_id}`} className="text-xs font-bold">{role.name}</SelectItem>
              ))}
            </SelectGroup>
          </>
        )}
      </SelectContent>
    </Select>
  );
}

function CustomRoleCard({ role, onEdit, onDelete, busy }) {
  const shown = role.permissions.slice(0, 4);
  const more = role.permissions.length - shown.length;
  return (
    <Card className="p-4 flex gap-3 items-start border-border" data-testid="custom-role-card">
      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <KeyRound className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-foreground truncate">{role.name}</div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {role.description || `Can open ${role.permissions.length} ${role.permissions.length === 1 ? "section" : "sections"}.`}
            </p>
          </div>
          <div className="flex shrink-0 -mr-1.5 -mt-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onEdit} disabled={busy} aria-label={`Edit ${role.name}`}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={onDelete} disabled={busy} aria-label={`Delete ${role.name}`}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {shown.map((p) => (
            <Badge key={p} variant="outline" className="text-[10px] font-bold px-1.5 py-0">{ADMIN_SECTION_LABELS[p] || p}</Badge>
          ))}
          {more > 0 && <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0">+{more} more</Badge>}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {role.member_count} {role.member_count === 1 ? "member" : "members"}
        </p>
      </div>
    </Card>
  );
}

export default function AdminTeam() {
  const { user } = useAuth();
  const isSuperAdmin = user?.admin_role === "SUPER_ADMIN";
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [searching, setSearching] = useState(false);
  const [newRoles, setNewRoles] = useState({});
  const [customRoles, setCustomRoles] = useState([]);
  const [dialog, setDialog] = useState({ open: false, role: null });
  const [savingRole, setSavingRole] = useState(false);
  const [deletingRoleId, setDeletingRoleId] = useState(null);
  const [confirmRequest, setConfirmRequest] = useState(null);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    try {
      const [team, roles] = await Promise.all([getAdminTeam(), getAdminRoles()]);
      setMembers(team?.members || []);
      setCustomRoles(roles?.roles || []);
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) loadTeam();
  }, [isSuperAdmin, loadTeam]);

  useEffect(() => {
    const q = query.trim();
    if (!isSuperAdmin || q.length < 3) {
      setCandidates([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await searchAdminTeamCandidates(q);
        if (!cancelled) setCandidates(data?.users || []);
      } catch (err) {
        if (!cancelled) toast.error(formatApiError(err));
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isSuperAdmin]);

  const runAction = async (userId, action, success) => {
    setBusyId(userId);
    try {
      await action();
      toast.success(success);
      await loadTeam();
      return true;
    } catch (err) {
      toast.error(formatApiError(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const confirm = (options) => new Promise((resolve) => setConfirmRequest({ ...options, resolve }));

  const roleLabel = (value) => {
    const { adminRole, roleId } = parseRoleValue(value);
    if (adminRole !== "CUSTOM") return ROLES[adminRole].label;
    return customRoles.find((r) => r.role_id === roleId)?.name || "Custom role";
  };

  const roleAccess = (value) => {
    const { adminRole, roleId } = parseRoleValue(value);
    if (adminRole === "SUPER_ADMIN") return { note: "They'll have full access, including adding, changing and removing admins." };
    if (adminRole === "ADMIN") return { note: "They'll have full access to the Control Center, except managing the admin team." };
    const role = customRoles.find((r) => r.role_id === roleId);
    return {
      sections: (role?.permissions || []).map((p) => ADMIN_SECTION_LABELS[p] || p),
      note: "Other sections stay hidden and blocked for them.",
    };
  };

  const handleAdd = async (person) => {
    const value = newRoles[person.user_id] || "ADMIN";
    const { adminRole, roleId } = parseRoleValue(value);
    const access = roleAccess(value);
    const ok = await confirm({
      title: "Give admin access?",
      description: `${person.name} will be able to open the Control Center as ${roleLabel(value)}.`,
      confirmLabel: "Give access",
      ...access,
      note: person.is_partner
        ? `${access.note} They're also a partner: their agency or host access stays the same, and they can't review their own profile.`
        : access.note,
    });
    if (!ok) return;
    const done = await runAction(person.user_id, () => setAdminTeamRole(person.user_id, adminRole, roleId), `${person.name} is now ${roleLabel(value)}.`);
    if (done) setCandidates((list) => list.filter((c) => c.user_id !== person.user_id));
  };

  const handleChange = async (member, value) => {
    if (value === memberRoleValue(member)) return;
    const { adminRole, roleId } = parseRoleValue(value);
    const ok = await confirm({
      title: "Change role?",
      description: `${member.name} will change from ${roleLabel(memberRoleValue(member))} to ${roleLabel(value)}. This applies on their next action.`,
      confirmLabel: "Change role",
      ...roleAccess(value),
    });
    if (!ok) return;
    runAction(member.user_id, () => setAdminTeamRole(member.user_id, adminRole, roleId), `${member.name} is now ${roleLabel(value)}.`);
  };

  const handleSaveRole = async (input) => {
    setSavingRole(true);
    try {
      if (dialog.role) await updateAdminRole(dialog.role.role_id, input);
      else await createAdminRole(input);
      toast.success(dialog.role ? `${input.name} updated.` : `${input.name} role created. You can now give it to admins.`);
      setDialog({ open: false, role: null });
      await loadTeam();
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.member_count > 0) {
      toast.error(`${role.name} is still given to ${role.member_count} ${role.member_count === 1 ? "admin" : "admins"}. Change their role first.`);
      return;
    }
    const ok = await confirm({
      title: `Delete ${role.name}?`,
      description: "This role will be removed. Nobody has it right now, so no one loses access.",
      confirmLabel: "Delete role",
      tone: "danger",
    });
    if (!ok) return;
    setDeletingRoleId(role.role_id);
    try {
      await deleteAdminRole(role.role_id);
      toast.success(`${role.name} role deleted.`);
      await loadTeam();
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setDeletingRoleId(null);
    }
  };

  const handleRemove = async (member) => {
    const ok = await confirm({
      title: "Remove admin access?",
      description: `${member.name} will no longer be able to open the Control Center.`,
      note: "They keep their normal MyGroupTrip account, bookings and trips.",
      confirmLabel: "Remove access",
      tone: "danger",
    });
    if (!ok) return;
    runAction(member.user_id, () => removeAdminTeamMember(member.user_id), `${member.name} no longer has admin access.`);
  };

  if (!isSuperAdmin) {
    return (
      <Card className="p-8 max-w-lg mx-auto mt-10 text-center space-y-2 border-dashed">
        <Crown className="w-8 h-8 text-muted-foreground mx-auto" />
        <p className="font-bold text-foreground">Only Super Admins can manage the admin team</p>
        <p className="text-xs text-muted-foreground">Ask a Super Admin if you need someone added or removed.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground flex items-center gap-2">
            <UserCog className="w-6 h-6 text-primary" /> Team &amp; Roles
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Choose who can open the Control Center and what they can do. Every change is saved in Audit Logs.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadTeam} className="rounded-xl text-xs gap-1 font-bold">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      <section className="space-y-3" aria-labelledby="admin-roles-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-roles-heading" className="text-sm font-extrabold text-foreground">Roles</h2>
          <Button size="sm" className="h-8 rounded-xl text-xs font-bold gap-1" onClick={() => setDialog({ open: true, role: null })}>
            <Plus className="w-3.5 h-3.5" /> Create role
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(ROLES).map(([id, role]) => (
            <Card key={id} className="p-4 flex gap-3 items-start border-border">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <role.icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                  {role.label}
                  <Badge variant="outline" className="text-[9px] font-extrabold px-1.5 py-0">BUILT-IN</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{role.description}</p>
              </div>
            </Card>
          ))}
          {customRoles.map((role) => (
            <CustomRoleCard
              key={role.role_id}
              role={role}
              busy={deletingRoleId === role.role_id}
              onEdit={() => setDialog({ open: true, role })}
              onDelete={() => handleDeleteRole(role)}
            />
          ))}
          <button
            type="button"
            onClick={() => setDialog({ open: true, role: null })}
            className="rounded-xl border border-dashed border-border p-4 flex gap-3 items-center text-left hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <span className="w-9 h-9 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <span>
              <span className="block text-sm font-extrabold text-foreground">New role</span>
              <span className="block text-xs text-muted-foreground">For example Finance or Support, with only the sections they need.</span>
            </span>
          </button>
        </div>
      </section>

      <AdminRoleDialog
        open={dialog.open}
        role={dialog.role}
        saving={savingRole}
        onClose={() => setDialog({ open: false, role: null })}
        onSave={handleSaveRole}
      />
      <AdminConfirmDialog request={confirmRequest} onClose={() => setConfirmRequest(null)} />

      <Card className="p-4 border-border space-y-3">
        <div>
          <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" /> Add an admin
          </h2>
          <p className="text-xs text-muted-foreground">
            The person must already have a MyGroupTrip account. Agency and host partners keep their partner access, but can't review or change their own agency here.
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search by name, email or mobile number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 text-xs rounded-xl"
            aria-label="Search users to add as admin"
          />
        </div>
        {searching && (
          <div className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching…</div>
        )}
        {!searching && query.trim().length >= 3 && candidates.length === 0 && (
          <p className="text-xs text-muted-foreground">No matching users who aren't already admins.</p>
        )}
        {candidates.length > 0 && (
          <div className="divide-y divide-border/60 border border-border rounded-xl">
            {candidates.map((person) => (
              <div key={person.user_id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Person person={person} />
                {person.eligible ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <RoleSelect
                      value={newRoles[person.user_id] || "ADMIN"}
                      onChange={(role) => setNewRoles((r) => ({ ...r, [person.user_id]: role }))}
                      disabled={busyId === person.user_id}
                      customRoles={customRoles}
                    />
                    <Button size="sm" className="h-9 rounded-xl text-xs font-bold gap-1" disabled={busyId === person.user_id} onClick={() => handleAdd(person)}>
                      {busyId === person.user_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Add
                    </Button>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground sm:max-w-xs sm:text-right">{person.reason}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="border border-border rounded-2xl overflow-hidden bg-card">
        <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-foreground">Admin team</h2>
          <span className="text-xs text-muted-foreground">{members.length} {members.length === 1 ? "member" : "members"}</span>
        </div>
        {loading ? (
          <div className="p-10 text-center text-xs text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mx-auto text-primary mb-2" /> Loading team…
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {members.map((member) => {
              const you = member.user_id === user?.user_id;
              const busy = busyId === member.user_id;
              return (
                <div key={member.user_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <Person person={member} you={you} />
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-muted-foreground hidden md:inline mr-2">
                      {member.last_login_at ? `Last sign-in ${new Date(member.last_login_at).toLocaleDateString()}` : "Never signed in"}
                    </span>
                    <RoleSelect value={memberRoleValue(member)} onChange={(role) => handleChange(member, role)} disabled={you || busy} customRoles={customRoles} />
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 rounded-xl text-xs font-bold gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                      disabled={you || busy}
                      onClick={() => handleRemove(member)}
                      aria-label={`Remove ${member.name}`}
                    >
                      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserMinus className="w-3.5 h-3.5" />} Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">
        You can't change your own role, and there must always be at least one Super Admin.
      </p>
    </div>
  );
}
