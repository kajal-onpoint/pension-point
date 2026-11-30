/**
 * Placeholder. The seed loader for seed/rules and seed/tenants is story 0.7
 * (docs/12-roadmap-and-backlog.md). Until then this only validates that the seed files parse.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "seed");
const files = [
  "rules/maharashtra-mcs-1982.v0.json",
  "tenants/tmc.json",
  "tenants/kmc.json",
  "calc-golden-cases.json",
];
for (const f of files) {
  JSON.parse(await readFile(join(root, f), "utf8"));
  console.log(`ok   seed/${f}`);
}
console.log("Seed files parse. Loading them into the database arrives in story 0.7.");
