# Motorola Moto G8 Play (`XT2015-2` / `lima_32_amx`)

Documentación, registro de pruebas, script de rescate y stack de servidor ultraligero (**Alpine Linux `chroot` + Dashboard TanStack Router + Cloudflare Tunnel + PocketBase**) para el **Motorola Moto G8 Play** (`MT6771V/WL` Helio P70M, **2 GB RAM**, **32 GB eMMC**, `VNDK 29`, particiones **A/B**).

> **Importante:** Este repositorio **no** incluye archivos `.img`, `.img.xz`, `.zip` de firmware, tokens ni contraseñas (están ignorados en [`.gitignore`](.gitignore)).

---

## Estructura del repositorio

* [`restore_stock.sh`](restore_stock.sh) — restaura en un solo comando el Android 10 original (`QMDS30.47-34-5`) usando las particiones de `stock_restore/`.
* [`PRUEBAS_ROMS.md`](PRUEBAS_ROMS.md) — registro completo de las 14 ROMs/repos probados o descartados (para no repetir pruebas).
* [`NOTAS.md`](NOTAS.md) — ficha técnica real del equipo y hallazgos clave.
* [`server/alpine.sh`](server/alpine.sh) — script genérico para gestionar Alpine Linux `chroot` (`ssh`, `web`, `cloudflared`, `pocketbase`).
* [`server/metrics.cgi`](server/metrics.cgi) — endpoint JSON nativo (`/cgi-bin/metrics`) que lee CPU, RAM, disco, batería, temperaturas y el estado de cada servicio.
* [`server/services.conf.example`](server/services.conf.example) — plantilla declarativa para monitorear servicios sin recompilar la web.
* [`dashboard-web/`](dashboard-web/) — panel web **PWA** con **React 19 + TanStack Router + Tailwind CSS v4 + TypeScript + Vite + Bun** (estilo Cloudflare Dashboard).

---

## Resultado de ROM (GSI ganadora)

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

## Servidor ultraligero en Alpine Linux `chroot`

El kernel de fábrica (`4.14.141+`, `armv7l`) no incluye `CONFIG_NAMESPACES`, `CONFIG_VETH` ni `CONFIG_CGROUP_DEVICE`, por lo que **Docker nativo (`dockerd`) no funciona**. La alternativa de menor consumo aprovechando el `root` de la ROM es **Alpine Linux `armv7` en `chroot` nativo** (0% virtualización, rendimiento nativo).

### 1. Instalar Alpine Linux + servicios base
1. Descarga `alpine-minirootfs-*-armv7.tar.gz` desde [alpinelinux.org](https://alpinelinux.org/downloads/) y extráelo en `/data/local/alpine`.
2. Copia [`server/alpine.sh`](server/alpine.sh) a `/data/local/alpine.sh` (`chmod 755`).
3. Instala `openssh`, `curl` y `busybox-extras` dentro del `chroot`:
   ```bash
   sh /data/local/alpine.sh exec apk add --no-cache openssh curl busybox-extras
   ```
4. Configura una contraseña de `root` (o preferiblemente llave SSH `ed25519`):
   ```bash
   sh /data/local/alpine.sh exec passwd
   sh /data/local/alpine.sh start-ssh
   ```

### 2. Panel web PWA (`dashboard-web/`) + API `/cgi-bin/metrics`
* **Secciones (subrutas con TanStack Router):**
  * `/` — **Vista general** (CPU, RAM, Batería con sparklines, resumen de servicios, IPs y estado del host)
  * `/compute` — **Cómputo** (gráficas + tabla de estadísticas en tiempo real)
  * `/services` *(?q=)* — **Servicios** (estado `Activo`/`Desactivado`, puerto abierto/cerrado y RAM en tiempo real)
  * `/services/$serviceId` — **Detalle del servicio** (PID, proceso, puerto y gráfica RSS)
  * `/network` — **Red y túnel** (interfaces y especificaciones del host)
* **Compilar y desplegar:**
  ```bash
  cd dashboard-web
  bun install && bun run build
  tar -C dist -cf - . | ssh -p 2222 root@<IP_LOCAL> 'rm -rf /srv/www/assets /srv/www/index.html && tar -xf - -C /srv/www'
  ```
* **Copiar la API y el registro de servicios:**
  * [`server/metrics.cgi`](server/metrics.cgi) → `/data/local/alpine/srv/www/cgi-bin/metrics` (`chmod 755`)
  * [`server/services.conf.example`](server/services.conf.example) → `/data/local/alpine/etc/services.conf`
  * Para monitorear un servicio nuevo sin recompilar la web, agrega una línea con formato:
    ```text
    id|Nombre|proceso|puerto|exposición|url|descripción
    ```

### 3. Cloudflare Tunnel (`cloudflared`) y PocketBase (opcionales)
* **`cloudflared`:** descarga `cloudflared-linux-arm` en `/data/local/alpine/usr/local/bin/cloudflared`, guarda tu token en `/data/local/alpine/etc/cloudflared/token` (`chmod 600`) y ejecuta `sh /data/local/alpine.sh start-tunnel`. El script usa `--edge-ip-version 4 --protocol http2` para evitar caídas en redes Wi-Fi sin IPv6.
  * En Cloudflare Zero Trust apunta tu ruta pública a **`http://localhost:3000`** (HTTP, sin `s`).
* **`PocketBase`:** descarga la release `linux_armv7` en `/data/local/alpine/opt/pocketbase/pocketbase` y ejecuta `sh /data/local/alpine.sh start-pb` (puerto `8090`, datos en `/opt/pocketbase/pb_data`).

---

## Cómo hacer la copia del firmware stock usando una IA

Antes de desbloquear el bootloader o flashear cualquier GSI, **consigue siempre el firmware original exacto** de tu equipo:

1. **Identificar la compilación exacta por `adb`:**
   ```text
   "Conecta por adb a mi teléfono y dime exactamente: modelo, SKU, codename,
   ro.carrier, ro.build.display.id, ro.build.fingerprint, ro.vndk.version,
   arquitectura ABI, tamaño de system_a y si el bootloader está bloqueado."
   ```
2. **Descargar el firmware stock exacto** (por ejemplo desde `mirrors-obs-2.lolinet.com` para modelos Motorola antiguos) y verificar los **MD5** contra `flashfile.xml`.
3. **Extraer solo particiones seguras** (`vbmeta.img`, `oem.img`, `boot.img`, `dtb.img`, `dtbo.img`, `vendor.img`, `system.img_sparsechunk.*`, `flashfile.xml`) — evita tocar `preloader`, `gpt` o `nvdata`.
4. **Guardar `restore_stock.sh`** para poder volver a fábrica en ~2 minutos.
5. **Confirmar arquitectura con *Treble Info*** antes de descargar cualquier GSI.

---

## Advertencias
* **Desbloquear el bootloader** y cambiar `system_a` **borra todos los datos**.
* No vuelvas a bloquear el bootloader (`fastboot oem lock`) mientras tengas una GSI instalada o `dm-verity` deshabilitado.
* Nunca subas `.env`, tokens de Cloudflare, seriales, IMEIs, claves de desbloqueo ni contraseñas SSH a un repositorio público.
