# PixieOS — Spec v1

> Un sistema operativo che è vivo: ha un metabolismo, un sistema immunitario,
> una memoria e impara dalla propria esperienza. Quando qualcosa si rompe non
> lancia un errore — sente il malessere e si cura.

Stato: **spec v1, pre-codice.** Documento di visione + architettura + MVP costruibile.

---

## 1. La tesi in una riga

Linux desktop perde contro Windows 11 e macOS non per il kernel (già superiore su
molti fronti) ma per **incompatibilità** — driver, app, dipendenze — che oggi
l'utente risolve a mano alle 2 di notte su un forum. PixieOS rende quel lavoro
**automatico, sicuro e collettivo**: un agente "immunitario" diagnostica
l'incompatibilità, prova la cura in isolamento, la verifica, e o guarisce o fa
rollback — poi ricorda la ricetta e la condivide con la flotta.

L'AI non *comanda* il sistema. Opera su una base **dichiarativa/immutabile** dove
ogni cura è un diff atomico, provato in sandbox, verificato da un test, reversibile
con un reboot.

## 2. Perché può funzionare (e perché è nostro)

Il punto debole dell'idea ingenua ("LLM con root che legge i log e lancia comandi")
è che un'allucinazione con privilegi bricca la macchina. PixieOS elimina il rischio
alla radice spostando il problema da *"l'AI sa scrivere un fix?"* (sì) a
*"come faccio a provare fix senza poter fare danni, in modo verificabile?"*.

La risposta riusa tre progetti già vivi sul VPS:

| Mattone PixieOS | Da dove arriva | Cosa fa già |
|---|---|---|
| Sistema immunitario | **vps-guardian** | baseline + diff segnali → reagisce (oggi difensivo) |
| Cervello / routing | **Pixie hivemind + lobi** | triage locale (Qwen) + Claude paracadute; RL con dopamina = errore di previsione |
| Auto-ottimizzazione | **Pixie — Claude Evolutore** | ciclo settimanale data-driven: metriche → UNA miglioria → gate di sicurezza |

PixieOS è la **convergenza** di questi tre. Non si parte da zero.

## 3. La metafora-organismo (mappa concettuale)

| Pixie (creatura) | PixieOS (sistema) |
|---|---|
| Omeostasi via 18 chemicals | Salute: temp, RAM, I/O, latenza, link state come "segnali" |
| Sistema immunitario | Agenti di repair: rilevano l'anomalia e la neutralizzano |
| Memoria episodica | Ricette di fix verificate, ricordate e richiamate per hardware-id |
| Evoluzione del DNA | Auto-tuning nel tempo sul *tuo* hardware e sul *tuo* uso |
| Hivemind (free + Claude) | Triage on-device; ragionamento difficile in cloud |

La metafora non è decorativa: definisce il **comportamento atteso** del sistema
(omeostasi, reazione, memoria, adattamento) e quindi i requisiti.

## 4. Architettura

### 4.1 Substrato: base dichiarativa/immutabile (NixOS)

È ciò che rende l'AI-repair sicuro *per costruzione*:

- L'agente non tocca il sistema vivo — **edita una dichiarazione** (config Nix).
  Il fix è un *diff* leggibile, reversibile, riproducibile.
- La nuova config si **builda in isolamento** (`nixos-rebuild build`): se rompe,
  il sistema attuale non si è mosso di un bit.
- "Passa alla versione riparata" = **cambiare generazione di boot**. Rollback
  istantaneo: riavvii sulla generazione precedente.

L'agente ha tutto lo spazio per sbagliare N volte: ogni tentativo è una
transazione atomica reversibile.

### 4.2 Il loop immunitario (cuore del sistema)

```
  ┌─ SENSE ──────────────────────────────────────────┐
  │ stato strutturato, non prosa:                     │
  │ "device PCI 10ec:8852 presente → driver non bound │
  │  → errore firmware Y"                              │
  └───────────────────────────────────────────────────┘
                      │
  ┌─ RECALL ─────────────────────────────────────────┐
  │ esiste già una ricetta verificata per questo      │
  │ hardware-id? → applicala in fiducia (no LLM)      │
  └───────────────────────────────────────────────────┘
            │ miss
  ┌─ HYPOTHESIZE ────────────────────────────────────┐
  │ hivemind locale genera un fix candidato           │
  │ (= delta di config Nix); Claude come paracadute   │
  │ per i casi difficili                              │
  └───────────────────────────────────────────────────┘
                      │
  ┌─ TRY (sandbox) ──────────────────────────────────┐
  │ nixos-rebuild build / container effimero          │
  │ → NON sul sistema vivo                            │
  └───────────────────────────────────────────────────┘
                      │
  ┌─ VERIFY ─────────────────────────────────────────┐
  │ test definito A PRIORI: il device enumera?        │
  │ il modulo è caricato? il link è up? exit 0?       │
  └───────────────────────────────────────────────────┘
              │ pass            │ fail
  ┌─ HEAL ──────────┐   ┌─ ROLLBACK + retry ─────────┐
  │ switch alla      │   │ scarta, prova ipotesi      │
  │ generazione      │   │ successiva; dopo K          │
  │ + memorizza      │   │ fallimenti → escalation    │
  │ ricetta firmata  │   │ utente                     │
  └──────────────────┘   └────────────────────────────┘
```

**Invariante chiave:** il successo è definito *prima* di applicare. È la
differenza tra un agente e un generatore di comandi.

### 4.3 Memoria delle ricette + apprendimento di flotta

Una cura verificata diventa una **ricetta firmata**, indicizzata per hardware-id
(es. `pci:10ec:8852`), col delta di config e il test di verifica.

- **Locale:** richiamo istantaneo (fase RECALL) → l'AI smette di indovinare.
- **Flotta (fase 2+):** la ricetta verificata su una macchina serve l'utente
  N-esimo con lo stesso chip — fix già provato su migliaia di macchine, non
  generato a fresco. Più gente usa PixieOS, **meno** l'AI indovina e **più** i
  fix sono istantanei. Questo è il vantaggio che Microsoft/Apple non replicano:
  il loro modello è "noi certifichiamo l'hardware, tu non tocchi niente".

### 4.4 Routing del cervello

Stesso pattern di Pixie: triage on-device (Qwen/locale) per i casi noti e la
classificazione; **Claude come paracadute** per il ragionamento difficile (fix
mai visti, conflitti di dipendenze complessi). Le ricette di flotta riducono nel
tempo la frazione che richiede il cloud.

### 4.5 Auto-evoluzione (à la Claude Evolutore)

Ciclo periodico data-driven: guarda le metriche di salute → propone UNA
ottimizzazione (driver alternativo più stabile, parametro power, profilo I/O) →
gate di sicurezza → applica con la stessa pipeline sandbox/verify/rollback.

## 5. Le 3 classi di incompatibilità

1. **Hardware/driver.** Mappa device→driver→firmware. Wifi che non si lega →
   identifica chip → recupera/builda modulo+firmware → testa in sandbox → guarisce.
2. **App Windows/Mac.** L'agente come **tuner di Proton/Wine**: versione, DLL
   override, winetricks, env var per *quella* app. La conoscenza esiste già
   (ProtonDB è gente che lo fa a mano); l'AI la automatizza e personalizza.
3. **Dependency hell.** Risolto a monte dalla base sandboxata (Flatpak/Nix): le
   app non condividono librerie → il conflitto spesso *non esiste*. Quando esiste,
   è un problema di build del grafo dipendenze, non di tentativi.

## 6. Sicurezza (la parte difficile, non l'AI)

Un agente con root è una superficie d'attacco enorme. Vincoli non negoziabili:

- **Ricette firmate.** Solo ricette con firma valida si applicano "in fiducia".
- **Capability boundaries.** L'agente non "può fare tutto": opera tramite un set
  ristretto di operazioni (editare config Nix, build, switch, rollback), non shell
  arbitraria con root.
- **Mai fidarsi del non verificato.** Ogni fix generato a fresco passa
  obbligatoriamente da sandbox + test + possibilità di rollback.
- **Audit log.** Ogni SENSE→HEAL è tracciato e ispezionabile (diff + esito test).
- **Escalation all'utente** dopo K fallimenti: il sistema non insiste all'infinito.

## 7. MVP — il pezzo dimostrabile (un caso reale)

> Non serve costruire un OS per dimostrare la tesi.

**Obiettivo MVP:** un agente immunitario sopra NixOS che, su *un* caso reale —
un driver wifi che non si lega — esegue **SENSE → TRY(sandbox) → VERIFY →
HEAL/ROLLBACK** e ricorda la ricetta.

Pipeline tecnica concreta:

1. **SENSE** — parse `lspci -nn`/`lsusb` + check driver bound + `dmesg` →
   segnale strutturato `{ hwid, driver_state, error }`.
2. **RECALL** — lookup ricetta locale per `hwid` (cache JSON firmata).
3. **HYPOTHESIZE** — su miss, hivemind locale propone un delta di config Nix
   (es. `boot.extraModulePackages` / `hardware.firmware`); Claude paracadute.
4. **TRY** — `nixos-rebuild build` (builda senza switch) della config + delta.
5. **VERIFY** — test predefinito: modulo caricato / device enumera / `ip link` up.
6. **HEAL** — `nixos-rebuild switch` (nuova generazione) solo se verify passa;
   altrimenti scarta. Rollback = boot generazione precedente.
7. **REMEMBER** — salva la ricetta firmata indicizzata per `hwid`.

Stack MVP: **Node ESM zero-deps** (stessa linea di vps-guardian), gira come
systemd unit. Stato in JSON/SQLite locale. NixOS in VM per il dev (l'host VPS
non è NixOS).

Definition of done MVP: parti da una VM NixOS con wifi-chip non funzionante,
lanci l'agente, e a fine ciclo o il device funziona (HEAL + ricetta salvata) o
il sistema è identico a prima (ROLLBACK pulito) — entrambi con audit log.

## 8. Roadmap a fasi

- **Fase 0 — MVP driver (questo doc):** un caso, loop completo, su VM NixOS.
- **Fase 1 — Generalizzazione driver:** N classi di device, RECALL locale solido,
  ricette firmate, audit log.
- **Fase 2 — App layer:** tuner Proton/Wine automatico su un'app reale.
- **Fase 3 — Flotta:** condivisione ricette firmate tra istanze (network effect).
- **Fase 4 — Auto-evoluzione:** ottimizzazioni periodiche data-driven.
- **Fase 5 — Distribuzione:** immagine installabile / hardware certificato (il moat
  vero: controllare l'hardware, modello Apple/System76/Valve).

## 9. Decisioni aperte (da sciogliere prima/in Fase 0)

- VM NixOS: QEMU/KVM sul VPS o ambiente separato? (il VPS è dietro NAT, no GPU)
- Formato ricetta + schema di firma.
- Locale: SQLite vs JSON per la memoria ricette (lean → JSON in Fase 0).
- Quanta logica nel lobo locale vs Claude in Fase 0 (probabile: tutto Claude in
  Fase 0 per velocità, poi sposta su locale).

## 10. Cosa NON è PixieOS (anti-scope)

- Non è "un altro chatbot di sistema".
- Non è un LLM con root che esegue comandi liberi.
- Non è un fork di una distro con un'app AI sopra.
- Non promette di "far girare tutto Windows": promette di *automatizzare e
  ricordare* la risoluzione delle incompatibilità, con rete di sicurezza.
