# PixieOS

> Un sistema operativo che è vivo: sente il malessere e si cura.

Un agente "immunitario" sopra una base immutabile (NixOS) che diagnostica le
incompatibilità (driver, app, dipendenze), prova la cura in **sandbox**, la
**verifica** con un test definito a priori, e o **guarisce** o fa **rollback** —
poi ricorda la ricetta e (in prospettiva) la condivide con la flotta.

L'AI non comanda il sistema: opera su una base dichiarativa dove ogni cura è un
diff atomico, provato in isolamento, reversibile con un reboot.

📄 Visione, architettura e MVP: **[SPEC.md](SPEC.md)**
🛠 Convenzioni di sviluppo: **[CLAUDE.md](CLAUDE.md)**

Stato: spec v1, pre-codice. Prossimo passo: MVP driver wifi su VM NixOS.

Nasce dalla convergenza di tre progetti del VPS: **vps-guardian** (sistema
immunitario), **Pixie** (cervello hivemind + memoria + auto-evoluzione).
