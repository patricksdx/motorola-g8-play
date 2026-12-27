import { apiFetch } from "@/lib/api";
import type { ServiceStatus } from "./services";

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

interface RawApiMetrics {
  timestamp: string;
  hostname: string;
  arch: string;
  kernel: string;
  uptimeSec: number;
  cpu: {
    percent: number;
    cores: number;
    load1: number;
    load5: number;
    load15: number;
    tempC: number | null;
  };
  memory: {
    totalKb: number;
    usedKb: number;
    availKb: number;
    cachedKb: number;
    percent: number;
  };
  storage: {
    totalKb: number;
    usedKb: number;
    availKb: number;
    percent: number;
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
  services: Array<Omit<ServiceStatus, "url"> & { url: string }>;
}

export async function fetchPhoneMetrics(): Promise<PhoneMetrics> {
  const raw = await apiFetch<RawApiMetrics>(`/api/metrics?t=${Date.now()}`);
  const serviceList: ServiceStatus[] = (raw.services ?? []).map((s) => ({
    ...s,
    url: s.url ? s.url : null,
  }));
  return {
    timestamp: Math.floor(new Date(raw.timestamp).getTime() / 1000) || Date.now(),
    hostname: raw.hostname,
    kernel: raw.kernel,
    arch: raw.arch,
    alpine: "3.25",
    uptimeSeconds: raw.uptimeSec,
    cpu: {
      percent: raw.cpu.percent,
      cores: raw.cpu.cores,
      load1: raw.cpu.load1.toFixed(2),
      load5: raw.cpu.load5.toFixed(2),
      load15: raw.cpu.load15.toFixed(2),
      tempC: raw.cpu.tempC,
    },
    memory: {
      totalKb: raw.memory.totalKb,
      availableKb: raw.memory.availKb,
      usedKb: raw.memory.usedKb,
      cachedKb: raw.memory.cachedKb,
      percent: raw.memory.percent,
    },
    storage: {
      dataTotalKb: raw.storage.totalKb,
      dataUsedKb: raw.storage.usedKb,
      dataAvailKb: raw.storage.availKb,
      dataPercent: raw.storage.percent,
      alpineMb: 0,
    },
    battery: raw.battery,
    network: raw.network,
    services: {
      sshd: serviceList.some((s) => s.id === "sshd" && s.running),
      httpd: serviceList.some((s) => s.id === "httpd" && s.running),
    },
    serviceList,
  };
}
