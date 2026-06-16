# PixieOS — convenzioni progetto

OS-organismo: base immutabile (NixOS) + agente immunitario che diagnostica,
prova in sandbox, verifica e guarisce (o rollback) le incompatibilità, poi
ricorda la ricetta. Visione completa in `SPEC.md`.

## Stato

Spec v1, pre-codice. Fase 0 = MVP driver wifi su VM NixOS (vedi SPEC §7).

## Stack previsto

- **Agente:** Node ESM **zero-deps** (stessa linea di vps-guardian).
- **Esecuzione:** systemd unit (user) per il loop di sense/repair.
- **Substrato target:** NixOS (config dichiarativa, generazioni, rollback atomico).
- **Cervello:** routing hivemind locale + Claude paracadute (pattern di Pixie).
- **Memoria ricette:** JSON firmato in Fase 0; SQLite se serve scala.

## Principi non negoziabili

- L'AI **non** esegue shell arbitraria con root: opera via operazioni ristrette
  (edita config Nix → build → switch → rollback).
- Il successo di un fix è **definito prima** di applicarlo (test di verifica).
- Mai applicare un fix non verificato senza sandbox + possibilità di rollback.
- Solo ricette **firmate** si applicano "in fiducia" (RECALL).
- Ogni ciclo SENSE→HEAL ha **audit log** ispezionabile.

## Riuso da altri progetti del VPS

- **vps-guardian** — pattern baseline+diff segnali (il sistema immunitario).
- **Pixie** (`www_prototipi/pixie`) — hivemind routing, lobi/RL, memoria episodica,
  Claude Evolutore (ciclo auto-miglioria settimanale).

## Regole VPS (dal contratto operativo)

- Branch unico `main`, niente feature branch né PR.
- DB/segreti dedicati al progetto; `.env` sempre in `.gitignore`.
- Repo GitHub privata per il progetto.
- Niente zombie process: ogni CLI chiude risorse ed `exit(0)` esplicito.
- Rispondere in italiano.
