import { describe, expect, it } from "vitest";
import {
  selectSponsor,
  type SponsorCandidate,
  type SponsorContext,
} from "../selectSponsor";

const baseCtx: SponsorContext = {
  zipCode: "90026",
  placement: "detail_banner",
  now: new Date("2026-12-21T12:00:00Z"),
  rotationKey: "prop-la-001:2026-12-21",
};

const makeSponsor = (overrides: Partial<SponsorCandidate>): SponsorCandidate => ({
  id: "spon-default",
  business_name: "Echo Park Hardware",
  tagline: "Neighborhood tools and supplies",
  cta_text: "Get 15% Off",
  cta_url: "https://example.com/hardware",
  approval_status: "approved",
  is_active: true,
  placement: "detail_banner",
  start_date: "2026-12-01T00:00:00Z",
  end_date: "2026-12-31T23:59:59Z",
  priority: 10,
  target_zips: ["90026"],
  ...overrides,
});

describe("selectSponsor", () => {
  it("selects an exact ZIP match over a nearby 3-digit prefix match", () => {
    const exact = makeSponsor({ id: "spon-exact", target_zips: ["90026"], priority: 1 });
    const nearby = makeSponsor({ id: "spon-nearby", target_zips: ["90021"], priority: 99 });
    const res = selectSponsor(baseCtx, [nearby, exact]);
    expect(res.sponsor.id).toBe("spon-exact");
    expect(res.matchType).toBe("exact_zip");
  });

  it("falls back to a nearby 3-digit prefix match when no exact ZIP matches", () => {
    const nearby = makeSponsor({ id: "spon-nearby", target_zips: ["90021"] });
    const res = selectSponsor(baseCtx, [nearby]);
    expect(res.sponsor.id).toBe("spon-nearby");
    expect(res.matchType).toBe("nearby_prefix");
  });

  it("excludes inactive sponsors", () => {
    const inactive = makeSponsor({ id: "spon-off", is_active: false });
    const res = selectSponsor(baseCtx, [inactive]);
    expect(res.isHouseFallback).toBe(true);
  });

  it("excludes expired campaigns", () => {
    const expired = makeSponsor({
      id: "spon-expired",
      end_date: "2026-12-10T00:00:00Z",
    });
    const res = selectSponsor(baseCtx, [expired]);
    expect(res.isHouseFallback).toBe(true);
  });

  it("breaks priority ties deterministically using rotationKey", () => {
    const a = makeSponsor({ id: "spon-a", priority: 50 });
    const b = makeSponsor({ id: "spon-b", priority: 50 });
    const first = selectSponsor(baseCtx, [a, b]);
    const second = selectSponsor(baseCtx, [b, a]); // reversed input order
    expect(first.sponsor.id).toBe(second.sponsor.id);
  });

  it("returns the house fallback message when no sponsor is eligible", () => {
    const wrongZip = makeSponsor({ id: "spon-far", target_zips: ["10001"] });
    const res = selectSponsor(baseCtx, [wrongZip]);
    expect(res.isHouseFallback).toBe(true);
    expect(res.matchType).toBe("fallback");
  });
});