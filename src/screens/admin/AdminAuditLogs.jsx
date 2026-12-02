import React, { useState, useEffect } from "react";
import { getAdminAuditLogs, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, ShieldAlert, Bot } from "lucide-react";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await getAdminAuditLogs();
        setLogs(data || []);
        setError("");
      } catch (err) {
        setLogs([]);
        // Surface the real reason instead of a misleading "no logs" state (WEB-07).
        setError(formatApiError(err) || "Failed to load the audit log stream.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" /> System & Administrative Audit Trail
          </h1>
          <p className="text-xs text-muted-foreground">Immutable log of administrative decisions, role changes, host approvals, settings modifications, and major system events (logins, registrations, password resets).</p>
        </div>
      </div>

      <Card className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold uppercase">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Admin Executor</th>
                <th className="p-4">Action</th>
                <th className="p-4">Target Type & ID</th>
                <th className="p-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">Loading audit log stream...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-destructive">
                    <ShieldAlert className="w-5 h-5 mx-auto mb-2" />
                    <p className="font-semibold">{error}</p>
                    <p className="text-xs text-muted-foreground mt-1">Contact support if this persists.</p>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">No audit logs recorded yet.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-muted/20">
                    <td className="p-4 font-mono text-muted-foreground">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="p-4 font-bold text-foreground">
                      {log.admin_name === "SYSTEM" ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-muted-foreground">
                          <Bot className="w-3 h-3" /> System
                        </span>
                      ) : (
                        log.admin_name
                      )}
                    </td>
                    <td className="p-4">
                      <Badge className="bg-primary/10 text-primary border-none text-[10px] font-bold">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="p-4 font-mono">{log.target_type} ({log.target_id.slice(0, 12)})</td>
                    <td className="p-4 text-muted-foreground">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
