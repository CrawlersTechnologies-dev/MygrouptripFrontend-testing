"use client";
import React, { useEffect, useState } from 'react';
import {
  getCashfreeSettlementStatus,
  getCashfreeVendors,
  syncCashfreeVendor,
  formatApiError,
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const shown = (value) =>
  value === true ? 'Enabled' : value === false ? 'Disabled' : value || 'Not returned';

export default function CashfreeSettlementStatus() {
  const [vendorId, setVendorId] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dynamic vendor sync state
  const [vendorsList, setVendorsList] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [syncingHostId, setSyncingHostId] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');
  const [syncError, setSyncError] = useState('');
  const [customHostId, setCustomHostId] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCashfreeSettlementStatus()
      .then((value) => {
        if (!cancelled) setStatus(value);
      })
      .catch((err) => {
        if (!cancelled) setError(formatApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    loadAgencies();

    return () => {
      cancelled = true;
    };
  }, []);

  async function loadAgencies() {
    try {
      setLoadingVendors(true);
      const data = await getCashfreeVendors();
      // Only show profiles where bank details are available
      const withBank = (Array.isArray(data) ? data : []).filter(
        (a) => a.has_verified_bank || a.bank_name || a.bank_account_masked
      );
      setVendorsList(withBank);
    } catch {
      // Best-effort directory load
    } finally {
      setLoadingVendors(false);
    }
  }

  async function refresh(event) {
    if (event) event.preventDefault();
    if (loading) return;
    setStatus(null);
    setError('');
    setStatus(null);
    setLoading(true);
    try {
      setStatus(await getCashfreeSettlementStatus(vendorId.trim() || undefined));
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSync(hostIdToSync) {
    const targetId = (hostIdToSync || customHostId).trim();
    if (!targetId || syncingHostId) return;

    setSyncingHostId(targetId);
    setSyncNotice('');
    setSyncError('');

    try {
      const res = await syncCashfreeVendor(targetId);
      setSyncNotice(res.message || `Successfully synced host to Cashfree (${res.vendor_id})`);
      if (res.vendor_id) {
        setVendorId(res.vendor_id);
        setStatus(await getCashfreeSettlementStatus(res.vendor_id));
      }
      await loadAgencies();
      setCustomHostId('');
    } catch (err) {
      setSyncError(formatApiError(err) || 'Failed to sync partner to Cashfree. Ensure verified bank details exist.');
    } finally {
      setSyncingHostId(null);
    }
  }

  const vendor = status?.vendor;

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-4" aria-label="Current Cashfree status">
        <div>
          <h2 className="text-lg font-semibold">Cashfree Easy Split & Vendor Status</h2>
          <p className="text-sm text-muted-foreground">
            Check the Cashfree account and vendor status returned by the server.
          </p>
        </div>

        <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">An active vendor does not enable automatic payouts. Review your settlement automation settings separately.</p>
        <form onSubmit={refresh} className="flex flex-wrap items-end gap-3">
          <label className="text-sm flex-1 min-w-[240px]">
            Cashfree Vendor ID Lookup
            <input
              className="block w-full p-2 border rounded-lg bg-background mt-1"
              maxLength={100}
              pattern="[A-Za-z0-9_]+"
              placeholder="e.g. vnd_cm3..., esRunA011"
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              disabled={loading}
            />
          </label>
          <Button type="submit" disabled={loading}>
            {loading ? 'Checking Cashfree…' : 'Refresh Cashfree status'}
          </Button>
        </form>

        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">
            {error}
          </p>
        )}

        {status && (
          <div className="space-y-3 text-sm">
            <dl className="grid sm:grid-cols-2 gap-2 bg-muted/40 p-3 rounded-lg">
              <div>
                <dt className="text-muted-foreground text-xs uppercase tracking-wide">Backend environment</dt>
                <dd className="font-semibold">{status.environment || 'Unknown'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs uppercase tracking-wide">Cashfree merchant status</dt>
                <dd className="font-semibold">{status.merchant?.status || 'Not confirmed'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs uppercase tracking-wide">Cashfree on-demand settlement</dt>
                <dd>{shown(status.merchant?.on_demand_enabled)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs uppercase tracking-wide">Cashfree static split</dt>
                <dd>{shown(status.merchant?.static_split_enabled)}</dd>
              </div>
            </dl>

            {status.merchant?.error && (
              <p className="text-amber-900 bg-amber-50 rounded-lg p-3 text-xs">{status.merchant.error}</p>
            )}

            {vendor?.error && (
              <p role="alert" className="text-red-700 bg-red-50 p-3 rounded-lg">
                {vendor.error}
              </p>
            )}

            {vendor && !vendor.error && (
              <section className="border rounded-xl p-4 space-y-3 bg-card shadow-xs relative" aria-label="Cashfree vendor details">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-base">
                      {vendor.name || 'Vendor Details'}
                    </h3>
                    <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {vendor.vendor_id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${vendor.status === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : vendor.status?.includes('FAIL')
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                        }`}
                    >
                      Status: {vendor.status || 'UNKNOWN'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVendorId('');
                        setStatus((prev) => (prev ? { ...prev, vendor: null } : null));
                      }}
                      className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded border hover:bg-muted"
                      title="Close details"
                    >
                      ✕ Close
                    </button>
                  </div>
                </div>

                {vendor.status === 'BANK_VALIDATION_FAILED' && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-800 space-y-1">
                    <p className="font-semibold">⚠️ Bank Account Validation Notice</p>
                    <p className="text-[11px] text-muted-foreground">
                      Cashfree attempted automated penny-drop validation. In Sandbox mode, mock test bank accounts or pre-whitelisted test accounts are required. In Production, verify that the account number, IFSC, and account holder name match bank records.
                    </p>
                  </div>
                )}

                <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    ['Settlement cycle', vendor.settlement_cycle?.description || vendor.settlement_cycle?.id],
                    ['Phone (masked)', vendor.phone],
                    ['Email (masked)', vendor.email],
                    ['Account number (masked)', vendor.bank?.account_number],
                    ['Account holder', vendor.bank?.account_holder],
                    ['IFSC', vendor.bank?.ifsc],
                    ['Account type', vendor.account_type],
                    ['Business type', vendor.business_type],
                    ['Dashboard access', vendor.dashboard_access === true ? 'Enabled' : vendor.dashboard_access === false ? 'Disabled' : null],
                  ]
                    .filter(([_, val]) => val !== null && val !== undefined && val !== '' && val !== 'Not returned')
                    .map(([label, val]) => (
                      <div key={label}>
                        <dt className="text-muted-foreground text-xs">{label}</dt>
                        <dd className="font-medium break-words text-xs">{String(val)}</dd>
                      </div>
                    ))}
                </dl>

                {vendor.documents?.filter((d) => d.masked_value || (d.status && d.status !== 'ACTION_REQUIRED')).length > 0 && (
                  <div className="pt-2 border-t text-xs">
                    <h4 className="font-medium text-muted-foreground mb-1">Identity documents in Cashfree</h4>
                    <ul className="space-y-1">
                      {vendor.documents
                        .filter((d) => d.masked_value || (d.status && d.status !== 'ACTION_REQUIRED'))
                        .map((doc, index) => (
                          <li key={index} className="text-muted-foreground">
                            <span className="font-medium capitalize">{doc.type || 'Document'}</span>:{' '}
                            {doc.masked_value || 'Submitted'} {doc.status ? `(${doc.status})` : ''}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            <p className="text-xs text-muted-foreground">
              Checked{' '}
              {status.checked_at
                ? new Date(status.checked_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                : 'time unavailable'}
            </p>
          </div>
        )}
      </Card>

      {/* Dynamic Vendor Sync Directory */}
      <Card className="p-5 space-y-4" aria-label="Dynamic Vendor Onboarding">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Dynamic Partner Onboarding (Cashfree Easy Split)</h3>
            <p className="text-sm text-muted-foreground">
              Sync verified partners to Cashfree Easy Split using their approved KYC and primary bank details.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadAgencies} disabled={loadingVendors}>
            {loadingVendors ? 'Refreshing…' : 'Refresh Agency List'}
          </Button>
        </div>

        {syncNotice && (
          <p role="status" className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
            ✓ {syncNotice}
          </p>
        )}

        {syncError && (
          <p role="alert" className="text-sm text-red-800 bg-red-50 border border-red-200 p-3 rounded-lg">
            ✕ {syncError}
          </p>
        )}

        {/* Manual Host ID Sync Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSync(customHostId);
          }}
          className="flex flex-wrap items-end gap-3 p-3 bg-muted/30 rounded-lg border"
        >
          <label className="text-xs font-medium flex-1 min-w-[200px]">
            Sync Specific Host by ID
            <input
              className="block w-full p-2 border rounded-lg bg-background text-sm mt-1"
              placeholder="e.g. host_... or user_..."
              value={customHostId}
              onChange={(e) => setCustomHostId(e.target.value)}
              disabled={Boolean(syncingHostId)}
            />
          </label>
          <Button type="submit" disabled={!customHostId.trim() || Boolean(syncingHostId)}>
            {syncingHostId === customHostId.trim() ? 'Syncing to Cashfree…' : 'Sync Host to Cashfree'}
          </Button>
        </form>

        {/* Directory Table */}
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground border-b">
              <tr>
                <th className="p-3">Agency / Host</th>
                <th className="p-3">Bank Details</th>
                <th className="p-3">Cashfree Vendor ID</th>
                <th className="p-3">Sync Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {vendorsList.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    {loadingVendors ? 'Loading partner agencies…' : 'No partner agencies with bank details found.'}
                  </td>
                </tr>
              )}
              {vendorsList.map((agency) => {
                const isSynced = Boolean(agency.cashfree_vendor_id);
                const isCurrentlySyncing = syncingHostId === agency.host_id;

                return (
                  <tr key={agency.host_id} className="hover:bg-muted/20">
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-foreground">{agency.agency_name}</span>
                        {(agency.professional_type === "TOUR_OPERATOR" || agency.business_type === "tour_operator") && (
                          <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded">
                            🏢 Tour Operator
                          </span>
                        )}
                      </div>
                      {agency.legal_business_name && agency.display_name && agency.legal_business_name !== agency.display_name && (
                        <div className="text-[11px] text-muted-foreground">
                          Legal: <span className="font-medium">{agency.legal_business_name}</span>
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground font-mono">{agency.host_id}</div>
                    </td>
                    <td className="p-3">
                      {agency.bank_account_masked ? (
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span>{agency.bank_name || "Bank"}</span>
                            {agency.has_verified_bank ? (
                              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200">
                                ✓ Verified
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-bold border border-amber-200">
                                Pending
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {agency.bank_account_masked} · IFSC: {agency.bank_ifsc || "—"}
                          </div>
                        </div>
                      ) : agency.has_verified_bank ? (
                        <span className="inline-flex items-center text-xs text-emerald-700 font-medium">
                          ✓ Verified Bank
                        </span>
                      ) : (
                        <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          Bank unverified
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      {agency.cashfree_vendor_id ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVendorId(agency.cashfree_vendor_id);
                            getCashfreeSettlementStatus(agency.cashfree_vendor_id).then(setStatus);
                          }}
                          className="text-xs font-mono text-primary underline underline-offset-2 hover:opacity-80"
                        >
                          {agency.cashfree_vendor_id}
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Not synced</span>
                      )}
                    </td>
                    <td className="p-3">
                      {isSynced ? (
                        <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                          {agency.cashfree_vendor_status || 'Synced'}
                        </span>
                      ) : (
                        <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-medium">
                          Unsynced
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant={isSynced ? 'outline' : 'default'}
                        disabled={!agency.has_verified_bank || Boolean(syncingHostId)}
                        onClick={() => handleSync(agency.host_id)}
                        title={!agency.has_verified_bank ? 'Requires a verified primary bank account' : ''}
                      >
                        {isCurrentlySyncing ? 'Syncing…' : isSynced ? 'Re-sync' : 'Sync to Cashfree'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
