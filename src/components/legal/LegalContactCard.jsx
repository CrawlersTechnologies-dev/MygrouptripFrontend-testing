import React from "react";
import { COMPANY, GRIEVANCE_OFFICER } from "@/lib/legal/companyInfo";

/** Company and Grievance Officer details, shared by every legal page. */
export default function LegalContactCard({ title = "Contact & Grievance Officer" }) {
  return (
    <div className="p-5 rounded-2xl border border-border bg-card space-y-3 text-xs sm:text-sm">
      <p className="font-bold text-foreground">{title}</p>
      <div className="space-y-1">
        <p><strong className="text-foreground">{COMPANY.legalName}</strong> (operating {COMPANY.brand})</p>
        <p>CIN: {COMPANY.cin}{COMPANY.gstin ? ` · GSTIN: ${COMPANY.gstin}` : ""}</p>
        {COMPANY.registeredOffice ? <p>Registered office: {COMPANY.registeredOffice}</p> : null}
        <p>Customer support: <a href={`mailto:${COMPANY.supportEmail}`} className="text-primary font-medium hover:underline">{COMPANY.supportEmail}</a> · <a href="/help" className="text-primary font-medium hover:underline">Help Center</a></p>
      </div>
      <div className="space-y-1 pt-3 border-t border-border/60">
        <p className="font-semibold text-foreground">Grievance Officer</p>
        {GRIEVANCE_OFFICER.name ? (
          <p>{GRIEVANCE_OFFICER.name}{GRIEVANCE_OFFICER.designation ? `, ${GRIEVANCE_OFFICER.designation}` : ""}</p>
        ) : null}
        <p>Email: <a href={`mailto:${GRIEVANCE_OFFICER.email}`} className="text-primary font-medium hover:underline">{GRIEVANCE_OFFICER.email}</a></p>
        <p>We acknowledge complaints within 48 hours and aim to resolve them within one month of receipt.</p>
      </div>
    </div>
  );
}
