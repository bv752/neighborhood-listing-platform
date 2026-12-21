import fs from "node:fs";
import { DatasetSchema } from "../src/lib/schema";

const raw = JSON.parse(fs.readFileSync("data/generated/listings.raw.json", "utf-8"));
const result = DatasetSchema.safeParse(raw);

if (!result.success) {
  console.error("VALIDATION FAILED:");
  console.error(JSON.stringify(result.error.format(), null, 2));
  process.exit(1);
}

console.log(`Validated ${result.data.properties.length} records successfully.`);