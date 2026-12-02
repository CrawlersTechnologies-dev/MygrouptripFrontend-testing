import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { getMyAgencyProfile } from "@/lib/api";
import { PARTNER_BASE_URL } from "@/constants";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft } from "lucide-react";
import IndividualCreateTrip from "@/components/trip/IndividualCreateTrip";

export default function CreateTrip() {
  const { trip_id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { isApprovedAgency, agencyProfile, agencyHostId } = useWorkspace();
  const isEdit = Boolean(trip_id);

  const [agencyData, setAgencyData] = useState(agencyProfile);
  const [loadingAgency, setLoadingAgency] = useState(false);

  // Redirect approved agencies to the Partner Portal trip builder EXACTLY ONCE,
  // on mount. isApprovedAgency hydrates asynchronously (/agency/me) — the old
  // render-time redirect re-fired whenever the flag flipped, tearing down the
  // React tree mid-publish (success dialog never appeared, no navigation to the
  // new trip). didRedirect is a ref, so a later flag flip is a no-op.
  const didRedirect = useRef(false);
  useEffect(() => {
    if (!didRedirect.current && isApprovedAgency) {
      didRedirect.current = true;
      const partnerUrl = PARTNER_BASE_URL;
      window.location.replace(`${partnerUrl}/manage/travel/trips/new`);
    }
  }, [isApprovedAgency]);

  useEffect(() => {
    if (isApprovedAgency && !agencyData) {
      let cancelled = false;
      async function loadAgency() {
        try {
          setLoadingAgency(true);
          const data = await getMyAgencyProfile();
          if (!cancelled && data) {
            setAgencyData(data);
          }
        } catch {
        } finally {
          if (!cancelled) setLoadingAgency(false);
        }
      }
      loadAgency();
      return () => {
        cancelled = true;
      };
    }
  }, [isApprovedAgency, agencyData]);

  if (loadingAgency) {
    return (
      <div className="p-4 sm:p-6 md:p-12 max-w-4xl mx-auto min-h-[60vh] flex flex-col items-center justify-center">
        <Card className="w-full p-10 border-border shadow-xs rounded-3xl flex flex-col items-center justify-center text-center space-y-4 bg-card/80 backdrop-blur-md">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
              Preparing Trip Studio...
            </h3>
            <p className="text-xs text-muted-foreground">Loading agency workspace.</p>
          </div>
        </Card>
      </div>
    );
  }

  // Personal trip creation for non-agency travelers (approved agencies are
  // redirected once on mount via the effect above).
  return (
    <div className="min-h-full bg-gradient-to-b from-[#F3F6FB] to-white">
      <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-5 font-sans sm:px-6 sm:pt-8">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="gap-1.5 rounded-xl text-sm font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)] sm:p-8">
          <IndividualCreateTrip trip_id={trip_id} isEdit={isEdit} />
        </div>
      </div>
    </div>
  );
}