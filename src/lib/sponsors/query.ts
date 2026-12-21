import "server-only";
import { createPublicServerClient } from "@/lib/supabase/server";
import type { SponsorCandidate, SponsorPlacementSlot } from "./selectSponsor";

export async function fetchEligibleSponsorCandidates(
  placement: SponsorPlacementSlot,
  nowIso: string = new Date().toISOString()
): Promise<SponsorCandidate[]> {
  const supabase = createPublicServerClient();

  const { data, error } = await supabase
    .from("sponsors")
    .select(
      "id, business_name, tagline, cta_text, cta_url, approval_status, is_active, placement, start_date, end_date, priority, target_zips"
    )
    .eq("approval_status", "approved")
    .eq("is_active", true)
    .eq("placement", placement)
    .lte("start_date", nowIso)
    .gte("end_date", nowIso);

  if (error) {
    console.error("[fetchEligibleSponsorCandidates] DB error:", error.message);
    return [];
  }

  return (data ?? []) as SponsorCandidate[];
}