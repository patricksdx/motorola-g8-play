#!/system/bin/sh
ROOT="/data/local/alpine"
PATH_ENV="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
SELF="$0"

do_mount() {
  mkdir -p "$ROOT/proc" "$ROOT/sys" "$ROOT/dev" "$ROOT/dev/pts" "$ROOT/dev/shm" "$ROOT/tmp" "$ROOT/run"
  chmod 1777 "$ROOT/tmp"
  mountpoint -q "$ROOT/proc"    || mount -t proc proc "$ROOT/proc"
  mountpoint -q "$ROOT/sys"     || mount -t sysfs sysfs "$ROOT/sys"
  mountpoint -q "$ROOT/dev"     || mount -o bind /dev "$ROOT/dev"
  mountpoint -q "$ROOT/dev/pts" || mount -o bind /dev/pts "$ROOT/dev/pts"
  if [ ! -f "$ROOT/etc/resolv.conf" ] || ! grep -q "nameserver" "$ROOT/etc/resolv.conf" 2>/dev/null; then
    printf "nameserver 1.1.1.1\nnameserver 8.8.8.8\n" > "$ROOT/etc/resolv.conf"
  fi
  if [ ! -f "$ROOT/etc/hosts" ]; then
    printf "127.0.0.1 localhost\n::1 localhost\n" > "$ROOT/etc/hosts"
  fi
}

do_umount() {
  umount "$ROOT/dev/pts" 2>/dev/null || true
  umount "$ROOT/dev"     2>/dev/null || true
  umount "$ROOT/sys"     2>/dev/null || true
  umount "$ROOT/proc"    2>/dev/null || true
}

do_exec() {
  do_mount
  if [ "$#" -eq 0 ]; then
    exec chroot "$ROOT" /usr/bin/env -i HOME=/root TERM="${TERM:-xterm-256color}" PATH="$PATH_ENV" /bin/sh -l
  else
    exec chroot "$ROOT" /usr/bin/env -i HOME=/root TERM="${TERM:-xterm-256color}" PATH="$PATH_ENV" "$@"
  fi
}

case "${1:-shell}" in
  mount)
    do_mount
    echo "Alpine montado en $ROOT"
    ;;
  umount|unmount)
    do_umount
    echo "Alpine desmontado"
    ;;
  start-ssh)
    do_mount
    chroot "$ROOT" /usr/bin/env -i HOME=/root PATH="$PATH_ENV" /bin/sh -c \
      'mkdir -p /run/sshd && [ -f /etc/ssh/ssh_host_ed25519_key ] || ssh-keygen -A; pgrep -x sshd >/dev/null || /usr/sbin/sshd -p 2222'
    echo "sshd activo en puerto 2222"
    ;;
  stop-ssh)
    pkill -x sshd 2>/dev/null || true
    echo "sshd detenido"
    ;;
  start-web)
    do_mount
    chroot "$ROOT" /usr/bin/env -i HOME=/root PATH="$PATH_ENV" /bin/sh -c \
      'if ! pgrep -x node >/dev/null; then
         mkdir -p /opt/edge-panel/data /var/log
         cd /opt/edge-panel
         nohup /usr/bin/node --max-old-space-size=64 /opt/edge-panel/index.js >/var/log/edge-panel.log 2>&1 </dev/null &
       fi'
    echo "web + API (Hono + Better Auth) activa en puerto 3000"
    ;;
  stop-web)
    for p in $(ps -o pid,args | grep '[/]opt/edge-panel/index.js' | awk '{print $1}'); do
      kill "$p" 2>/dev/null || true
    done
    echo "web + API detenida"
    ;;
  start-tunnel)
    do_mount
    chroot "$ROOT" /usr/bin/env -i HOME=/root PATH="$PATH_ENV" /bin/sh -c \
      'if ! pgrep -x cloudflared >/dev/null; then
         TOKEN="$(cat /etc/cloudflared/token)"
         nohup /usr/local/bin/cloudflared tunnel --no-autoupdate --edge-ip-version 4 --protocol http2 run --token "$TOKEN" >/var/log/cloudflared.log 2>&1 </dev/null &
       fi'
    echo "cloudflared iniciado (log: /data/local/alpine/var/log/cloudflared.log)"
    ;;
  stop-tunnel)
    pkill -x cloudflared 2>/dev/null || true
    echo "cloudflared detenido"
    ;;
  start-pb)
    do_mount
    chroot "$ROOT" /usr/bin/env -i HOME=/root PATH="$PATH_ENV" /bin/sh -c \
      'if ! pgrep -x pocketbase >/dev/null; then
         mkdir -p /opt/pocketbase/pb_data /var/log
         nohup /opt/pocketbase/pocketbase serve --http=0.0.0.0:8090 --dir=/opt/pocketbase/pb_data >/var/log/pocketbase.log 2>&1 </dev/null &
       fi'
    echo "pocketbase iniciado en puerto 8090 (log: /data/local/alpine/var/log/pocketbase.log)"
    ;;
  stop-pb)
    pkill -x pocketbase 2>/dev/null || true
    echo "pocketbase detenido"
    ;;
  start-all)
    sh "$SELF" start-ssh
    sh "$SELF" start-web
    sh "$SELF" start-tunnel
    sh "$SELF" start-pb
    ;;
  stop-all)
    sh "$SELF" stop-pb
    sh "$SELF" stop-tunnel
    sh "$SELF" stop-web
    sh "$SELF" stop-ssh
    ;;
  exec)
    shift
    do_exec "$@"
    ;;
  shell|enter)
    do_exec
    ;;
  *)
    echo "Uso: sh /data/local/alpine.sh {mount|umount|shell|exec <cmd>|start-ssh|stop-ssh|start-web|stop-web|start-tunnel|stop-tunnel|start-pb|stop-pb|start-all|stop-all}"
    exit 1
    ;;
esac
