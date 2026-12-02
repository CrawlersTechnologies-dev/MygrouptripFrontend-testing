import { redirect } from "next/navigation";
import { partnerBaseUrl, partnerTargetFor } from "@/lib/partnerGateway";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ rest: string[] }> }
) {
  const { rest } = await ctx.params;
  redirect(`${partnerBaseUrl()}${partnerTargetFor(rest, "/manage/dashboard")}`);
}
