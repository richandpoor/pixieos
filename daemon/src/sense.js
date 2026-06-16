// SENSE — stato hardware strutturato, non prosa.
// Legge i dispositivi PCI/USB reali della macchina e lo stato dei driver,
// più gli errori firmware/driver nel ring buffer del kernel.
// Output: Signal[] con quelli "anomali" (driver non legato / errori) in testa.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

async function tryRun(cmd, args) {
  try {
    const { stdout } = await run(cmd, args, { maxBuffer: 8 * 1024 * 1024 });
    return stdout;
  } catch (e) {
    // tool assente o permesso negato: il SENSE degrada, non crasha.
    return e.stdout || "";
  }
}

// lspci -nn -k → blocchi per device, con "Kernel driver in use" / "Kernel modules".
function parsePci(out) {
  const blocks = out.split(/\n(?=\S)/); // un blocco per device (riga senza indent)
  const sigs = [];
  for (const b of blocks) {
    const head = b.split("\n")[0]?.trim();
    if (!head) continue;
    const hwid = head.match(/\[([0-9a-f]{4}):([0-9a-f]{4})\]\s*$/i);
    const cls = head.match(/^\S+\s+([^[]+)\s+\[[0-9a-f]{4}\]:/i);
    const inUse = b.match(/Kernel driver in use:\s*(\S+)/i);
    const modules = b.match(/Kernel modules:\s*(.+)/i);
    let driverState = "bound";
    if (!inUse) driverState = modules ? "unbound" : "no-driver";
    sigs.push({
      bus: "pci",
      hwid: hwid ? `pci:${hwid[1].toLowerCase()}:${hwid[2].toLowerCase()}` : `pci:${head.split(" ")[0]}`,
      name: head.replace(/\s*\[[0-9a-f:]+\]\s*$/i, "").trim(),
      klass: cls ? cls[1].trim() : "device",
      driverState,
      driver: inUse ? inUse[1] : null,
      modules: modules ? modules[1].trim().split(/[ ,]+/) : [],
    });
  }
  return sigs;
}

// Errori rilevanti nel dmesg (firmware mancante, fallimenti driver).
function parseDmesgErrors(out) {
  const lines = out.split("\n");
  const re = /(firmware|failed to load|probe.*failed|i915|amdgpu|nouveau|iwlwifi|rtw|rtl|ath\d)/i;
  const bad = /(fail|error|missing|timeout|cannot|unable)/i;
  return lines
    .filter((l) => re.test(l) && bad.test(l))
    .slice(-40)
    .map((l) => l.trim());
}

function severity(s) {
  if (s.driverState === "no-driver") return 3;
  if (s.driverState === "unbound") return 2;
  return 0;
}

export async function sense() {
  const [pciOut, usbOut, dmesgOut] = await Promise.all([
    tryRun("lspci", ["-nn", "-k"]),
    tryRun("lsusb", []),
    tryRun("dmesg", []), // su molti sistemi richiede privilegi; degrada a vuoto.
  ]);

  const pci = parsePci(pciOut);
  const dmesgErrors = parseDmesgErrors(dmesgOut);

  // Aggancia gli errori dmesg ai device per driver/modulo citato.
  for (const s of pci) {
    const hooks = [s.driver, ...s.modules].filter(Boolean);
    s.evidence = dmesgErrors.filter((l) => hooks.some((h) => l.includes(h)));
    if (s.evidence.length && severity(s) === 0) s.driverState = "errors";
  }

  const usbCount = (usbOut.match(/\n/g) || []).length;

  const signals = pci
    .map((s) => ({ ...s, severity: Math.max(severity(s), s.evidence?.length ? 1 : 0) }))
    .sort((a, b) => b.severity - a.severity);

  return {
    signals,
    anomalies: signals.filter((s) => s.severity > 0),
    summary: {
      pciDevices: pci.length,
      usbDevices: usbCount,
      dmesgErrorLines: dmesgErrors.length,
      hadDmesg: dmesgOut.length > 0,
    },
  };
}
