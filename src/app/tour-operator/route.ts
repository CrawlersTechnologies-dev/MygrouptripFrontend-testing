import { redirect } from "next/navigation";
import { partnerBaseUrl, partnerTargetFor } from "@/lib/partnerGateway";

export const dynamic = "force-dynamic";

/** Legacy: `<Route path="/tour-operator" element={<PartnerRedirect path="/login" />} />` */
export function GET() {
  redirect(`${partnerBaseUrl()}${partnerTargetFor([], "/login")}`);
}
