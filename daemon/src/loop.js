// Il loop immunitario (SPEC §4.2):
// SENSE → RECALL → HYPOTHESIZE → TRY(sandbox) → VERIFY → HEAL | ROLLBACK → REMEMBER
//
// Invariante chiave: il successo è definito PRIMA di applicare (campo `verify`).
// In dry-run TRY/VERIFY sono SIMULATI: nessuna modifica reale al sistema. È la
// rete che, su base bootc reale, sarà build-immagine + test + switch/rollback.

import { sense } from "./sense.js";
import { hypothesize } from "./brain.js";

export async function cycle({ store, dryRun = true, audit }) {
  const t0 = Date.now();
  const { signals, anomalies, summary } = await sense();
  audit({ phase: "SENSE", summary, anomalies: anomalies.length });

  const outcomes = [];
  for (const sig of anomalies) {
    // RECALL — ricetta firmata già nota? → applica "in fiducia".
    const known = store.recall(sig.hwid);
    if (known && !known._untrusted) {
      audit({ phase: "RECALL", hwid: sig.hwid, hit: true, recipe: known.fix?.kind });
      outcomes.push(apply(sig, known, { dryRun, audit, trusted: true }));
      continue;
    }
    if (known?._untrusted) audit({ phase: "RECALL", hwid: sig.hwid, hit: "untrusted-skip" });

    // HYPOTHESIZE — fix candidato.
    const hyp = hypothesize(sig);
    audit({ phase: "HYPOTHESIZE", hwid: sig.hwid, source: hyp.source, fix: hyp.fix.kind });

    // TRY (sandbox) — simulato in dry-run.
    const tried = simulateTry(hyp, dryRun);
    audit({ phase: "TRY", hwid: sig.hwid, sandbox: tried.where });

    // VERIFY — test definito a priori, simulato in dry-run.
    const verdict = simulateVerify(hyp, sig, dryRun);
    audit({ phase: "VERIFY", hwid: sig.hwid, check: hyp.verify.kind, pass: verdict.pass, simulated: verdict.simulated });

    if (verdict.pass) {
      // HEAL — su bootc reale = switch alla nuova generazione. Dry-run: niente.
      audit({ phase: "HEAL", hwid: sig.hwid, dryRun });
      const recipe = await store.remember({
        hwid: sig.hwid,
        device: sig.name,
        diagnosis: hyp.diagnosis,
        fix: hyp.fix,
        verify: hyp.verify,
        verifiedAt: new Date(t0).toISOString(),
        dryRun,
      });
      audit({ phase: "REMEMBER", hwid: sig.hwid, signature: recipe.signature });
      outcomes.push({ hwid: sig.hwid, result: "healed", dryRun });
    } else {
      // ROLLBACK — dry-run: scarta. Reale: boot generazione precedente.
      audit({ phase: "ROLLBACK", hwid: sig.hwid, reason: verdict.reason });
      outcomes.push({ hwid: sig.hwid, result: "rolled-back", reason: verdict.reason });
    }
  }

  return { durationMs: Date.now() - t0, summary, anomalies: anomalies.length, outcomes, totalSignals: signals.length };
}

function apply(sig, recipe, { dryRun, audit }) {
  audit({ phase: "HEAL", hwid: sig.hwid, viaRecipe: true, dryRun });
  return { hwid: sig.hwid, result: "healed-from-recipe", dryRun };
}

// --- Simulazioni dry-run (sostituite da sandbox bootc reale in Fase 1) ---

function simulateTry(hyp, dryRun) {
  if (!dryRun) throw new Error("TRY reale non ancora implementato (serve sandbox bootc)");
  return { where: "simulated" };
}

function simulateVerify(hyp, sig, dryRun) {
  if (!dryRun) throw new Error("VERIFY reale non ancora implementato");
  // Euristica dry-run: una proposta con firmware/modulo "passa", così il flusso
  // HEAL+REMEMBER è esercitato. Gli errori-a-runtime restano incerti → rollback,
  // per mostrare anche il ramo negativo.
  const pass = hyp.fix.kind !== "tune-module-params";
  return {
    pass,
    simulated: true,
    reason: pass ? "fix plausibile (simulato)" : "tuning incerto senza test reale (simulato)",
  };
}
