# ADR 001: Property & Sponsor Data Contract and Validation Strategy

## Status
Accepted — 2026-12-11

## Context
The platform ingests AI-generated and external property listings alongside neighborhood sponsor placements. Unvalidated JSON payloads risk runtime UI crashes, inconsistent amenity labels (e.g., "AC" vs. "Air Conditioning"), and unverified sponsor links. We also needed to choose between free-text amenities, controlled enums, or a relational join table, and decide how to keep runtime validation aligned with TypeScript types.

## Decision
1. **Single Zod Source of Truth:** Define all entity contracts in `src/lib/schema.ts` using Zod `.strict()` schemas and derive TypeScript interfaces via `z.infer`. Mirror constraints in `schemas/property.schema.json` for AI Studio structured generation.
2. **Controlled Amenity Vocabulary (Enum Array):** Model `amenities` as a deduplicated array of controlled enum tokens (`in_unit_laundry`, `parking`, `pet_friendly`, etc.) in the JSON ingestion layer, mapped to display labels in the UI.
3. **Denormalized Edge Payload / Normalized Relational Target:** Embed `local_sponsors` in the JSON delivery contract for fast single-fetch rendering while preserving `property_id` and `sponsor_id` foreign keys so Supabase tables (`properties`, `sponsors`, `property_sponsors`) remain normalized in 3NF.
4. **Fail-Safe Filtering:** Validate each record independently at the data boundary (`loadValidatedProperties`), dropping and logging invalid records without crashing the page.

## Alternatives Considered
* **Free-text amenities:** Rejected because inconsistent casing and synonyms break search filtering and voice summaries.
* **Separate `property_amenities` join table in JSON:** Rejected for the static JSON phase as over-engineered; controlled enum arrays provide identical filtering guarantees without multi-file joins before database integration.
* **Hand-written TypeScript interfaces + separate JSON Schema:** Rejected due to high risk of schema drift between compile-time types and runtime checks.

## Consequences
* **Positive:** Zero runtime type mismatches; deterministic search filters; strict rejection of hallucinated fields (`additionalProperties: false`).
* **Negative:** Adding a new amenity requires updating both the Zod enum and the JSON Schema file, followed by a deployment.