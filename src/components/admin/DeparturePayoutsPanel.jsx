"use client";
import React, { useEffect, useState } from 'react';
import { api, formatApiError } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Banknote, ShieldCheck, Clock3, AlertCircle, Loader2, ArrowRight, FileCheck2, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { hasFullAdminAccess } from '@/lib/adminAccess';
import AdminConfirmDialog from '@/components/admin/AdminConfirmDialog';
const money = value => {
  try { const paise = BigInt(value || 0); return `₹${(paise / 100n).toLocaleString('en-IN')}.${String(paise % 100n).padStart(2, '0')}`; }
  catch { return 'Unavailable'; }
};
const states = {
  ELIGIBLE: ['Ready for release', 'The release checks have passed. Your automation settings still control whether a transfer is sent.', 'bg-blue-50 text-blue-800 border-blue-200'],
  AWAITING_APPROVAL: ['Needs approval', 'Review this amount and enter a reason before approving.', 'bg-amber-50 text-amber-900 border-amber-200'],
  AWAITING_DEPARTURE: ['Waiting for completion', 'The final balance becomes available for review after the departure is recorded as completed.', 'bg-muted text-muted-foreground border-border'],
  AWAITING_EVIDENCE: ['Evidence needed', 'The operator must submit departure evidence for admin approval.', 'bg-amber-50 text-amber-900 border-amber-200'],
  CLEARANCE: ['In clearance period', 'The final balance is waiting for its clearance time.', 'bg-blue-50 text-blue-800 border-blue-200'],
  PROCESSING: ['Transfer processing', 'Cashfree is checking this transfer. Reconcile this reference before taking further action.', 'bg-blue-50 text-blue-800 border-blue-200'],
  COMPLETED: ['Payment confirmed', 'Cashfree has confirmed completion of this transfer.', 'bg-emerald-50 text-emerald-800 border-emerald-200'],
  ON_HOLD: ['On hold', 'Resolve the reason below, then evaluate the departure again.', 'bg-amber-50 text-amber-900 border-amber-200'],
  FAILED: ['Transfer failed', 'Reconcile the transfer. A retry requires a fresh failure check and a reason.', 'bg-red-50 text-red-800 border-red-200'],
  REVERSED: ['Transfer reversed', 'Finance must review the reversal and partner hold.', 'bg-red-50 text-red-800 border-red-200'],
  NOT_REQUIRED: ['No payment required', 'This stage has no amount to release.', 'bg-muted text-muted-foreground border-border'],
  PENDING: ['Awaiting checks', 'Evaluate this departure to refresh its release checks.', 'bg-muted text-muted-foreground border-border'],
};
const UNPAYABLE = new Set(['COMPLETED', 'PROCESSING', 'FAILED', 'REVERSED', 'NOT_REQUIRED']);
const ADVANCE_DONE = new Set(['COMPLETED', 'NOT_REQUIRED']);
const stageName = stage => stage.stage === 'STAGE_1_PRE_DEPARTURE' ? 'advance' : 'final balance';
const outcomeMessage = result => {
  if (result?.status === 'COMPLETED') return 'Cashfree confirmed the payment.';
  if (result?.uncertain) return 'Sent to Cashfree, but the result is not confirmed yet. Use Reconcile transfer before doing anything else.';
  if (result?.status === 'FAILED') return 'Cashfree rejected the transfer. Review the failure, then prepare a retry.';
  return 'Sent to Cashfree. Use Reconcile transfer to check when the bank confirms it.';
};
/** With `departureId`, shows only that departure (trip-wise payout) and refreshes its stages on open. */
export default function DeparturePayoutsPanel({ onHold, departureId, onPaid }) {
  const single = Boolean(departureId);
  const [search, setSearch] = useState(''), [query, setQuery] = useState(''), [cursor, setCursor] = useState(null), [listBusy, setListBusy] = useState(false);
  const [departures, setDepartures] = useState([]), [id, setId] = useState(departureId || ''), [plan, setPlan] = useState(null);
  const [evidence, setEvidence] = useState(null), [error, setError] = useState(''), [reason, setReason] = useState(''), [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(''), [confirmRequest, setConfirmRequest] = useState(null);
  const { user } = useAuth();
  const canPay = hasFullAdminAccess(user);
  const confirm = options => new Promise(resolve => setConfirmRequest({ ...options, resolve }));
  useEffect(() => { if (single) return undefined; let active = true; setListBusy(true);
    api.get('/admin/finance/departure-payouts', { params: { search: query } }).then(res => {
      if (active) { setDepartures(res.data.items || []); setCursor(res.data.next_cursor); }
    }).catch(err => { if (active) setError(formatApiError(err)); }).finally(() => { if (active) setListBusy(false); });
    return () => { active = false; };
  }, [query, single]);
  async function more() {
    if (listBusy || !cursor) return;
    setListBusy(true);
    try {
      const res = await api.get('/admin/finance/departure-payouts', { params: { search: query, cursor } });
      setDepartures(previous => [...new Map([...previous, ...(res.data.items || [])].map(dep => [dep.departure_id, dep])).values()]);
      setCursor(res.data.next_cursor);
    } catch (err) { setError(formatApiError(err)); } finally { setListBusy(false); }
  }
  useEffect(() => {
    let active = true; setPlan(null); setEvidence(null); setError('');
    const request = single
      ? api.post(`/admin/finance/departure-payouts/${encodeURIComponent(id)}/evaluate`)
      : id ? api.get(`/admin/finance/departure-payouts/${encodeURIComponent(id)}`) : null;
    request?.then(res => { if (active) setPlan(res.data); }).catch(err => { if (active) setError(formatApiError(err)); });
    return () => { active = false; };
  }, [id, single]);
  async function act(operation) {
    if (busy) return; setBusy(true); setError(''); setNotice('');
    try { await operation(); } catch (err) { setError(formatApiError(err)); } finally { setBusy(false); }
  }
  const load = async () => setPlan((await api.get(`/admin/finance/departure-payouts/${encodeURIComponent(id)}`)).data);
  async function payNow(stage) {
    const amount = money(stage.amount_paise);
    const ok = await confirm({
      title: `Pay ${amount} now?`,
      description: `This sends the ${stageName(stage)} to the partner's verified bank account through Cashfree${plan?.environment === 'SANDBOX' ? ' (sandbox, test money)' : ''}. It skips the waiting steps (advance deadline, trip completion, evidence and clearance).`,
      note: 'Holds, KYC, the verified bank account, your payout limits and the pause switch still apply. A sent transfer can’t be cancelled from here.',
      confirmLabel: `Pay ${amount}`,
      tone: 'danger',
    });
    if (!ok) return;
    await act(async () => {
      const res = await api.post(`/admin/finance/payout-stages/${stage.stage_id}/pay-now`, { snapshot_hash: stage.snapshot_hash, reason: reason.trim() });
      setPlan(res.data.payout); setReason(''); setNotice(outcomeMessage(res.data.result)); onPaid?.();
    });
  }
  return <Card className={single ? 'border-0 shadow-none p-0 space-y-5' : 'overflow-hidden rounded-2xl border-border/70 p-4 sm:p-6 space-y-5'} aria-label="Two-stage departure payouts" aria-busy={busy || listBusy}>
    {!single && <>
    <div className="flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Banknote className="size-5" aria-hidden="true" /></div><div><h2 className="font-semibold text-lg">Departure payouts · advance and final balance</h2><p className="text-sm text-muted-foreground mt-1">Review both stages, resolve holds and track the bank confirmation in one place.</p></div></div>
    <div className="grid sm:grid-cols-3 gap-3 text-sm" aria-label="Payout release steps">{[
      ['1', 'Advance', 'Based on the configured split before departure.'],
      ['2', 'Completion & evidence', 'Recorded completion, approved evidence and clearance.'],
      ['3', 'Final balance', 'Paid bookings less commission, recorded refunds and the committed advance.'],
    ].map(([number, title, description]) => <div key={number} className="flex gap-3 rounded-xl border bg-muted/20 p-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background border text-xs font-semibold">{number}</span><div><p className="font-medium">{title}</p><p className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</p></div></div>)}</div>
    </>}
    {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    {single && !plan && !error && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Checking this trip's payout…</p>}
    {!single && <>
    <form className="flex flex-col sm:flex-row gap-2" onSubmit={event => { event.preventDefault(); setId(''); setQuery(search.trim()); }}>
      <input aria-label="Search payout departures" className="border rounded-lg p-2 w-full bg-background" maxLength={100} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by trip title or departure reference" disabled={busy || listBusy} />
      <Button type="submit" variant="outline" disabled={busy || listBusy}>{listBusy && <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />}Search departures</Button>
    </form>
    <label className="block text-sm" htmlFor="payout-departure">Departure</label>
    <select id="payout-departure" className="border rounded-lg p-2 w-full bg-background" value={id} disabled={busy} onChange={event => setId(event.target.value)}><option value="">Choose a departure</option>{departures.map(dep => <option key={dep.departure_id} value={dep.departure_id}>{dep.title} · {new Date(dep.start_date).toLocaleDateString('en-IN')}</option>)}</select>
    {cursor && <Button variant="outline" disabled={busy || listBusy} onClick={() => void more()}>Load more departures</Button>}
    {!listBusy && !departures.length && !error && <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No booked departures match this search. Try another title or reference.</p>}
    </>}
    {id && <div className="flex gap-2 flex-wrap"><Button variant={single ? 'outline' : 'default'} disabled={busy} onClick={() => act(async () => { const res = await api.post(`/admin/finance/departure-payouts/${encodeURIComponent(id)}/evaluate`); setPlan(res.data); })}>{single ? 'Refresh amounts' : 'Evaluate payout stages'}</Button>
      <Button variant="outline" disabled={busy} onClick={() => act(async () => { setEvidence((await api.get(`/admin/finance/departure-evidence/${encodeURIComponent(id)}`)).data || { missing: true }); })}>Review departure evidence</Button>
      {onHold && <Button variant="outline" disabled={busy} onClick={() => onHold(id)}>Manage holds</Button>}</div>}
    {plan && <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/30 border p-4"><div><p className="text-xs text-muted-foreground">Recorded net payable</p><p className="text-2xl font-semibold tracking-tight mt-1">{money(plan.net_paise)}</p></div><div className="text-sm sm:text-right"><span className="rounded-full border bg-background px-2.5 py-1 text-xs font-medium">{plan.environment === 'SANDBOX' ? 'Sandbox · test data' : plan.environment === 'PRODUCTION' ? 'Production' : 'Environment unavailable'}</span><p className="text-xs text-muted-foreground mt-2">Advance split: {plan.before_percent}% · fixed once submitted</p></div></div>
      <div className="grid md:grid-cols-2 gap-4">{plan.stages?.map(stage => {
        const [label, description, tone] = states[stage.status] || ['Review required', 'Refresh the payout and contact finance if this status persists.', 'bg-muted text-muted-foreground border-border'];
        const Icon = stage.status === 'COMPLETED' ? ShieldCheck : ['FAILED', 'REVERSED', 'ON_HOLD'].includes(stage.status) ? AlertCircle : Clock3;
        return <section key={stage.stage_id} className="min-w-0 border rounded-xl p-4 sm:p-5 space-y-4 bg-background">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{stage.stage === 'STAGE_1_PRE_DEPARTURE' ? 'Stage 1 · Before departure' : 'Stage 2 · Final balance'}</h3><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tone}`}><Icon className="size-3.5" aria-hidden="true" />{label}</span></div>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{money(stage.amount_paise)}</p><p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
          {stage.hold_reason && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{stage.hold_reason}</p>}
          {stage.clearance_at && <p className="text-xs text-muted-foreground">Clearance: {new Date(stage.clearance_at).toLocaleString('en-IN')}</p>}
          {stage.utr && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3"><p className="text-xs text-emerald-800">Bank reference</p><p className="font-mono text-sm break-all text-emerald-950 mt-1">{stage.utr}</p></div>}
          {stage.transfer_id && <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Transfer details</summary><p className="font-mono break-all mt-2">{stage.transfer_id}</p><p className="mt-1">Provider tracking state: {stage.status}</p></details>}
          {(() => {
            if (!canPay || stage.dispatched_at || UNPAYABLE.has(stage.status) || BigInt(stage.amount_paise || 0) <= 0n) return null;
            const advance = plan.stages.find(s => s.stage === 'STAGE_1_PRE_DEPARTURE');
            const waitingOnAdvance = stage.stage !== 'STAGE_1_PRE_DEPARTURE' && !ADVANCE_DONE.has(advance?.status);
            return <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
              <Button data-testid={`pay-now-${stage.stage}`} disabled={busy || waitingOnAdvance || reason.trim().length < 5} onClick={() => void payNow(stage)}><Send className="size-4 mr-2" aria-hidden="true" />Pay {money(stage.amount_paise)} now</Button>
              <p className="text-xs text-muted-foreground">{waitingOnAdvance ? 'Pay the advance first. The final balance unlocks once Cashfree confirms it.' : reason.trim().length < 5 ? 'Enter a reason below to pay this stage now.' : 'Skips the waiting steps. Safety checks still apply.'}</p>
            </div>;
          })()}
          <div className="flex gap-2 flex-wrap">{stage.status === 'AWAITING_APPROVAL' && <Button disabled={busy || reason.trim().length < 5} onClick={() => act(async () => { await api.post(`/admin/finance/payout-stages/${stage.stage_id}/approve`, { snapshot_hash: stage.snapshot_hash, reason: reason.trim() }); await load(); })}>Approve reviewed stage<ArrowRight className="size-4 ml-2" aria-hidden="true" /></Button>}
            {stage.status === 'FAILED' && !stage.utr && <Button variant="outline" disabled={busy || reason.trim().length < 5} onClick={() => act(async () => { await api.post(`/admin/finance/payout-stages/${stage.stage_id}/recover`, { transfer_id: stage.transfer_id, reason: reason.trim() }); await load(); })}>Verify failure and prepare retry</Button>}
            {stage.dispatched_at && <Button variant="outline" disabled={busy} onClick={() => act(async () => { await api.post(`/admin/finance/payout-stages/${stage.stage_id}/reconcile`); await load(); })}>Reconcile transfer</Button>}</div>
        </section>;
      })}</div>
    </div>}
    {id && <label className="block text-sm font-medium">Reason for payment, approval or evidence decision<input aria-label="Payout reason" className="block border rounded-lg p-2 w-full bg-background" placeholder="Why are you paying, approving or retrying? (at least 5 characters)" maxLength={500} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} /></label>}
    {evidence && <section className="border rounded-lg p-4 space-y-3 text-sm" aria-label="Departure evidence review">
      {evidence.missing ? <p>The operator has not submitted departure evidence.</p> : <>
        <p className="flex items-center gap-2 font-medium"><FileCheck2 className="size-4 text-primary" aria-hidden="true" />Evidence: {evidence.status} · version {evidence.revision}</p><p className="whitespace-pre-wrap">{evidence.notes}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{evidence.photos?.map(photo => photo.url && <a key={photo.asset_id} href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt="Operator departure evidence" className="rounded-lg w-full h-28 object-cover" /></a>)}</div>
        {evidence.manifest_url && <a className="underline" href={evidence.manifest_url} target="_blank" rel="noreferrer">View private passenger manifest</a>}
        <div className="flex gap-2">{[true, false].map(approved => <Button key={String(approved)} variant={approved ? 'default' : 'outline'} disabled={busy || reason.trim().length < 5} onClick={() => act(async () => {
          await api.put(`/admin/finance/departure-evidence/${encodeURIComponent(id)}`, { revision: evidence.revision, approved, reason: reason.trim() });
          setEvidence((await api.get(`/admin/finance/departure-evidence/${encodeURIComponent(id)}`)).data);
        })}>{approved ? 'Approve evidence' : 'Reject evidence'}</Button>)}</div>
      </>}
    </section>}
    <AdminConfirmDialog request={confirmRequest} onClose={() => setConfirmRequest(null)} />
  </Card>;
}
