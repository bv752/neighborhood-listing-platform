import { NextRequest, NextResponse } from "next/server";
import { createPublicServerClient, createAdminServerClient } from "@/lib/supabase/server";
import { z } from "zod";

const CreateListingSchema = z.object({
  title: z.string().min(5).max(100),
  street_address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().regex(/^[A-Z]{2}$/),
  zip_code: z.string().regex(/^[0-9]{5}(-[0-9]{4})?$/),
  property_type: z.enum(["apartment", "condo", "house", "townhouse"]),
  price: z.number().nonnegative(),
  bedrooms: z.number().int().nonnegative(),
  bathrooms: z.number().nonnegative(),
  square_feet: z.number().int().min(100),
  amenities: z.array(z.string()).default([]),
  image_url: z.string().url(),
  image_alt: z.string().min(10),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const zip = searchParams.get("zip");

  const supabase = createPublicServerClient();

  let query = supabase
    .from("properties")
    .select(
      "id, title, street_address, city, state, zip_code, property_type, price, bedrooms, bathrooms, square_feet, amenities, image_url, image_alt"
    )
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (zip) {
    query = query.eq("zip_code", zip);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[GET /api/listings] DB error:", error.message);
    return NextResponse.json(
      { error: "Unable to load property listings at this time." },
      { status: 500 }
    );
  }

  return NextResponse.json({ listings: data ?? [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const token = authHeader.replace("Bearer ", "");
  const publicClient = createPublicServerClient();
  const { data: userData, error: authError } = await publicClient.auth.getUser(token);

  if (authError || !userData.user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = CreateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Parameterized insert via Supabase SDK; status forced to 'pending'
  const adminClient = createAdminServerClient();
  const { data, error } = await adminClient
    .from("properties")
    .insert({
      ...parsed.data,
      owner_id: userData.user.id,
      status: "pending",
    })
    .select("id, title, status, created_at")
    .single();

  if (error) {
    console.error("[POST /api/listings] Insert failed:", error.message);
    return NextResponse.json({ error: "Failed to create listing." }, { status: 500 });
  }

  return NextResponse.json({ listing: data }, { status: 201 });
}