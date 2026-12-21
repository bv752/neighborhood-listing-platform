import { NextRequest, NextResponse } from "next/server";
import { createAdminServerClient } from "@/lib/supabase/server";
import { z } from "zod";

const ImpressionSchema = z.object({
  sponsor_id: z.string().uuid(),
  placement: z.enum(["listing_card", "detail_banner", "search_top"]),
  page_context: z.string().min(2).max(64),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ImpressionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid impression payload" }, { status: 400 });
  }

  const supabase = createAdminServerClient();
  const { error } = await supabase.from("sponsor_impressions").insert({
    sponsor_id: parsed.data.sponsor_id,
    placement: parsed.data.placement,
    page_context: parsed.data.page_context,
  });

  if (error) {
    console.error("[POST /api/sponsors/impression]", error.message);
    return NextResponse.json({ error: "Could not record impression" }, { status: 500 });
  }

  return NextResponse.json({ recorded: true }, { status: 201 });
}