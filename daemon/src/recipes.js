// Memoria delle ricette: RECALL (fix verificato già noto per un hwid) e REMEMBER.
// Fase 0: store JSON locale + firma placeholder (hash). Fase 5: ricette firmate
// (cosign) condivise con la flotta. Vedi SPEC §4.3.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname } from "node:path";

function sign(recipe) {
  // Placeholder: in Fase 0 una firma = hash deterministico del contenuto.
  // In Fase 5 → firma asimmetrica (cosign) verificata prima del RECALL "in fiducia".
  const { signature, ...body } = recipe;
  return createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 16);
}

export class RecipeStore {
  constructor(path) {
    this.path = path;
    this.byHwid = new Map();
  }

  async load() {
    try {
      const raw = JSON.parse(await readFile(this.path, "utf8"));
      for (const r of raw.recipes || []) this.byHwid.set(r.hwid, r);
    } catch {
      /* nessuno store ancora: si parte vuoti */
    }
    return this;
  }

  recall(hwid) {
    const r = this.byHwid.get(hwid);
    if (!r) return null;
    if (r.signature !== sign(r)) return { ...r, _untrusted: true }; // firma non valida
    return r;
  }

  async remember(recipe) {
    const r = { ...recipe, signature: sign(recipe) };
    this.byHwid.set(r.hwid, r);
    await mkdir(dirname(this.path), { recursive: true });
    await writeFile(
      this.path,
      JSON.stringify({ recipes: [...this.byHwid.values()] }, null, 2)
    );
    return r;
  }
}
