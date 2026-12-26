#!/bin/sh
printf "Content-Type: application/json; charset=utf-8\r\n"
printf "Cache-Control: no-store\r\n"
printf "Access-Control-Allow-Origin: *\r\n\r\n"

# CPU usage delta (0.2s sample)
read -r _ u1 n1 s1 i1 w1 q1 sq1 _ < /proc/stat
t1=$((u1 + n1 + s1 + i1 + w1 + q1 + sq1))
id1=$((i1 + w1))
sleep 0.2
read -r _ u2 n2 s2 i2 w2 q2 sq2 _ < /proc/stat
t2=$((u2 + n2 + s2 + i2 + w2 + q2 + sq2))
id2=$((i2 + w2))
dt=$((t2 - t1))
di=$((id2 - id1))
if [ "$dt" -gt 0 ]; then
  cpu_pct=$(awk "BEGIN {printf \"%.1f\", (($dt - $di) * 100.0) / $dt}")
else
  cpu_pct="0.0"
fi
cores=$(grep -c '^processor' /proc/cpuinfo 2>/dev/null || echo 1)
read -r load1 load5 load15 _ < /proc/loadavg

# CPU temp
cpu_temp="null"
for z in /sys/class/thermal/thermal_zone*/temp; do
  if [ -r "$z" ]; then
    tv=$(cat "$z" 2>/dev/null)
    if [ -n "$tv" ] && [ "$tv" -gt 10000 ] && [ "$tv" -lt 110000 ] 2>/dev/null; then
      cpu_temp=$(awk "BEGIN {printf \"%.1f\", $tv / 1000.0}")
      break
    fi
  fi
done

# Memory
mem_total=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)
mem_avail=$(awk '/^MemAvailable:/ {print $2}' /proc/meminfo)
mem_cached=$(awk '/^Cached:/ {print $2}' /proc/meminfo)
mem_used=$((mem_total - mem_avail))
mem_pct=$(awk "BEGIN {printf \"%.1f\", ($mem_used * 100.0) / $mem_total}")

# Storage
df_line=$(df -Pk / 2>/dev/null | awk 'NR==2 {print $2, $3, $4, $5}' | tr -d '%')
d_total=$(echo "$df_line" | awk '{print $1}')
d_used=$(echo "$df_line" | awk '{print $2}')
d_avail=$(echo "$df_line" | awk '{print $3}')
d_pct=$(echo "$df_line" | awk '{print $4}')
case "$d_total" in
  ''|*[!0-9]*)
    bs=$(stat -f -c '%S' / 2>/dev/null || echo 4096)
    bt=$(stat -f -c '%b' / 2>/dev/null || echo 0)
    bf=$(stat -f -c '%f' / 2>/dev/null || echo 0)
    ba=$(stat -f -c '%a' / 2>/dev/null || echo 0)
    d_total=$((bt * bs / 1024))
    d_avail=$((ba * bs / 1024))
    d_used=$(((bt - bf) * bs / 1024))
    if [ "$d_total" -gt 0 ]; then
      d_pct=$((d_used * 100 / d_total))
    else
      d_pct=0
    fi
    ;;
esac
alpine_mb=$(du -sm -x / 2>/dev/null | awk '{print $1}')
[ -z "$alpine_mb" ] && alpine_mb=0

# Uptime
uptime_s=$(awk '{print int($1)}' /proc/uptime)

# Battery
bat_cap=$(cat /sys/class/power_supply/battery/capacity 2>/dev/null || echo 0)
bat_status=$(cat /sys/class/power_supply/battery/status 2>/dev/null || echo "Unknown")
bat_health=$(cat /sys/class/power_supply/battery/health 2>/dev/null || echo "Unknown")
bat_temp_raw=$(cat /sys/class/power_supply/battery/temp 2>/dev/null)
bat_volt_raw=$(cat /sys/class/power_supply/battery/voltage_now 2>/dev/null)
bat_curr_raw=$(cat /sys/class/power_supply/battery/current_now 2>/dev/null)
bat_temp="null"
bat_volt="null"
bat_curr="null"
[ -n "$bat_temp_raw" ] && bat_temp=$(awk "BEGIN {printf \"%.1f\", $bat_temp_raw / 10.0}")
[ -n "$bat_volt_raw" ] && bat_volt=$(awk "BEGIN {printf \"%.2f\", $bat_volt_raw / 1000000.0}")
[ -n "$bat_curr_raw" ] && bat_curr=$(awk "BEGIN {printf \"%.0f\", $bat_curr_raw / 1000.0}")

# Network (auto-detect LAN/Wi-Fi and VPN/tunnel interfaces)
wifi_ip=$(ip -4 -o addr show 2>/dev/null | awk '$2 ~ /^(wlan|eth|enp)/ {split($4,a,"/"); print a[1]; exit}')
nb_ip=$(ip -4 -o addr show 2>/dev/null | awk '$2 ~ /^(tun|wg|tailscale|wt)/ {split($4,a,"/"); print a[1]; exit}')
[ -n "$wifi_ip" ] && wifi_json="\"$wifi_ip\"" || wifi_json="null"
[ -n "$nb_ip" ] && nb_json="\"$nb_ip\"" || nb_json="null"

is_port_open() {
  p="$1"
  [ -z "$p" ] || [ "$p" -eq 0 ] 2>/dev/null && echo "null" && return
  hex=$(printf "%04X" "$p")
  if awk -v h=":$hex" '$4 == "0A" && $2 ~ h"$" {found=1} END {exit !found}' /proc/net/tcp /proc/net/tcp6 2>/dev/null; then
    echo "true"
  else
    echo "false"
  fi
}

services_json="["
first=1
if [ -r /etc/services.conf ]; then
  while IFS='|' read -r sid sname sproc sport sexp surl sdesc; do
    case "$sid" in
      ''|'#'*) continue ;;
    esac
    pids=$(pgrep -x "$sproc" 2>/dev/null)
    if [ -n "$pids" ]; then
      s_run="true"
      first_pid=$(echo "$pids" | head -n1)
      rss_kb=0
      for pid in $pids; do
        r=$(awk '/^VmRSS:/ {print $2}' "/proc/$pid/status" 2>/dev/null || echo 0)
        rss_kb=$((rss_kb + ${r:-0}))
      done
    else
      s_run="false"
      first_pid="null"
      rss_kb=0
    fi
    p_open=$(is_port_open "$sport")
    [ -n "$surl" ] && surl_json="\"$surl\"" || surl_json="null"
    [ "$first" -eq 1 ] && first=0 || services_json="$services_json,"
    services_json="${services_json}{\"id\":\"$sid\",\"name\":\"$sname\",\"process\":\"$sproc\",\"port\":${sport:-0},\"portOpen\":$p_open,\"exposure\":\"$sexp\",\"url\":$surl_json,\"description\":\"$sdesc\",\"running\":$s_run,\"pid\":$first_pid,\"rssKb\":$rss_kb}"
  done < /etc/services.conf
fi
services_json="${services_json}]"

pgrep -x sshd >/dev/null 2>&1 && sshd_ok=true || sshd_ok=false
pgrep -x httpd >/dev/null 2>&1 && httpd_ok=true || httpd_ok=false

host_name=$(hostname 2>/dev/null || echo "edge-node")
kern_ver=$(uname -r)
arch_name=$(uname -m)
alp_ver=$(cat /etc/alpine-release 2>/dev/null || echo "unknown")
now_ms=$(date +%s)000

cat <<JSON
{
  "timestamp": $now_ms,
  "hostname": "$host_name",
  "kernel": "$kern_ver",
  "arch": "$arch_name",
  "alpine": "$alp_ver",
  "uptimeSeconds": $uptime_s,
  "cpu": {
    "percent": $cpu_pct,
    "cores": $cores,
    "load1": "$load1",
    "load5": "$load5",
    "load15": "$load15",
    "tempC": $cpu_temp
  },
  "memory": {
    "totalKb": $mem_total,
    "availableKb": $mem_avail,
    "usedKb": $mem_used,
    "cachedKb": $mem_cached,
    "percent": $mem_pct
  },
  "storage": {
    "dataTotalKb": ${d_total:-0},
    "dataUsedKb": ${d_used:-0},
    "dataAvailKb": ${d_avail:-0},
    "dataPercent": ${d_pct:-0},
    "alpineMb": ${alpine_mb:-0}
  },
  "battery": {
    "capacity": ${bat_cap:-0},
    "status": "$bat_status",
    "health": "$bat_health",
    "tempC": $bat_temp,
    "voltageV": $bat_volt,
    "currentMa": $bat_curr
  },
  "network": {
    "wifiIp": $wifi_json,
    "netbirdIp": $nb_json
  },
  "services": {
    "sshd": $sshd_ok,
    "httpd": $httpd_ok
  },
  "serviceList": $services_json
}
JSON
EOF