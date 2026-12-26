export interface ServiceStatus {
  id: string;
  name: string;
  process: string;
  port: number;
  portOpen: boolean | null;
  exposure: string;
  url: string | null;
  description: string;
  running: boolean;
  pid: number | null;
  rssKb: number;
}

export interface PhoneMetrics {
  timestamp: number;
  hostname: string;
  kernel: string;
  arch: string;
  alpine: string;
  uptimeSeconds: number;
  cpu: {
    percent: number;
    cores: number;
    load1: string;
    load5: string;
    load15: string;
    tempC: number | null;
  };
  memory: {
    totalKb: number;
    availableKb: number;
    usedKb: number;
    cachedKb: number;
    percent: number;
  };
  storage: {
    dataTotalKb: number;
    dataUsedKb: number;
    dataAvailKb: number;
    dataPercent: number;
    alpineMb: number;
  };
  battery: {
    capacity: number;
    status: string;
    health: string;
    tempC: number | null;
    voltageV: number | null;
    currentMa: number | null;
  };
  network: {
    wifiIp: string | null;
    netbirdIp: string | null;
  };
  services: {
    sshd: boolean;
    httpd: boolean;
  };
  serviceList?: ServiceStatus[];
}

export async function fetchPhoneMetrics(): Promise<PhoneMetrics> {
  const res = await fetch(`/cgi-bin/metrics?t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as PhoneMetrics;
}

export function formatUptime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

export function formatMbFromKb(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(1)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}
