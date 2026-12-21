import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const sponsorId = new URL(request.url).searchParams.get("id");
  if (!sponsorId) {
    return NextResponse.json({ error: "Missing sponsor id" }, { status: 400 });
  }

  const supabase = createPublicServerClient();
  const { data, error } = await supabase
    .from("sponsors")
    .select("cta_url, approval_status, is_active")
    .eq("id", sponsorId)
    .single();

  if (error || !data || data.approval_status !== "approved" || !data.is_active) {
    return NextResponse.json({ error: "Sponsor not found or inactive" }, { status: 404 });
  }

  try {
    const dest = new URL(data.cta_url);
    if (dest.protocol !== "https:" && dest.protocol !== "http:") {
      throw new Error("Invalid protocol");
    }
    return NextResponse.redirect(dest.toString(), { status: 302 });
  } catch {
    return NextResponse.json({ error: "Invalid sponsor destination" }, { status: 400 });
  }
}