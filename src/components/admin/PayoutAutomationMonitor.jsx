"use client";
import React, { useEffect, useState } from 'react';
import { api, formatApiError } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock3, RefreshCw } from 'lucide-react';

export default function PayoutAutomationMonitor() {
  const [status, setStatus] = useState(null), [reason, setReason] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const refresh = async () => {
    const { data } = await api.get('/admin/finance/payout-automation');
    if (!data || typeof data.schema_ready !== 'boolean') throw new Error('Automation status is unavailable. Please refresh.');
    setStatus(data);
  };
  useEffect(() => { let active = true;
    api.get('/admin/finance/payout-automation').then(({ data }) => { if (active && typeof data?.schema_ready === 'boolean') setStatus(data); }).catch(err => { if (active) setError(formatApiError(err)); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!status?.running) return;
    const timer = setTimeout(() => refresh().catch(err => setError(formatApiError(err))), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  async function run(event) {
    event.preventDefault(); if (busy || !status?.schema_ready || status.running || reason.trim().length < 5) return;
    setBusy(true); setError('');
    try {
      await api.post('/admin/finance/payout-automation/preview', { reason: reason.trim() });
      setStatus(previous => ({ ...previous, running: true })); setReason(''); await refresh();
    } catch (err) { setError(formatApiError(err)); } finally { setBusy(false); }
  }
  return <Card className="p-4 sm:p-6 rounded-2xl space-y-4" aria-label="Payout automation monitor">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold flex gap-2 items-center"><Clock3 className="size-4 text-primary" aria-hidden="true" />Automation checks</h2><p className="text-sm text-muted-foreground mt-1">Preview checks refresh balances and blockers. They never request a transfer.</p></div><Button variant="outline" disabled={busy} onClick={() => refresh().catch(err => setError(formatApiError(err)))}><RefreshCw className="size-4 mr-2" aria-hidden="true" />Refresh check status</Button></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {status ? <>
      <p className="text-sm">{status.environment} · {status.sandbox_only ? 'Sandbox restriction active' : 'Environment controlled by server'} · {status.running ? 'Checks running' : 'No checks running'}</p>
      <p className="text-xs text-muted-foreground">Scheduled every {status.interval_minutes} minutes in Preview or Automatic mode. Off stops new scheduled checks; submitted transfers can still be reconciled.</p>
      {!status.schema_ready && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">Preview storage is not activated. The reviewed migration must be applied before checks can run.</p>}
      {!status.payouts_configured && <p className="text-sm text-muted-foreground">Dedicated Cashfree Payouts credentials are missing. Transfers remain unavailable.</p>}
      {status.last_run && <div role="status" className="rounded-xl border bg-muted/20 p-3 text-sm"><p>Latest run on this server: {new Date(status.last_run.started_at).toLocaleString('en-IN')}</p><p>{status.last_run.checked} departures checked · {status.last_run.reconciled} transfers reconciled · {status.last_run.errors} checks need review</p></div>}
      <form onSubmit={run} className="flex flex-col sm:flex-row sm:items-end gap-3"><label className="text-sm flex-1">Reason for preview run<input className="mt-1 border rounded-lg p-2 w-full bg-background" value={reason} onChange={event => setReason(event.target.value)} minLength={5} maxLength={500} required disabled={busy || status.running} /></label><Button type="submit" disabled={busy || status.running || !status.schema_ready || reason.trim().length < 5}>Run preview checks</Button></form>
    </> : <p className="text-sm text-muted-foreground">Refresh to check this server’s automation status.</p>}
  </Card>;
}
