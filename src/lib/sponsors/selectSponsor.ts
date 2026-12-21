export type SponsorPlacementSlot = "listing_card" | "detail_banner" | "search_top";

export interface SponsorContext {
  zipCode: string;
  placement: SponsorPlacementSlot;
  now: Date;
  rotationKey?: string; // e.g. `${propertyId}:${YYYY-MM-DD}` for deterministic rotation
}

export interface SponsorCandidate {
  id: string;
  business_name: string;
  tagline: string;
  cta_text: string;
  cta_url: string;
  approval_status: "pending" | "approved" | "rejected";
  is_active: boolean;
  placement: SponsorPlacementSlot;
  start_date: string;
  end_date: string;
  priority: number;
  target_zips: string[];
}

export interface SelectedSponsorResult {
  isHouseFallback: boolean;
  disclosureLabel: "Sponsored" | "Local Partner" | "Community Notice";
  matchType: "exact_zip" | "nearby_prefix" | "fallback";
  sponsor: Pick<
    SponsorCandidate,
    "id" | "business_name" | "tagline" | "cta_text" | "cta_url"
  >;
}

export const HOUSE_FALLBACK_MESSAGE: SelectedSponsorResult = {
  isHouseFallback: true,
  disclosureLabel: "Community Notice",
  matchType: "fallback",
  sponsor: {
    id: "house-fallback",
    business_name: "Neighborhood Listing Platform",
    tagline: "Know a trusted local business? Partner with us to support this neighborhood.",
    cta_text: "Become a Local Partner",
    cta_url: "/partners",
  },
};

function deterministicHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function selectSponsor(
  context: SponsorContext,
  candidates: SponsorCandidate[]
): SelectedSponsorResult {
  const nowMs = context.now.getTime();
  const contextPrefix = context.zipCode.slice(0, 3);

  const scored: Array<{ candidate: SponsorCandidate; tier: 2 | 1 }> = [];

  for (const c of candidates) {
    if (c.approval_status !== "approved") continue;
    if (!c.is_active) continue;
    if (c.placement !== context.placement) continue;

    const startMs = Date.parse(c.start_date);
    const endMs = Date.parse(c.end_date);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) continue;
    if (nowMs < startMs || nowMs > endMs) continue;

    if (c.target_zips.includes(context.zipCode)) {
      scored.push({ candidate: c, tier: 2 }); // exact ZIP match
    } else if (c.target_zips.some((z) => z.slice(0, 3) === contextPrefix)) {
      scored.push({ candidate: c, tier: 1 }); // nearby 3-digit prefix match
    }
  }

  if (scored.length === 0) return HOUSE_FALLBACK_MESSAGE;

  // 1. Prefer exact ZIP over nearby match, then higher priority
  const bestTier = Math.max(...scored.map((s) => s.tier)) as 2 | 1;
  const inBestTier = scored.filter((s) => s.tier === bestTier).map((s) => s.candidate);

  const bestPriority = Math.max(...inBestTier.map((c) => c.priority));
  const tied = inBestTier
    .filter((c) => c.priority === bestPriority)
    .sort((a, b) => a.id.localeCompare(b.id));

  // 2. Deterministic stable rotation on ties
  const idx =
    tied.length === 1
      ? 0
      : deterministicHash(context.rotationKey ?? context.zipCode) % tied.length;

  const winner = tied[idx];

  return {
    isHouseFallback: false,
    disclosureLabel: "Sponsored",
    matchType: bestTier === 2 ? "exact_zip" : "nearby_prefix",
    sponsor: {
      id: winner.id,
      business_name: winner.business_name,
      tagline: winner.tagline,
      cta_text: winner.cta_text,
      cta_url: winner.cta_url,
    },
  };
}