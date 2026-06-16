# PixieOS — immagine bootc (remix di Fedora Atomic)
# Build: GitHub Actions → ghcr.io. ISO: bootc-image-builder. Vedi SPEC §6/§7-bis.
#
# NB base: per ora fedora-bootc minimale (prova la pipeline end-to-end).
# Decisione aperta (SPEC §10): base desktop con GNOME per il "primo boot brandizzato".
FROM quay.io/fedora/fedora-bootc:41

# --- Identità PixieOS (remix: nome/branding propri, NON "Fedora") ---
COPY os/usr/lib/os-release /usr/lib/os-release
COPY os/usr/share/pixieos /usr/share/pixieos

# --- Demone immunitario (cuore AI) ---
# Node runtime per il demone (zero-deps, ESM).
RUN dnf -y install nodejs pciutils usbutils && dnf clean all
COPY daemon /usr/lib/pixieos/daemon
COPY daemon/systemd/pixie-immune.service /usr/lib/systemd/system/pixie-immune.service
COPY daemon/systemd/pixie-immune.timer   /usr/lib/systemd/system/pixie-immune.timer
RUN systemctl enable pixie-immune.timer

# bootc richiede questa label/struttura; il resto (kernel, init, driver) è ereditato.
LABEL containers.bootc=1
