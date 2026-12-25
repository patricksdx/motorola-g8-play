# Motorola Moto G8 Play (`XT2015-2` / `lima_32_amx`)

## Datos reales del equipo
- **Modelo:** Motorola moto g(8) play (`XT2015-2`)
- **Codename / variante:** `lima` (`lima_32_amx`, `ro.carrier: amxpe`)
- **Bootloader:** `MBM-2.1-lima_32_retail-272f3de8e-211028` (Desbloqueado: `flashing_unlocked`)
- **Unlock Key de Motorola:** ver `MOTOROLA_UNLOCK_KEY` en `.env` (no incluido en el repo)
- **Serial:** ver `DEVICE_SERIAL` en `.env` (no incluido en el repo)
- **SoC:** MediaTek Helio P70M (`MT6771V/WL`, 8 núcleos)
- **RAM / Almacenamiento:** 2 GB RAM / 32 GB eMMC
- **Firmware stock:** Android 10 `QMDS30.47-34-5` (parche `2021-10-01`, kernel `4.14.141+ armv7l`)
- **Project Treble:** Sí (`VNDK 29`, particiones **A/B**, sin particiones dinámicas)
- **Tamaño de `system_a`:** `0xa6000000` (~2.59 GiB)
- **Arquitectura GSI requerida (confirmada con Treble Info):** **`system-arm32_binder64-ab.img.xz`** (`a64`, **NO** `arm64`, **NO** `arm` puro)

## Por qué funcionó la restauración stock
1. El `vbmeta.img` vacío (`flags=3`, sin descriptores) rompió incluso el Recovery Mode porque Motorola exige los descriptores reales (`Rollback Index: 19`, `HAB_META: lima_50`, `oem`, `boot`, `dtbo`, `vendor`).
2. Al restaurar todas las particiones stock (`system_a`, `vendor_a`, `boot_a`, `dtb_a`, `dtbo_a`, `oem_a`) y verificar sus MD5 contra `flashfile.xml`, seguía apareciendo `dm-verity corrupted` y `slot-retry-count:_a` estaba en `0`.
3. La solución exacta que hizo arrancar el equipo fue:
   ```bash
   fastboot --disable-verity --disable-verification flash vbmeta_a stock_restore/vbmeta.img
   fastboot set_active a
   fastboot erase userdata
   fastboot erase metadata
   fastboot oem fb_mode_clear
   fastboot reboot
   ```
4. Script automático guardado en [restore_stock.sh](restore_stock.sh).

## Qué NO es compatible con este equipo
- **`HotaruOs Pro.zip` (One Macro):** es `arm64-v8a` (64 bits), `system.img` de 3.01 GiB (excede `system_a` de 2.59 GiB) y `Rollback Index: 18`.
- **`mototek/recovery_motorola_lima`:** solo código fuente abandonado (2021), compilado para `arm64` (One Macro).
- **ROMs de Moto G8 normal / Power / Plus (`rav` / `sofia` / `doha`):** usan Qualcomm Snapdragon 64 bits.
