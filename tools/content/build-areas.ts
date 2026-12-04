import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSimpleBank } from "@/domain/areas/simple-bank";
import { buildSimpleUnit } from "@/domain/areas/simple-build";
import { isSimpleArea } from "@/domain/letras/area";
import { parseUnit } from "@/domain/trail/schema";

// Writes content/units/<area>-1.json from each simple place's bank (content/areas/<area>/bank.json; the tree's
// letras bank has its own builder, `npm run content:letras`). The unit files are generated: edit the bank and run
// `npm run content:areas`.

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const areasDir = resolve(root, "content/areas");
const areas = readdirSync(areasDir).filter((a) => isSimpleArea(a) && existsSync(resolve(areasDir, a, "bank.json"))).sort();
for (const area of areas) {
  const bank = parseSimpleBank(JSON.parse(readFileSync(resolve(areasDir, area, "bank.json"), "utf8")));
  if (bank.area !== area) throw new Error(`content/areas/${area}/bank.json says area "${bank.area}"`);
  const unit = parseUnit(buildSimpleUnit(bank));
  const out = resolve(root, "content/units", `${unit.id}.json`);
  writeFileSync(out, JSON.stringify(unit, null, 2) + "\n");
  console.log(`${unit.id}: ${unit.stops.length} stops, ${unit.words.length} words -> ${out}`);
}
if (areas.length === 0) console.log("no simple place has a bank yet (content/areas/<numeros|cores|lago>/bank.json)");
