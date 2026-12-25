#!/usr/bin/env bash
# Restaura el Motorola Moto G8 Play (XT2015-2, lima_32_amx, AMXPE)
# al firmware original Android 10 (QMDS30.47-34-5) con dm-verity desactivado.
#
# Uso:
#   1. Pon el telefono en Fastboot Mode (Bajar Volumen + Encendido) y conectalo por USB.
#   2. Ejecuta: bash restore_stock.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIR="$SCRIPT_DIR/stock_restore"

if [ ! -d "$DIR" ]; then
  echo "Error: no se encontro $DIR"
  exit 1
fi

echo "==> Esperando dispositivo en Fastboot..."
fastboot devices -l

echo "==> Preparando modo fastboot..."
fastboot oem fb_mode_set

echo "==> Flasheando vbmeta_a (stock con verity/verification desactivados)..."
fastboot --disable-verity --disable-verification flash vbmeta_a "$DIR/vbmeta.img"

echo "==> Flasheando particiones stock (oem, boot, dtb, dtbo, vendor)..."
fastboot flash oem_a "$DIR/oem.img"
fastboot flash boot_a "$DIR/boot.img"
fastboot flash dtb_a "$DIR/dtb.img"
fastboot flash dtbo_a "$DIR/dtbo.img"
fastboot flash vendor_a "$DIR/vendor.img"

echo "==> Flasheando system_a (chunks 0..8)..."
for i in 0 1 2 3 4 5 6 7 8; do
  echo "  -> chunk $i/8"
  fastboot flash system_a "$DIR/system.img_sparsechunk.$i"
done

echo "==> Reactivando slot a y limpiando datos..."
fastboot set_active a
fastboot erase userdata
fastboot erase metadata
fastboot oem fb_mode_clear

echo "==> Reiniciando..."
fastboot reboot

echo "Listo. Si aparece 'Your device is corrupted', pulsa Encendido una vez."
