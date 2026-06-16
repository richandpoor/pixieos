// HYPOTHESIZE — genera un fix candidato per un segnale anomalo.
//
// Fase 0 (questo file): STUB deterministico. Non chiama nessun LLM: propone un
// delta plausibile (firmware/modulo) in base allo stato del driver, così il loop
// è testabile end-to-end senza cloud né VM.
//
// Fase 1+: routing hivemind (modello locale per i casi noti) + Claude paracadute
// per i casi nuovi (vedi SPEC §4.4). L'interfaccia di ritorno resta questa.

export function hypothesize(signal) {
  const base = {
    hwid: signal.hwid,
    device: signal.name,
    source: "stub", // diventerà "recall" | "local" | "claude"
  };

  if (signal.driverState === "no-driver") {
    return {
      ...base,
      diagnosis: "Nessun modulo kernel disponibile per il device.",
      // Il "fix" è un delta dichiarativo verso l'immagine bootc (layer), non shell.
      fix: { kind: "enable-firmware-and-module", hint: guessDriver(signal) },
      verify: { kind: "module-bound", hwid: signal.hwid },
    };
  }
  if (signal.driverState === "unbound") {
    return {
      ...base,
      diagnosis: "Modulo presente ma non legato al device (manca firmware o param).",
      fix: { kind: "install-firmware", packages: ["linux-firmware"] },
      verify: { kind: "module-bound", hwid: signal.hwid },
    };
  }
  // driverState === "errors"
  return {
    ...base,
    diagnosis: "Driver legato ma con errori a runtime nel kernel log.",
    fix: { kind: "tune-module-params", evidence: signal.evidence?.slice(0, 3) || [] },
    verify: { kind: "no-new-dmesg-errors", hwid: signal.hwid },
  };
}

function guessDriver(signal) {
  const n = (signal.name || "").toLowerCase();
  if (/wi[\- ]?fi|wireless|802\.11|rtl8|rtw|ath|iwlwifi|mt76/.test(n)) return "wifi-driver";
  if (/ethernet|gigabit|r8169|e1000/.test(n)) return "ethernet-driver";
  if (/vga|display|graphics|nvidia|radeon|amdgpu|i915/.test(n)) return "gpu-driver";
  return "generic-driver";
}
