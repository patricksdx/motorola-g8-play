import { apiFetch } from "@/lib/api";

export async function runServiceAction(
  serviceId: string,
  action: "start" | "stop" | "restart",
): Promise<{ ok: boolean; message: string }> {
  const data = await apiFetch<{ ok?: boolean; message?: string }>(
    `/api/services/${encodeURIComponent(serviceId)}/${action}`,
    { method: "POST" },
  );
  return { ok: Boolean(data.ok), message: data.message ?? "Listo" };
}

export async function saveServiceEnv(
  serviceId: string,
  vars: Record<string, string>,
): Promise<void> {
  await apiFetch(`/api/services/${encodeURIComponent(serviceId)}/env`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vars }),
  });
}
