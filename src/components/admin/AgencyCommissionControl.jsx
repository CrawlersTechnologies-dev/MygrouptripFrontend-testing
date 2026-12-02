import React, { useState } from "react";
import { toast } from "sonner";
import { Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateAdminAgencyCommission, formatApiError } from "@/lib/api";

/**
 * Admin-only per-agency commission. Changes apply to bookings paid after saving;
 * each paid booking keeps the rate it was charged at.
 */
export default function AgencyCommissionControl({ agencyId, override, platformRate, onSaved }) {
  const hasOverride = override !== null && override !== undefined;
  const [value, setValue] = useState(hasOverride ? String(override) : "");
  const [saving, setSaving] = useState(false);

  const save = async (rate) => {
    try {
      setSaving(true);
      const res = await updateAdminAgencyCommission(agencyId, rate);
      const saved = res?.commission_rate_override ?? null;
      setValue(saved === null ? "" : String(saved));
      onSaved?.(saved);
      toast.success(saved === null ? "Agency now uses the platform default commission." : `Commission set to ${saved}%.`);
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to update commission");
    } finally {
      setSaving(false);
    }
  };

  const parsed = value.trim() === "" ? null : Number(value);
  const invalid = parsed !== null && (!Number.isFinite(parsed) || parsed < 0 || parsed > 100);
  const unchanged = parsed === (hasOverride ? Number(override) : null);

  return (
    <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs space-y-2" data-testid="agency-commission">
      <div className="flex items-center gap-2 font-semibold text-foreground">
        <Percent className="w-3.5 h-3.5" /> Platform commission
        <span className="ml-auto font-normal text-muted-foreground">
          {hasOverride
            ? `Custom ${override}%`
            : platformRate != null ? `Platform default ${platformRate}%` : "Platform default"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="0.1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={platformRate != null ? `${platformRate} (default)` : "Default"}
          aria-label="Custom commission percentage"
          aria-invalid={invalid}
          className="h-8 w-28 text-xs"
        />
        <Button size="sm" className="h-8 text-xs" disabled={saving || invalid || unchanged || parsed === null} onClick={() => save(parsed)}>
          Save
        </Button>
        {hasOverride && (
          <Button size="sm" variant="outline" className="h-8 text-xs" disabled={saving} onClick={() => save(null)}>
            Use platform default
          </Button>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">Applies to bookings paid from now on. Past bookings keep the rate they were charged.</p>
    </div>
  );
}
