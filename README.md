# Motorola Moto G8 Play (`XT2015-2` / `lima_32_amx`)

Documentación, registro de pruebas y script de rescate para instalar una ROM ligera en el **Motorola Moto G8 Play** (`MT6771V/WL` Helio P70M, **2 GB RAM**, **32 GB eMMC**, `VNDK 29`, particiones **A/B**).

> **Importante:** Este repositorio **no** incluye archivos `.img`, `.img.xz` ni `.zip` de firmware porque superan el límite de 100 MB de GitHub (están ignorados en [`.gitignore`](.gitignore)).

---

## Resultado final (ROM ganadora)

| Campo | Valor |
|---|---|
| **ROM instalada** | **Phhusson AOSP 11 (`roar` `v313` — `gapps`)** |
| **Archivo** | `system-roar-arm32_binder64-ab-gapps.img.xz` |
| **Arquitectura requerida** | `arm32_binder64` (`a64`, confirmada con *Treble Info*) |
| **Tamaño real descomprimida** | `1.65 GiB` (partición `system_a` = `2.59 GiB`) |
| **Play Store / Recientes** | ✅ Play Store oficial + botón Recientes funcionando |
| **Espacio libre en `/data`** | `~20 GB` libres (de `22 GB` útiles) |
| **Animaciones** | `0.5x` (`window`, `transition`, `animator`) |

### Receta de flasheo que SÍ funciona en `lima_32`
```bash
fastboot oem fb_mode_set
fastboot --disable-verity --disable-verification flash vbmeta_a stock_restore/vbmeta.img
fastboot flash system_a system-roar-arm32_binder64-ab-gapps.img
fastboot set_active a
fastboot erase userdata
fastboot erase metadata
fastboot oem fb_mode_clear
fastboot reboot
```

> **Notas clave:**
> * **Nunca** uses un `vbmeta.img` vacío: rompe incluso el Recovery Mode. Usa siempre el **`vbmeta.img` stock original** con `--disable-verity --disable-verification`.
> * **`fastboot set_active a`** es obligatorio para reiniciar `slot-retry-count:_a`.
> * Si al encender aparece *«Your device is corrupted»*, pulsa el botón de **Encendido** una vez.

---

## Contenido del repositorio

* [`restore_stock.sh`](restore_stock.sh) — restaura en un solo comando el Android 10 original (`QMDS30.47-34-5`) usando las particiones de `stock_restore/`.
* [`PRUEBAS_ROMS.md`](PRUEBAS_ROMS.md) — registro completo de las 14 ROMs/repos probados o descartados (para no repetir pruebas).
* [`NOTAS.md`](NOTAS.md) — ficha técnica real del equipo y hallazgos clave.

---

## Cómo hacer la copia del firmware stock usando una IA

Antes de desbloquear el bootloader o flashear cualquier GSI, **consigue siempre el firmware original exacto** de tu equipo. Puedes hacerlo con un asistente de IA con acceso a terminal (`adb` / `fastboot` / `curl`) siguiendo estos pasos:

### 1. Identificar la compilación exacta del teléfono
Conecta el teléfono con **Depuración USB** activada y pídele a la IA que lea sus propiedades reales (sin adivinar el modelo por `lsusb`):

```text
Prompt sugerido:
"Conecta por adb a mi teléfono y dime exactamente: modelo, SKU, codename,
ro.carrier, ro.build.display.id, ro.build.fingerprint, ro.vndk.version,
arquitectura ABI, tamaño de system_a y si el bootloader está bloqueado."
```

### 2. Buscar y descargar el firmware stock exacto
Con los valores reales (`XT2015-2`, `lima_32_amx`, `QMDS30.47-34-5`), pídele a la IA que busque la copia oficial en el archivo de mirrors (por ejemplo `mirrors-obs-2.lolinet.com` para modelos Motorola antiguos):

```text
Prompt sugerido:
"Busca en los mirrors oficiales de Lolinet (incluyendo _obsoleted / mirrors-obs-2)
el firmware stock exacto para mi modelo [SKU] y compilación [BUILD_ID],
descárgalo en esta carpeta y verifica el MD5 de cada archivo contra flashfile.xml."
```

### 3. Extraer solo las particiones seguras para rescate
Para no arriesgar un brick duro, **no** flashees `preloader`, `gpt` ni `nvdata` si solo quieres restaurar el sistema. Pídele a la IA que extraiga únicamente:
* `vbmeta.img`
* `oem.img`
* `boot.img`
* `dtb.img`
* `dtbo.img`
* `vendor.img`
* `system.img_sparsechunk.*` (todos en orden)
* `flashfile.xml` (para verificar los hashes **MD5**)

### 4. Guardar un script automático de restauración
Pídele a la IA que genere un script (`restore_stock.sh`) que verifique el MD5 y restaure esas particiones por `fastboot`, incluyendo `fastboot set_active a`, `fastboot erase userdata`, `fastboot erase metadata` y `fastboot oem fb_mode_clear`.

### 5. Descargar las ROMs siempre a partir de *Treble Info*
Antes de probar cualquier GSI, instala **Treble Info** en el teléfono para confirmar la arquitectura exacta (`arm`, `arm32_binder64` / `a64`, o `arm64`) y compárala contra el tamaño real en bytes de tu partición `system_a`.

---

## Restaurar Android 10 stock

1. Pon el teléfono en **Fastboot Mode** (**Bajar Volumen + Encendido**) y conéctalo por USB.
2. Asegúrate de tener las particiones originales extraídas en `stock_restore/`.
3. Ejecuta:
   ```bash
   bash restore_stock.sh
   ```

---

## Advertencias
* **Desbloquear el bootloader** y cambiar `system_a` **borra todos los datos**.
* No vuelvas a bloquear el bootloader (`fastboot oem lock`) mientras tengas una GSI instalada o `dm-verity` deshabilitado.
* Antes de subir tus propias notas a un repositorio público, **revisa y oculta tu número de serie, IMEI y clave de desbloqueo de Motorola**.
