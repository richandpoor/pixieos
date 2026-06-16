# PixieOS — Spec v2

> Una distribuzione Linux **viva** e AI-native. Non un OS che "ha un assistente":
> un OS che sente il proprio stato, si cura da solo, capisce l'intento in lingua
> naturale e si adatta a chi lo usa. Il futuro del desktop non è una grafica più
> lucida — è un sistema che collabora.

Stato: **spec v2, pre-codice.** v1 era "agente immunitario su NixOS"; v2 alza la
mira a **distro completa**. Il sistema immunitario resta, ma come *uno* dei pilastri.

---

## 0. Cosa cambia da v1

PixieOS è una **distribuzione Linux a sé**, con identità, installer, desktop e
defaults propri — non uno script che gira su un'altra distro. Il self-healing AI
(v1) diventa uno dei cinque pilastri.

## 1. La regola che evita il suicidio progettuale

Una distro "nuova" **non si scrive da zero**. Kernel, userland, driver, Mesa,
systemd, Wayland: sono milioni di ore-uomo già fatte e mantenute. SteamOS, Pop!_OS,
Bazzite/Bluefin, NixOS — tutte stanno **sopra una base** e si distinguono per
*identità + decisioni opinionate + esperienza bespoke*.

Il "nuovo" e il "futuristico" di PixieOS stanno in **cosa decidiamo e cosa
costruiamo sopra**, non in cosa riscriviamo. Riscriviamo: la shell/esperienza,
il livello AI, l'identità. Ereditiamo: kernel, driver, stack grafico, init.

## 2. I cinque pilastri

### Pilastro 1 — Base atomica/immutabile (il corpo affidabile)

Sistema read-only, aggiornamenti transazionali per immagine/generazione, rollback
istantaneo. È la lezione di SteamOS sul Deck: un Linux che *funziona e basta*
perché l'utente non lo può rompere. È anche **il prerequisito del self-healing AI**:
si possono provare cure perché ogni cambiamento è atomico e reversibile.

→ Scelta della base = decisione fondante, vedi §6.

### Pilastro 2 — Shell AI-native (la faccia futuristica)

Qui si *sente* il futuro. Non un desktop statico con un chatbot in un angolo: una
shell dove **l'intento in lingua naturale è input di prim'ordine accanto alla GUI**.

- Dici/scrivi *cosa* vuoi ("collega il monitor esterno a 120Hz e sposta lì Spotify"),
  l'OS **compone** l'azione tramite operazioni di sistema reali — non apre 4 pannelli.
- Niente caccia ai file di config: si descrive lo stato desiderato, l'OS lo realizza
  (e, sulla base dichiarativa, in modo reversibile).
- Non è Clippy: il **command layer** stesso è AI. La GUI resta per il diretto;
  il linguaggio è per l'intento composito.
- **Locale-first** (vedi Pilastro 4): risponde anche offline, privacy by default.

### Pilastro 3 — Sistema immunitario / self-healing (da v1)

Il cuore tecnico, ora un pilastro. Loop in ciclo chiuso:

```
SENSE → RECALL(ricetta locale) → HYPOTHESIZE(AI locale + Claude paracadute)
      → TRY(sandbox) → VERIFY(test definito a priori) → HEAL | ROLLBACK → REMEMBER
```

L'AI **non comanda** il sistema: edita una dichiarazione/immagine, builda in
isolamento, verifica con un test definito *prima*, e o promuove la nuova
generazione o fa rollback. L'allucinazione LLM non bricca la macchina perché ogni
tentativo è una transazione atomica reversibile. Dettaglio loop e classi di
incompatibilità in `docs/immune-system.md` (eredita lo SPEC v1).

### Pilastro 4 — AI locale-first (il cervello, à la Pixie)

Modelli **on-device** per privacy e offline; cloud (Claude) come paracadute per il
ragionamento difficile. Stesso routing hivemind di Pixie: triage locale per i casi
noti, escalation per i casi nuovi. Le ricette di flotta riducono nel tempo la quota
che richiede il cloud. L'AI è **di sistema**, non un'app: integrata nel command
layer, nell'immunità, nell'adattamento.

### Pilastro 5 — UX adattiva + identità (l'evoluzione, e il volto)

- **Adattiva (il "DNA"):** il desktop si riorganizza attorno a come lo usi —
  scorciatoie, layout, suggerimenti proattivi (il lobo proattivo di Pixie portato
  nell'OS). Il sistema *evolve* sul tuo uso, con gate di sicurezza.
- **Identità:** nome, branding, palette, suono, l'avatar Pixie come presenza viva
  del sistema (riusa il rig avatar già prototipato). Una distro futuristica si
  *riconosce* in mezzo secondo.

## 3. Cosa rende PixieOS "futuristico" (comportamento, non skin)

| Vecchio mondo | PixieOS |
|---|---|
| Errore → popup criptico → forum | Malessere → diagnosi → auto-cura → ricetta |
| Config a mano in file sparsi | Descrivi l'intento, l'OS compone l'azione |
| Update che ti spaventa | Atomico, reversibile, "provo e se rompe torno indietro" |
| Desktop uguale per tutti per sempre | Si adatta a te nel tempo |
| AI = un'app che apri | AI = sostrato del sistema, anche offline |
| Driver/app che non vanno = muro | Incompatibilità = problema che l'OS prova a risolvere |

Il futurismo è **comportamentale**: un OS che collabora, si cura e impara. La
grafica bella viene dopo ed è la parte facile.

## 4. Cosa riusa dal VPS (non si parte da zero)

| Pilastro | Da dove | Stato |
|---|---|---|
| Immunità (P3) | **vps-guardian** | baseline+diff segnali, già LIVE |
| Cervello/routing (P4) | **Pixie hivemind + lobi** | routing locale+Claude, RL, già LIVE |
| Adattamento/evoluzione (P5) | **Pixie — Claude Evolutore** | ciclo auto-miglioria, già LIVE |
| Identità/avatar (P5) | **Pixie avatar rig** | 7 frame + macchina a stati, prototipato |

PixieOS è la **convergenza** di lavoro già fatto, impacchettato come distro.

## 5. Sicurezza (non negoziabile)

- L'AI **non** ha shell libera con root: opera via operazioni ristrette (edita
  config/immagine → build → switch → rollback).
- Ricette **firmate**: solo quelle verificate si applicano in fiducia.
- Ogni fix non verificato passa da sandbox + test + rollback possibile.
- Audit log ispezionabile di ogni ciclo SENSE→HEAL.
- Il command layer AI mappa l'intento su **azioni whitelistate**, non su comandi
  arbitrari; azioni distruttive richiedono conferma.

## 6. Decisione fondante: la base

Cambia *tutta* l'architettura. Tre candidati reali:

**A) Fedora Atomic (ostree / bootc)** — *raccomandata per una distro desktop
shippable.*
- ✅ Immagine atomica, rollback per deployment, hardware desktop ottimo, Flatpak
  nativo, gaming (è la base di Bazzite/Bluefin), percorso noto a ISO installabile.
- ➖ Il "fix = diff di config" è meno elegante che su Nix (è layering su immagine).

**B) NixOS** — *la più pura per la tesi self-healing.*
- ✅ Config 100% dichiarativa: il fix AI è un diff leggibile/riproducibile/reversibile,
  generazioni di boot, rollback perfetto. Sostrato ideale per il Pilastro 3.
- ➖ Ecosistema hardware/desktop meno "liscio out-of-the-box", curva ripida,
  packaging con più attrito → più lavoro per renderla una distro consumer.

**C) Arch (modello SteamOS)** — *flessibile, rolling.*
- ✅ Massima libertà, AUR enorme.
- ➖ Atomicità/rollback li devi aggiungere tu → meno rete di sicurezza gratis.

**Raccomandazione:** **A (Fedora Atomic/bootc)** se l'obiettivo primario è *una
distro futuristica che la gente installa e ama* (shippabilità + hardware), con il
Pilastro 3 implementato via layering+rollback. **B (NixOS)** se la priorità è
l'eleganza del self-healing come tesi/ricerca. Decisione da prendere prima della
Fase 0.

## 7. MVP — il primo PixieOS che si avvia

> Una distro si dimostra quando **fa boot** e si riconosce, non quando è completa.

**Obiettivo Fase 0:** un'**immagine PixieOS avviabile** (basata su §6) che:
1. fa boot in un desktop **brandizzato** PixieOS (palette, nome, avatar presente);
2. ha il **demone immunitario** attivo (systemd) che gira il loop su *un* caso reale
   (driver/dispositivo) → SENSE→sandbox→VERIFY→HEAL/ROLLBACK + ricetta;
3. ha un **command layer minimo**: una barra dove scrivi un intento in lingua
   naturale e l'OS esegue ≥3 azioni di sistema whitelistate (es. "abbassa
   luminosità", "installa <app> da Flatpak", "mostra perché la wifi non va").

Stack agente/command-layer: **Node ESM zero-deps** (linea vps-guardian), systemd
unit. AI: Claude in Fase 0 per velocità, poi sposta su locale. Build immagine col
toolchain della base scelta (bootc/ostree o `nixos-generators`). Dev in VM (host
VPS non adatto: NAT, no GPU).

**Definition of done MVP:** un'ISO/immagine che boota in una VM, mostra il desktop
PixieOS, il demone ripara (o rolla back pulito) un caso reale, e la barra d'intento
esegue 3 azioni reali. Da lì in poi è iterazione.

## 8. Roadmap

- **Fase 0 — Primo boot:** immagine brandizzata + demone immunitario (1 caso) +
  command layer (3 azioni). *Questo doc.*
- **Fase 1 — Immunità solida:** N classi di device, RECALL locale, ricette firmate,
  audit log.
- **Fase 2 — Shell AI-native vera:** command layer ricco, intenti compositi,
  reversibilità via base dichiarativa.
- **Fase 3 — App compat:** tuner Proton/Wine automatico; Waydroid (app Android).
- **Fase 4 — Adattamento + identità:** UX che evolve, avatar vivo, proattività.
- **Fase 5 — Flotta:** ricette firmate condivise tra istanze (network effect).
- **Fase 6 — Distribuzione:** ISO pubblica, eventualmente hardware certificato
  (il moat vero: modello Apple/System76/Valve).

## 9. Anti-scope (cosa PixieOS NON è)

- Non è un kernel/userland da zero (LFS). Sta su una base.
- Non è una distro esistente con un tema diverso.
- Non è un LLM con root che esegue comandi liberi.
- Non è "un assistente AI": l'AI è sostrato (immunità, intento, adattamento).
- Non promette "tutto Windows gira": promette di *automatizzare, ricordare e
  rendere reversibile* la risoluzione delle incompatibilità.

## 10. Decisioni aperte

- **Base** (§6) — la prima da sciogliere.
- Desktop di partenza: GNOME/KDE customizzati pesante vs shell più bespoke (COSMIC?).
- Quanto AI locale vs Claude in Fase 0.
- VM di dev: QEMU/KVM dove? (VPS dietro NAT, no GPU.)
- Formato + schema firma ricette.
