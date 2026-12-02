import { redirect } from "next/navigation";
import { partnerBaseUrl, partnerTargetFor } from "@/lib/partnerGateway";

export const dynamic = "force-dynamic";

/** Legacy: `<Route path="/operator" element={<PartnerRedirect path="/manage/dashboard" />} />` */
export function GET() {
  redirect(`${partnerBaseUrl()}${partnerTargetFor([], "/manage/dashboard")}`);
}
