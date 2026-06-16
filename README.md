# PixieOS

> Una distribuzione Linux **viva** e AI-native: sente il proprio stato, si cura da
> sola, capisce l'intento in lingua naturale e si adatta a chi la usa.

PixieOS è una distro a sé (base atomica/immutabile + esperienza bespoke), costruita
su cinque pilastri:

1. **Base atomica** — read-only, aggiornamenti transazionali, rollback istantaneo.
2. **Shell AI-native** — l'intento in linguaggio naturale è input di prim'ordine.
3. **Sistema immunitario** — diagnostica, prova in sandbox, verifica, guarisce o rollback.
4. **AI locale-first** — modelli on-device, Claude come paracadute.
5. **UX adattiva + identità** — il desktop evolve sull'uso; l'avatar Pixie è la presenza viva.

Il futurismo è **comportamentale**, non uno skin: un OS che collabora, si cura e impara.

📄 Visione, architettura, MVP: **[SPEC.md](SPEC.md)** · 🛠 Convenzioni: **[CLAUDE.md](CLAUDE.md)**

Convergenza di progetti VPS: **vps-guardian** (immunità), **Pixie** (cervello
hivemind + memoria + auto-evoluzione + avatar).

---

## Stato: Fase 0 in corso — scheletro distro + cuore AI in dry-run

Base **decisa**: Fedora Atomic/bootc. Distribuzione: GitHub Actions → ghcr.io (modello
Universal Blue). Già nello scheletro:

- `Containerfile` — immagine PixieOS (remix Fedora bootc) + branding + demone.
- `.github/workflows/build.yml` — build & push su `ghcr.io` ad ogni commit.
- `os/` — identità (`os-release`, palette in `brand.json`).
- `daemon/` — **demone immunitario** (Node ESM zero-deps): il loop
  SENSE → RECALL → HYPOTHESIZE → TRY → VERIFY → HEAL/ROLLBACK → REMEMBER.

### Provalo (dry-run, nessuna modifica al sistema)

```bash
cd daemon
node src/index.js --sense-only   # solo diagnostica hardware
node src/index.js --once         # un ciclo completo (impara le ricette)
node src/index.js --once         # secondo giro: usa le ricette via RECALL
```

In Fase 0 `TRY`/`VERIFY` sono **simulati**: il demone legge l'hardware reale ma non
applica nulla. L'applicazione vera (sandbox bootc + rollback) arriva in Fase 1.
