import { apiFetch } from "@/lib/api";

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

export async function fetchServiceLogs(
  serviceId: string,
  lines = 120,
): Promise<{ exists: boolean; content: string }> {
  return apiFetch<{ exists: boolean; content: string }>(
    `/api/services/${encodeURIComponent(serviceId)}/logs?lines=${lines}`,
  );
}

export async function fetchServiceEnv(
  serviceId: string,
): Promise<Record<string, string>> {
  const data = await apiFetch<{ vars: Record<string, string> }>(
    `/api/services/${encodeURIComponent(serviceId)}/env`,
  );
  return data.vars ?? {};
}
