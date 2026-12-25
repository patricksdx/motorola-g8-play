# Registro de ROMs y pruebas — Motorola Moto G8 Play (`XT2015-2` / `lima_32_amx`)

> **Datos base del equipo:** MediaTek MT6771V/WL (Helio P70M), **2 GB RAM**, **32 GB eMMC**, `VNDK 29`, particiones **A/B** (`system_a` = `0xa6000000` ≈ **2.59 GiB**), kernel `4.14.141+ armv7l` (32 bits), Treble Info exige **`system-arm32_binder64-ab.img.xz` (`a64_bvN` / `a64_bvS`)**.

## ROMs / GSIs ya probadas o descartadas (NO repetir)

| # | ROM / Repo | Arquitectura | Resultado | Causa / Notas |
|---|---|---|---|---|
| 1 | `lineage-18.1-20240121-UNOFFICIAL-a64_bvS.img.xz` (Andy Yan) | `a64_bvS` (Android 11) | ❌ Se quedó en logo de Motorola | Primero dio `dm-verity corrupted` con `vbmeta` vacío. Con `vbmeta.img` stock deshabilitado + wipe de Recovery + `erase metadata` + `fb_mode_clear` siguió en el logo. *(Nota: en ese intento no se probó `fastboot set_active a`.)* |
| 2 | `lineage-18.1-20240121-UNOFFICIAL-a64_bvS-vndklite.img.xz` (Andy Yan) | `a64_bvS` vndklite (Android 11) | ❌ Se quedó en logo de Motorola | Flasheo `OKAY` + `erase userdata/metadata` + `fb_mode_clear`, pero no pasó del logo. *(Tampoco se ejecutó `fastboot set_active a`.)* |
| 3 | `system-squeak-arm32_binder64-ab-vanilla.img.xz` (Phhusson AOSP 12.1 `v416`) | `a64` vanilla (Android 12.1) | ❌ Bucle `Factory data reset` → `Start Up Failed` | Flasheada con `vbmeta.img` stock deshabilitado + `set_active a` + wipe. Llegó más lejos (pasó el logo), pero cayó en `Factory data reset` y tras resetear pasó a `Start Up Failed`. |
| 4 | `HotaruOs Pro.zip` (MediaFire) | `arm64-v8a` (64 bits) | 🚫 Descartada (no se flasheó) | Es para **Motorola One Macro** (`lima_retail`, 64 bits). `system.img` = **3.01 GiB** (excede `system_a` de 2.59 GiB) y `vbmeta.img` tiene `Rollback Index: 18` (el equipo tiene `19`). |
| 5 | `mototek/recovery_motorola_lima` (GitHub) | `arm64-v8a` (64 bits) | 🚫 Descartada | Solo código fuente TWRP sin releases/compilar (abandonado en 2021) y para One Macro (`TARGET_ARCH := arm64`). |
| 6 | Reddit `1lx108n` — SuperiorOS Android 12 | `arm64` (Qualcomm) | 🚫 Descartada | Es para **Moto G8 normal** (`rav`, Snapdragon 665), incompatible con `lima_32` (MediaTek). |
| 7 | `vbmeta_disabled.img` vacío (4 KB, `avbtool --flags 3`) | AVB vacío | 🚫 No usar nunca | Rompe incluso el Recovery Mode porque Motorola exige los descriptores reales (`Rollback Index: 19`, `HAB_META: lima_50`, `oem`, `boot`, `dtbo`, `vendor`). |
| 8 | `lineage-18.1-20240121-UNOFFICIAL-arm_bvS.img.xz` | `arm` (32 bits puro) | 🚫 Eliminada sin flashear | Treble Info confirmó **`arm32_binder64` (`a64`)**, no `arm` puro. |
| 9 | `PixelExperience_Plus_arm32_binder64-ab-11.0-20211011` (`v313-plus`) | `a64` (Android 11) | 🚫 No cabe en `system_a` | Descomprimida real: **`2,832,650,240` bytes** (`2.64 GiB`) > `system_a` (`2.59 GiB`). Excede por `45.4 MiB`. |
| 10 | `PixelExperience_arm32_binder64-ab-slim-12.0-20220208` (`v401`) | `a64` (Android 12) | ❌ Bucle de arranque | Sí cabe (`2.3 GiB`), flasheo `OKAY` con `vbmeta` stock deshabilitado + `set_active a`, pero cae en bucle como `squeak v416` (incompatibilidad del vendor Android 10 `VNDK 29` con Android 12+). |
| 11 | `OctaviOS-v2.9-a64_bgN-20210918-Official` | `a64_bgN` (Android 11) | ❌ Bucle de arranque | Cabe (`2.13 GiB`), flasheo `OKAY` con `vbmeta` stock deshabilitado + `set_active a` + wipe, pero se queda en bucle al arrancar. |
| 12 | `Havoc-OS-v3.12-20201230-Official-GApps-a64-ab` | `a64-ab` (Android 10) | ❌ Bucle de arranque | Cabe (`2.17 GiB`), flasheo `OKAY` con `vbmeta` stock deshabilitado + `set_active a` + wipe, pero se queda en bucle. |
| 13 | `Havoc-OS-v6.0-20230907-daisy-Official-GApps.zip` | Xiaomi Mi A2 Lite (`daisy`) | 🚫 Descartada (no se flasheó) | SourceForge redirigió al último archivo general en vez de la carpeta `a64-ab`. |
| 14 | `crdrom-v316-220330-a64-bgZ.img.xz` (crDroid 11 `v316`) | `a64-bgZ` (Android 11) | ❌ Bucle de arranque | Cabe (`2.05 GiB`), flasheo `OKAY` con `vbmeta` stock deshabilitado + `set_active a` + wipe, pero se queda en bucle al arrancar. |

## Lo que SÍ funciona
* **Phhusson AOSP 11 (`roar` `v313` — `system-roar-arm32_binder64-ab-gapps.img.xz`)** ✅ **GANADORA — TODO FUNCIONA (INCL. RECENTS)**
  * **1.65 GiB** descomprimida (cabe de sobra en `system_a` de 2.59 GiB), Android 11 puro + Play Store oficial completa + **`Launcher3QuickStep`** (botón de apps recientes funcionando).
  * Ideal combinarla con **Lawnchair** para estética Google Pixel ligera.
  * Flasheada con: `vbmeta_a` stock (`--disable-verity --disable-verification`) + `fastboot set_active a` + `erase userdata` + `erase metadata` + `fb_mode_clear`.
* **Phhusson AOSP 11 (`roar` `v313` — `system-roar-arm32_binder64-ab-gogapps.img.xz`)** ⚠️ **Arranca, pero SIN botón Recientes**
  * Trae **`Launcher3Go.apk`** (recortado sin `Quickstep` ni `com.android.quickstep.RecentsActivity`), por lo que el botón cuadrado de apps abiertas no responde.
* **Phhusson AOSP 11 (`roar` `v313` — `system-roar-arm32_binder64-ab-vanilla.img.xz`)** ✅ **FUNCIONÓ Y ARRANCA**
  * Solo **968 MB** descomprimida, Android 11 puro sin GApps.
* **Phhusson AOSP 10 (`quack` `v222` — `system-quack-arm32_binder64-ab-vanilla.img.xz`)** ✅ **FUNCIONÓ Y ARRANCA**
  * Coincide exactamente con `VNDK 29`, muy ligera (**1,016 MB** descomprimida, sin GApps), ideal para **2 GB de RAM**.
* **Android 10 Stock (`XT2015-2_LIMA_32_AMX_10_QMDS30.47-34-5`)** restaurado con [restore_stock.sh](restore_stock.sh):
  * Usa el **`vbmeta.img` stock original** flasheado con `--disable-verity --disable-verification`.
  * Ejecuta **`fastboot set_active a`** (reinicia `slot-retry-count:_a`).
  * Restaura `oem_a`, `boot_a`, `dtb_a`, `dtbo_a`, `vendor_a` y `system_a` (chunks `0..8`).
  * Borra `userdata`, `metadata` y ejecuta `fastboot oem fb_mode_clear`.
  * **Nota:** si al encender aparece *«Your device is corrupted»*, pulsar **Encendido** una vez.

## Candidatas nuevas pendientes de probar (NO probadas aún)
* **Phhusson AOSP 11 (`roar` `v313` con GApps)** — si se necesita Play Store oficial (`system-roar-arm32_binder64-ab-gapps.img.xz`, consume más RAM).
* **ArrowOS 13.0 (`a64_bvN`)** — SourceForge `gsi-projects` (espejo lento ~200 KB/s).
* **crDroid 9.0 (`a64_bvN`)** — SourceForge `gsi-projects`.
* **LineageOS 19.1 (`a64_bvN`, sin root)** — Andy Yan SourceForge (`/lineage-19.x/`).
