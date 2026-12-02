"use client";
import DeparturePayoutsPanel from "./DeparturePayoutsPanel";
import PayoutAutomationMonitor from "./PayoutAutomationMonitor";
import React, { useEffect, useState } from 'react';
import { getSettlementControls, saveSettlementControls, getSettlementPreview, saveSettlementHold, formatApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SlidersHorizontal, ShieldAlert, LockKeyhole, AlertCircle, CheckCircle2, RefreshCw, Save, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const rupees = value => value == null ? 'Unavailable' : `₹${(Number(value) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const inputRupees = value => `${BigInt(value) / 100n}.${String(BigInt(value) % 100n).padStart(2, '0')}`;
function paise(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Enter a non-negative rupee amount with at most two decimal places.');
  const [whole, fraction = ''] = value.split('.');
  return (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))).toString();
}

export default function SettlementControls({ tripId, onClose, onHoldChange, onChooseHold }) {
  const [policy, setPolicy] = useState(null);
  const [draft, setDraft] = useState(null);
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState(null);
  const [holdReason, setHoldReason] = useState('');
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let cancelled = false;
    setPolicy(null); setDraft(null); setError('');
    getSettlementControls().then(value => {
      if (cancelled) return;
      setPolicy(value); setDraft({ ...value, per_release_rupees: inputRupees(value.per_release_limit_paise), daily_rupees: inputRupees(value.daily_limit_paise) });
    }).catch(err => { if (!cancelled) setError(formatApiError(err) || 'Could not load settlement controls. Please refresh.'); });
    return () => { cancelled = true; };
  }, [reload]);
  useEffect(() => {
    let cancelled = false;
    setPreview(null); setPreviewError(''); setHoldReason('');
    if (tripId) getSettlementPreview(tripId).then(value => { if (!cancelled) setPreview(value); })
      .catch(err => { if (!cancelled) setPreviewError(formatApiError(err) || 'Could not load preview. Please refresh.'); });
    return () => { cancelled = true; };
  }, [tripId, reload]);

  async function savePolicy(event) {
    event.preventDefault(); if (!policy || !draft || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const saved = await saveSettlementControls({
        revision: policy.revision, mode: draft.mode, paused: draft.paused,
        clearance_hours: Number(draft.clearance_hours), per_release_limit_paise: paise(draft.per_release_rupees),
        daily_limit_paise: paise(draft.daily_rupees), reason: reason.trim(),
        payout_before_departure_percent: Number(draft.payout_before_departure_percent ?? 60),
        payout_after_departure_percent: Number(draft.payout_after_departure_percent ?? 40),
        auto_approve_before_departure: draft.auto_approve_before_departure ?? true,
        auto_approve_after_departure: draft.auto_approve_after_departure ?? true
      });
      setReason(''); setNotice(saved.automatic_releases_enabled ? 'Settlement settings saved. Automatic releases are enabled with safety checks.' : 'Settlement settings saved. Automatic releases remain disabled.'); setReload(value => value + 1);
    } catch (err) { setError(formatApiError(err) || err.message || 'Could not save settings. Refresh and try again.'); }
    finally { setBusy(false); }
  }
  async function changeHold(scope) {
    if (!preview || busy) return;
    const hold = scope === 'TRIP' ? preview.trip_hold : preview.partner_hold;
    const id = scope === 'TRIP' ? preview.trip_id : preview.partner_id;
    setBusy(true); setPreviewError('');
    try {
      await saveSettlementHold(scope, id, { revision: hold.revision, active: !hold.active, reason: holdReason.trim() });
      setReload(value => value + 1);
      onHoldChange?.();
    } catch (err) { setPreviewError(formatApiError(err) || 'Could not update hold. Refresh and review before retrying.'); }
    finally { setBusy(false); }
  }
  const beforePercent = Number(draft?.payout_before_departure_percent ?? 60);
  const afterPercent = Number(draft?.payout_after_departure_percent ?? 40);
  const validSplit = Number.isInteger(beforePercent) && Number.isInteger(afterPercent) && beforePercent >= 0 && afterPercent >= 0 && beforePercent <= 100 && afterPercent <= 100 && beforePercent + afterPercent === 100;
  return <>
    <Card className="overflow-hidden rounded-2xl border-border/70" aria-label="Settlement automation controls">
      <div className="border-b border-border/70 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold"><SlidersHorizontal className="h-5 w-5 text-primary" />Settlement automation</h2>
            <p className="mt-1 text-sm text-muted-foreground">Configure when payouts can be released and the checks required before each stage.</p>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-3 py-1 text-xs font-semibold ${policy?.automatic_releases_enabled ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-border bg-muted/40 text-muted-foreground'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${policy?.automatic_releases_enabled ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
            {policy?.automatic_releases_enabled ? 'Automatic releases enabled' : 'Automatic releases disabled'}
          </span>
        </div>
        {policy && <p className="mt-3 text-xs font-medium text-muted-foreground">MyGroupTrip mode: {policy.mode} · Automatic releases: {policy.automatic_releases_enabled ? 'Enabled' : 'Disabled'}</p>}
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div><p className="font-semibold">Local holds don’t cancel Cashfree transfers</p><p className="mt-0.5">Holds are local controls. They do not stop a settlement already scheduled at Cashfree.</p></div>
        </div>
        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
        {notice && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-sm text-emerald-800 dark:text-emerald-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{notice}</div>}
        {!draft ? <div className="flex flex-wrap items-center gap-3 py-4"><p className="text-sm text-muted-foreground">{error ? 'Settings could not be loaded.' : 'Loading settlement settings…'}</p><Button variant="outline" onClick={() => setReload(v => v + 1)}><RefreshCw className="mr-2 h-4 w-4" />Reload settlement controls</Button></div> :
          <form onSubmit={savePolicy} className="space-y-5">
            <fieldset disabled={busy} className="min-w-0 space-y-5">
              <legend className="sr-only">Settlement settings</legend>
              <div className="grid items-start gap-5 lg:grid-cols-2">
                <section className="min-w-0 space-y-5 rounded-xl border border-border p-4 sm:p-5" aria-labelledby="settlement-mode-heading">
                  <div><h3 id="settlement-mode-heading" className="text-sm font-semibold">Operating mode & limits</h3><p className="mt-1 text-xs text-muted-foreground">Choose how automation runs and cap new releases.</p></div>
                  <div className="space-y-1.5">
                    <label htmlFor="settlement-mode" className="text-xs font-semibold">Mode</label>
                    <select id="settlement-mode" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base sm:text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50" value={draft.mode} onChange={e => setDraft({ ...draft, mode: e.target.value })} aria-describedby="settlement-mode-help">
                      <option value="OFF">Off</option><option value="PREVIEW">Preview only</option><option value="AUTOMATIC" disabled={!policy?.automatic_mode_available}>Automatic{!policy?.automatic_mode_available ? ' — activation checks pending' : ''}</option>
                    </select>
                    <p id="settlement-mode-help" className="text-xs leading-relaxed text-muted-foreground">{draft.mode === 'OFF' ? 'Off stops new scheduled checks. Existing transfers can still be reconciled.' : draft.mode === 'PREVIEW' ? 'Preview checks eligibility and blockers without sending money.' : 'Automatic mode can release eligible payouts only when the server’s activation checks pass.'}</p>
                    <p className="text-xs font-medium text-muted-foreground">Off and Preview never transfer money.</p>
                    {!policy?.automatic_mode_available && <p className="flex items-start gap-1.5 pt-1 text-[11px] text-amber-800 dark:text-amber-300"><LockKeyhole className="mt-0.5 h-3 w-3 shrink-0" />Automatic mode is unavailable until activation checks pass.</p>}
                  </div>
                  <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                    <div className="space-y-1.5"><label htmlFor="settlement-clearance" className="text-xs font-semibold">Clearance period (hours)</label><Input id="settlement-clearance" type="number" min="0" max="720" step="1" required value={draft.clearance_hours} onChange={e => setDraft({ ...draft, clearance_hours: e.target.value })} aria-describedby="settlement-clearance-help" /><p id="settlement-clearance-help" className="text-[11px] leading-relaxed text-muted-foreground">Final payout waits after completion and evidence approval.</p></div>
                    <div className="space-y-1.5"><label htmlFor="settlement-release-limit" className="text-xs font-semibold">Per-release limit (₹)</label><Input id="settlement-release-limit" inputMode="decimal" required value={draft.per_release_rupees} onChange={e => setDraft({ ...draft, per_release_rupees: e.target.value })} aria-describedby="settlement-release-help" /><p id="settlement-release-help" className="text-[11px] text-muted-foreground">Maximum amount for one payout stage.</p></div>
                    <div className="space-y-1.5 sm:col-span-2"><label htmlFor="settlement-daily-limit" className="text-xs font-semibold">Daily limit (₹)</label><Input id="settlement-daily-limit" inputMode="decimal" required value={draft.daily_rupees} onChange={e => setDraft({ ...draft, daily_rupees: e.target.value })} aria-describedby="settlement-daily-help" /><p id="settlement-daily-help" className="text-[11px] text-muted-foreground">Total daily payout budget. A zero limit prevents new releases.</p></div>
                  </div>
                </section>

                <section className="min-w-0 space-y-5 rounded-xl border border-border p-4 sm:p-5" aria-labelledby="settlement-split-heading">
                  <div><h3 id="settlement-split-heading" className="text-sm font-semibold">Two-stage payout schedule</h3><p className="mt-1 text-xs text-muted-foreground">Split net earnings between advance and final payment.</p></div>
                  <div aria-label="Payout split overview" className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-primary">Stage 1 · Advance</p>
                        <label htmlFor="settlement-before" className="block text-xs font-semibold">Before departure (%)</label>
                        <Input id="settlement-before" className="mt-2 bg-background text-lg font-bold tabular-nums" type="number" min="0" max="100" step="1" required value={draft.payout_before_departure_percent ?? 60} onChange={e => setDraft({ ...draft, payout_before_departure_percent: e.target.value })} aria-invalid={!validSplit} aria-describedby={!validSplit ? 'settlement-split-error' : 'settlement-split-help'} />
                        <p className="mt-2 text-[11px] text-muted-foreground">Released before departure.</p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/25 p-3.5">
                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Stage 2 · Final</p>
                        <label htmlFor="settlement-after" className="block text-xs font-semibold">After departure (%)</label>
                        <Input id="settlement-after" className="mt-2 bg-background text-lg font-bold tabular-nums" type="number" min="0" max="100" step="1" required value={draft.payout_after_departure_percent ?? 40} onChange={e => setDraft({ ...draft, payout_after_departure_percent: e.target.value })} aria-invalid={!validSplit} aria-describedby={!validSplit ? 'settlement-split-error' : 'settlement-split-help'} />
                        <p className="mt-2 text-[11px] text-muted-foreground">After completion and clearance.</p>
                      </div>
                    </div>
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="bg-primary transition-all" style={{ width: `${validSplit ? beforePercent : 0}%` }} /><div className="flex-1 bg-primary/20" /></div>
                    <div className="flex flex-wrap justify-between gap-2 text-xs"><span className="font-medium">{Number.isFinite(beforePercent) ? beforePercent : '—'}% advance</span><span className="text-muted-foreground">{Number.isFinite(afterPercent) ? afterPercent : '—'}% after completion</span></div>
                    {!validSplit && <p id="settlement-split-error" role="alert" className="rounded-lg bg-destructive/5 p-2.5 text-xs text-destructive">Before and after departure percentages must be whole numbers from 0 to 100 and total 100%.</p>}
                    <p id="settlement-split-help" className="text-xs leading-relaxed text-muted-foreground">The final payment adjusts for recorded refunds and the committed advance. Evidence approval and clearance still apply.</p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3 text-[11px] leading-relaxed text-muted-foreground">Submitted advances are never recalculated by a percentage change.</div>
                </section>
              </div>

              <section className="overflow-hidden rounded-xl border border-border" aria-labelledby="settlement-approval-heading">
                <div className="border-b border-border bg-muted/20 px-4 py-3 sm:px-5"><h3 id="settlement-approval-heading" className="text-sm font-semibold">Approvals & release controls</h3><p className="mt-1 text-xs text-muted-foreground">Approval preferences apply only when automatic releases are enabled.</p></div>
                <div className="divide-y divide-border/70 px-4 sm:px-5">
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-4"><span><span className="block text-sm font-medium">Auto-approve advance</span><span className="mt-1 block text-xs text-muted-foreground">Skip manual stage approval when all eligibility checks pass.</span></span><input type="checkbox" className="h-4 w-4 shrink-0 accent-primary" checked={draft.auto_approve_before_departure ?? true} onChange={e => setDraft({ ...draft, auto_approve_before_departure: e.target.checked })} aria-label="Auto-approve advance" /></label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-4"><span><span className="block text-sm font-medium">Auto-approve final after evidence approval</span><span className="mt-1 block text-xs text-muted-foreground">Completion, approved evidence and clearance are still required.</span></span><input type="checkbox" className="h-4 w-4 shrink-0 accent-primary" checked={draft.auto_approve_after_departure ?? true} onChange={e => setDraft({ ...draft, auto_approve_after_departure: e.target.checked })} aria-label="Auto-approve final after evidence approval" /></label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-4"><span><span className="block text-sm font-medium">Pause new releases</span><span className="mt-1 block text-xs text-muted-foreground">Block new releases locally. Transfers already sent are unaffected.</span></span><input type="checkbox" className="h-4 w-4 shrink-0 accent-primary" checked={draft.paused} onChange={e => setDraft({ ...draft, paused: e.target.checked })} aria-label="Pause new releases" /></label>
                </div>
              </section>

              <div className="space-y-1.5"><label htmlFor="settlement-change-reason" className="text-xs font-semibold">Reason for settings change <span className="text-destructive">*</span></label><textarea id="settlement-change-reason" className="block min-h-20 w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-base sm:text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" rows={2} value={reason} required minLength={5} maxLength={500} onChange={e => setReason(e.target.value)} placeholder="Explain what changed and why for the audit history." aria-describedby="settlement-reason-help" /><div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground"><p id="settlement-reason-help">Required for the audit trail. Use at least 5 characters.</p><span>{reason.length}/500</span></div></div>
            </fieldset>
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-muted-foreground"><p>Revision {policy.revision}. Percentages must total 100%.</p>{!busy && (!validSplit || reason.trim().length < 5) && <p className="mt-1 text-amber-800 dark:text-amber-300">{!validSplit ? 'Fix the percentages so they total 100% to save.' : 'Enter a reason for the change (at least 5 characters) to save.'}</p>}</div>
              <div className="flex shrink-0 flex-wrap gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setReload(value => value + 1)}><RefreshCw className="mr-2 h-4 w-4" />Reload settings</Button><Button type="submit" disabled={busy || !validSplit || reason.trim().length < 5}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{busy ? 'Saving…' : 'Save settlement settings'}</Button></div>
            </div>
          </form>}
      </div>
    </Card>
    <DeparturePayoutsPanel onHold={onChooseHold} />
    <PayoutAutomationMonitor />
    <Dialog open={Boolean(tripId)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Settlement preview</DialogTitle><DialogDescription>Recorded amounts for review. No money will be sent.</DialogDescription></DialogHeader>
        {previewError && <p role="alert" className="text-sm text-red-700">{previewError}</p>}
        {!preview && !previewError && <p>Loading settlement preview…</p>}
        {preview && <div className="space-y-4 text-sm">
          <p className="font-semibold">{preview.trip_name} · {preview.partner_name || 'Partner unavailable'}</p>
          <p>Recorded snapshot · awaiting reconciliation</p>
          <dl className="grid grid-cols-2 gap-2"><dt>Gross collected</dt><dd>{rupees(preview.snapshot?.gross_paise)}</dd>
            <dt>Commission</dt><dd>{rupees(preview.snapshot?.commission_paise)}</dd><dt>Net recorded</dt><dd>{rupees(preview.snapshot?.net_paise)}</dd>
            <dt>Recorded recipient</dt><dd>{preview.bank ? `${preview.bank.bank_name} ••••${preview.bank.last4}` : 'No recipient snapshot'}</dd></dl>
          <p>Trip hold: <strong>{preview.trip_hold.active ? 'Active' : 'None'}</strong> {preview.trip_hold.reason}</p>
          <p>Partner hold: <strong>{preview.partner_hold.active ? 'Active' : 'None'}</strong> {preview.partner_hold.reason}</p>
          <p className="rounded-lg bg-amber-50 text-amber-950 p-3">Local holds only. Cashfree has not confirmed a provider-side hold.</p>
          <div><p className="font-semibold">Release blockers</p><ul className="list-disc pl-5">{preview.blockers.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
          <label className="block">Reason for hold change<input className="block w-full border rounded-lg p-2" value={holdReason} maxLength={500} disabled={busy} onChange={e => setHoldReason(e.target.value)} /></label>
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy || holdReason.trim().length < 5} onClick={() => changeHold('TRIP')}>{preview.trip_hold.active ? 'Remove trip hold' : 'Place trip hold'}</Button>
            <Button variant="outline" disabled={busy || !preview.partner_id || holdReason.trim().length < 5} onClick={() => changeHold('PARTNER')}>{preview.partner_hold.active ? 'Remove partner hold' : 'Place partner hold'}</Button>
            <Button disabled>Automatic release disabled</Button></div>
          <Button variant="ghost" disabled={busy} onClick={() => setReload(v => v + 1)}>Refresh preview</Button>
        </div>}
        {previewError && <Button variant="outline" disabled={busy} onClick={() => setReload(v => v + 1)}>Reload preview</Button>}
      </DialogContent>
    </Dialog>
  </>;
}
