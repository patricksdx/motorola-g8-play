import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { config } from './config.js';

const execFileAsync = promisify(execFile);

export interface ServiceDefinition {
  id: string;
  name: string;
  process: string;
  port: number;
  exposure: string;
  url: string;
  description: string;
}

export interface ServiceStatus extends ServiceDefinition {
  running: boolean;
  pid: number | null;
  rssKb: number;
  portOpen: boolean | null;
}

const SERVICE_ACTION_MAP: Record<string, { start: string; stop: string }> = {
  sshd: { start: 'start-ssh', stop: 'stop-ssh' },
  httpd: { start: 'start-web', stop: 'stop-web' },
  cloudflared: { start: 'start-tunnel', stop: 'stop-tunnel' },
  pocketbase: { start: 'start-pb', stop: 'stop-pb' },
};

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,48}$/;

export function isValidServiceId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

export function readServiceDefinitions(): ServiceDefinition[] {
  if (!fs.existsSync(config.servicesConf)) return [];
  const raw = fs.readFileSync(config.servicesConf, 'utf8');
  const list: ServiceDefinition[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [id = '', name = '', proc = '', portStr = '0', exposure = '', url = '', description = ''] =
      trimmed.split('|');
    if (!id || !isValidServiceId(id)) continue;
    list.push({
      id,
      name: name || id,
      process: proc || id,
      port: Number(portStr) || 0,
      exposure,
      url,
      description,
    });
  }
  return list;
}

function readProcCpuSample(): { total: number; idle: number } | null {
  try {
    const line = fs.readFileSync('/proc/stat', 'utf8').split('\n')[0];
    const parts = line.trim().split(/\s+/).slice(1).map(Number);
    if (parts.length < 5) return null;
    const total = parts.slice(0, 8).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
    const idle = (parts[3] || 0) + (parts[4] || 0);
    return { total, idle };
  } catch {
    return null;
  }
}

async function sampleCpuPercent(): Promise<number> {
  const s1 = readProcCpuSample();
  if (!s1) return 0;
  await new Promise((resolve) => setTimeout(resolve, 200));
  const s2 = readProcCpuSample();
  if (!s2) return 0;
  const dt = s2.total - s1.total;
  const di = s2.idle - s1.idle;
  if (dt <= 0) return 0;
  return Number((((dt - di) * 100) / dt).toFixed(1));
}

function readCpuTemp(): number | null {
  try {
    const base = '/sys/class/thermal';
    if (!fs.existsSync(base)) return null;
    for (const entry of fs.readdirSync(base)) {
      if (!entry.startsWith('thermal_zone')) continue;
      const tempPath = path.join(base, entry, 'temp');
      if (!fs.existsSync(tempPath)) continue;
      const val = Number(fs.readFileSync(tempPath, 'utf8').trim());
      if (Number.isFinite(val) && val > 10000 && val < 110000) {
        return Number((val / 1000).toFixed(1));
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function readMemory(): {
  totalKb: number;
  usedKb: number;
  availKb: number;
  cachedKb: number;
  percent: number;
} {
  try {
    const content = fs.readFileSync('/proc/meminfo', 'utf8');
    const getVal = (key: string) => {
      const m = content.match(new RegExp(`^${key}:\\s+(\\d+)`, 'm'));
      return m ? Number(m[1]) : 0;
    };
    const totalKb = getVal('MemTotal');
    const availKb = getVal('MemAvailable');
    const cachedKb = getVal('Cached');
    const usedKb = Math.max(0, totalKb - availKb);
    const percent = totalKb > 0 ? Number(((usedKb * 100) / totalKb).toFixed(1)) : 0;
    return { totalKb, usedKb, availKb, cachedKb, percent };
  } catch {
    const totalKb = Math.round(os.totalmem() / 1024);
    const availKb = Math.round(os.freemem() / 1024);
    const usedKb = Math.max(0, totalKb - availKb);
    const percent = totalKb > 0 ? Number(((usedKb * 100) / totalKb).toFixed(1)) : 0;
    return { totalKb, usedKb, availKb, cachedKb: 0, percent };
  }
}

function readStorage(): {
  totalKb: number;
  usedKb: number;
  availKb: number;
  percent: number;
} {
  try {
    const stat = fs.statfsSync('/');
    const bs = Number(stat.bsize);
    const totalKb = Math.round((Number(stat.blocks) * bs) / 1024);
    const availKb = Math.round((Number(stat.bavail) * bs) / 1024);
    const usedKb = Math.max(0, totalKb - Math.round((Number(stat.bfree) * bs) / 1024));
    const percent = totalKb > 0 ? Math.round((usedKb * 100) / totalKb) : 0;
    return { totalKb, usedKb, availKb, percent };
  } catch {
    return { totalKb: 0, usedKb: 0, availKb: 0, percent: 0 };
  }
}

function readBattery() {
  const base = '/sys/class/power_supply/battery';
  const readStr = (file: string, fallback: string) => {
    try {
      return fs.readFileSync(path.join(base, file), 'utf8').trim();
    } catch {
      return fallback;
    }
  };
  const readNum = (file: string): number | null => {
    try {
      const n = Number(fs.readFileSync(path.join(base, file), 'utf8').trim());
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  };
  const tempRaw = readNum('temp');
  const voltRaw = readNum('voltage_now');
  const currRaw = readNum('current_now');
  return {
    capacity: Number(readStr('capacity', '0')) || 0,
    status: readStr('status', 'Unknown'),
    health: readStr('health', 'Unknown'),
    tempC: tempRaw !== null ? Number((tempRaw / 10).toFixed(1)) : null,
    voltageV: voltRaw !== null ? Number((voltRaw / 1_000_000).toFixed(2)) : null,
    currentMa: currRaw !== null ? Math.round(currRaw / 1000) : null,
  };
}

function detectNetworkIps(): { wifiIp: string | null; netbirdIp: string | null } {
  const ifaces = os.networkInterfaces();
  let wifiIp: string | null = null;
  let netbirdIp: string | null = null;
  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (!wifiIp && /^(wlan|eth|enp|wlp)/.test(name)) {
        wifiIp = addr.address;
      }
      if (!netbirdIp && /^(tun|wg|tailscale|wt)/.test(name)) {
        netbirdIp = addr.address;
      }
    }
  }
  return { wifiIp, netbirdIp };
}

function isPortListening(port: number): boolean | null {
  if (!port || port <= 0) return null;
  const hex = port.toString(16).toUpperCase().padStart(4, '0');
  for (const procFile of ['/proc/net/tcp', '/proc/net/tcp6']) {
    try {
      const lines = fs.readFileSync(procFile, 'utf8').split('\n').slice(1);
      for (const line of lines) {
        const cols = line.trim().split(/\s+/);
        if (cols.length >= 4 && cols[3] === '0A' && cols[1]?.endsWith(`:${hex}`)) {
          return true;
        }
      }
    } catch {
      // ignore
    }
  }
  return false;
}

function findProcessesByName(procName: string): { pids: number[]; rssKb: number } {
  const pids: number[] = [];
  let rssKb = 0;
  try {
    for (const entry of fs.readdirSync('/proc')) {
      if (!/^\d+$/.test(entry)) continue;
      try {
        const comm = fs.readFileSync(path.join('/proc', entry, 'comm'), 'utf8').trim();
        let matched = comm === procName || comm.startsWith(`${procName}-`);
        if (!matched) {
          const cmdline = fs.readFileSync(path.join('/proc', entry, 'cmdline'), 'utf8');
          const argv0 = cmdline.split('\0')[0] || '';
          if (argv0 && path.basename(argv0) === procName) {
            matched = true;
          }
        }
        if (!matched) continue;
        pids.push(Number(entry));
        const status = fs.readFileSync(path.join('/proc', entry, 'status'), 'utf8');
        const m = status.match(/^VmRSS:\s+(\d+)/m);
        if (m) rssKb += Number(m[1]);
      } catch {
        // process may have exited
      }
    }
  } catch {
    // ignore
  }
  return { pids, rssKb };
}

export function getServicesStatus(): ServiceStatus[] {
  return readServiceDefinitions().map((svc) => {
    const { pids, rssKb } = findProcessesByName(svc.process);
    return {
      ...svc,
      running: pids.length > 0,
      pid: pids[0] ?? null,
      rssKb,
      portOpen: isPortListening(svc.port),
    };
  });
}

export async function getSystemMetrics() {
  const cpuPercent = await sampleCpuPercent();
  const [load1, load5, load15] = os.loadavg();
  const mem = readMemory();
  const storage = readStorage();
  const battery = readBattery();
  const network = detectNetworkIps();
  const services = getServicesStatus();

  return {
    timestamp: new Date().toISOString(),
    hostname: os.hostname(),
    arch: os.arch(),
    kernel: os.release(),
    uptimeSec: Math.floor(os.uptime()),
    cpu: {
      percent: cpuPercent,
      cores: os.cpus().length,
      load1: Number(load1.toFixed(2)),
      load5: Number(load5.toFixed(2)),
      load15: Number(load15.toFixed(2)),
      tempC: readCpuTemp(),
    },
    memory: mem,
    storage,
    battery,
    network,
    services,
  };
}

export async function controlService(
  id: string,
  action: 'start' | 'stop' | 'restart',
): Promise<{ ok: boolean; message: string }> {
  if (!isValidServiceId(id)) {
    return { ok: false, message: 'ID de servicio inválido' };
  }
  const defs = readServiceDefinitions();
  if (!defs.some((s) => s.id === id)) {
    return { ok: false, message: `Servicio '${id}' no encontrado en ${config.servicesConf}` };
  }
  const mapping = SERVICE_ACTION_MAP[id];
  if (!mapping) {
    return {
      ok: false,
      message: `No hay comando de control registrado para '${id}'`,
    };
  }
  if (!config.alpineScript) {
    return {
      ok: false,
      message: 'ALPINE_SCRIPT no está configurado en el servidor',
    };
  }

  const runSubcommand = async (cmd: string) => {
    const parts = config.alpineScript.trim().split(/\s+/);
    const bin = parts[0];
    const args = [...parts.slice(1), cmd];
    await execFileAsync(bin, args, { timeout: 15000 });
  };

  if (action === 'restart') {
    await runSubcommand(mapping.stop);
    await new Promise((r) => setTimeout(r, 400));
    await runSubcommand(mapping.start);
  } else {
    await runSubcommand(mapping[action]);
  }
  return { ok: true, message: `Acción '${action}' ejecutada para '${id}'` };
}

export function readServiceLogs(id: string, lines = 100): { exists: boolean; content: string } {
  if (!isValidServiceId(id)) {
    return { exists: false, content: '' };
  }
  const capped = Math.max(10, Math.min(500, lines));
  const logPath = path.join(config.logsDir, `${id}.log`);
  if (!fs.existsSync(logPath)) {
    return { exists: false, content: '' };
  }
  const raw = fs.readFileSync(logPath, 'utf8');
  const tail = raw.split(/\r?\n/).slice(-capped).join('\n');
  return { exists: true, content: tail };
}

export function readServiceEnv(id: string): Record<string, string> {
  if (!isValidServiceId(id)) return {};
  const envPath = path.join(config.envsDir, `${id}.env`);
  if (!fs.existsSync(envPath)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

export function writeServiceEnv(id: string, vars: Record<string, string>): void {
  if (!isValidServiceId(id)) {
    throw new Error('ID de servicio inválido');
  }
  fs.mkdirSync(config.envsDir, { recursive: true, mode: 0o700 });
  const envPath = path.join(config.envsDir, `${id}.env`);
  const content =
    Object.entries(vars)
      .map(([k, v]) => `${k}=${v.replace(/\r?\n/g, '')}`)
      .join('\n') + '\n';
  fs.writeFileSync(envPath, content, { encoding: 'utf8', mode: 0o600 });
}
