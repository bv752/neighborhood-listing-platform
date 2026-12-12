import rawDataset from "../../data/generated/listings.raw.json";
import { PropertySchema, ValidatedProperty } from "./schema";

export interface LoadResult {
  validProperties: ValidatedProperty[];
  rejectedCount: number;
}

export function loadValidatedProperties(): LoadResult {
  const items = Array.isArray(rawDataset?.properties) ? rawDataset.properties : [];
  const validProperties: ValidatedProperty[] = [];
  let rejectedCount = 0;

  for (const item of items) {
    const parsed = PropertySchema.safeParse(item);
    if (parsed.success) {
      validProperties.push(parsed.data);
    } else {
      rejectedCount++;
      console.warn("[DataContract] Dropped invalid property record:", parsed.error.flatten());
    }
  }

  return { validProperties, rejectedCount };
}