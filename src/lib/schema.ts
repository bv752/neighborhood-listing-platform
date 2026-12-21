import { z } from "zod";

export const AMENITY_ENUM = [
  "in_unit_laundry",
  "parking",
  "pet_friendly",
  "air_conditioning",
  "balcony",
  "dishwasher",
  "ev_charging",
  "gym_access",
] as const;

export const SponsorPlacementSchema = z
  .object({
    sponsor_id: z.string().regex(/^spon-[a-z0-9-]+$/),
    business_name: z.string().min(2),
    tagline: z.string().min(5),
    cta_text: z.string().min(3),
    cta_url: z.string().url(),
    placement_tier: z.enum(["featured", "standard"]),
  })
  .strict(); // Enforces additionalProperties: false

export const PropertySchema = z
  .object({
    property_id: z.string().regex(/^prop-[a-z0-9-]+$/),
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
    amenities: z.array(z.enum(AMENITY_ENUM)).refine(
      (items) => new Set(items).size === items.length,
      { message: "Amenities must be unique" }
    ),
    image_url: z.string().url(),
    image_alt: z.string().min(10),
    local_sponsors: z.array(SponsorPlacementSchema),
  })
  .strict(); // Enforces additionalProperties: false

export const DatasetSchema = z
  .object({
    _meta: z
      .object({
        synthetic: z.literal(true),
        source_note: z.string().min(10),
      })
      .strict(),
    properties: z.array(PropertySchema).min(1),
  })
  .strict();

// Derived TypeScript types (Single Source of Truth)
export type SponsorPlacement = z.infer<typeof SponsorPlacementSchema>;
export type ValidatedProperty = z.infer<typeof PropertySchema>;
export type ListingDataset = z.infer<typeof DatasetSchema>;