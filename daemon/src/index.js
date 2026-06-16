#!/usr/bin/env node
// PixieOS — demone immunitario (entrypoint).
//
// Fase 0: DRY-RUN. Legge l'hardware reale (SENSE) ma TRY/VERIFY sono simulati:
// nessuna modifica al sistema. Scrive un audit log JSONL e lo store ricette.
//
// Uso:
//   node src/index.js --once         un ciclo completo, poi exit(0)
//   node src/index.js --sense-only   solo SENSE (diagnostica), poi exit(0)
//   node src/index.js --apply        ARMATO (non implementato in Fase 0 → errore esplicito)
//
// Regola VPS: niente zombie → exit(0) esplicito, nessuna risorsa lasciata aperta.

import { appendFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sense } from "./sense.js";
import { cycle } from "./loop.js";
import { RecipeStore } from "./recipes.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = process.env.PIXIE_DATA || join(ROOT, "data");
const AUDIT_LOG = join(DATA, "audit.jsonl");
const RECIPES = join(DATA, "recipes.json");

const args = new Set(process.argv.slice(2));
const senseOnly = args.has("--sense-only");
const apply = args.has("--apply");

// Audit SINCRONO: niente await per-evento → ordine garantito e nessuna promise
// non-attesa. Bufferizza le righe JSONL e le scrive in un'unica flush a fine ciclo.
const _auditBuf = [];
function audit(entry) {
  _auditBuf.push(JSON.stringify({ ts: new Date().toISOString(), ...entry }));
  const { phase, ...rest } = entry;
  console.log(`[${phase || "·"}]`, Object.entries(rest).map(([k, v]) => `${k}=${fmt(v)}`).join(" "));
}

async function flushAudit() {
  if (!_auditBuf.length) return;
  await mkdir(dirname(AUDIT_LOG), { recursive: true });
  await appendFile(AUDIT_LOG, _auditBuf.join("\n") + "\n");
}

const fmt = (v) => (typeof v === "object" ? JSON.stringify(v) : String(v));

async function main() {
  if (apply) {
    console.error("✗ --apply non disponibile in Fase 0 (serve sandbox bootc). Vedi SPEC §7/§8.");
    process.exit(2);
  }

  if (senseOnly) {
    const s = await sense();
    console.log(JSON.stringify(s, null, 2));
    return;
  }

  console.log("PixieOS immune — DRY-RUN (nessuna modifica al sistema)\n");
  const store = await new RecipeStore(RECIPES).load();
  const report = await cycle({ store, dryRun: true, audit });
  await flushAudit();

  console.log("\n── report ──");
  console.log(`device PCI: ${report.totalSignals}  anomalie: ${report.anomalies}  durata: ${report.durationMs}ms`);
  for (const o of report.outcomes) console.log(`  • ${o.hwid} → ${o.result}${o.reason ? " (" + o.reason + ")" : ""}`);
  if (!report.anomalies) console.log("  nessuna anomalia: il sistema sta bene 🟢");
  console.log(`\naudit: ${AUDIT_LOG}\nricette: ${RECIPES}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("✗ errore:", e?.message || e);
    process.exit(1);
  });
