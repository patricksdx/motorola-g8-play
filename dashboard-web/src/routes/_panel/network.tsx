import { createRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { formatMbFromKb } from "@/lib/utils";
import { fetchPhoneMetrics, type PhoneMetrics } from "@/services/models/metrics";
import { Route as panelRoute } from "./route";

export const Route = createRoute({
  getParentRoute: () => panelRoute,
  path: "/network",
  component: NetworkPage,
});

function NetworkPage() {
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPhoneMetrics();
        if (active) setMetrics(data);
      } catch {
        // retry next tick
      }
    };
    void load();
    const id = window.setInterval(() => void load(), 3000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  const rows = [
    {
      label: "Public Hostname",
      value: typeof window !== "undefined" ? window.location.host : "tu-dominio.ejemplo",
    },
    { label: "Red local (LAN / Wi-Fi)", value: metrics?.network.wifiIp ?? "—" },
    { label: "VPN / Túnel", value: metrics?.network.netbirdIp ?? "—" },
    { label: "Hostname", value: metrics?.hostname ?? "—" },
    { label: "Architecture", value: metrics?.arch ?? "—" },
    { label: "Alpine Linux", value: metrics?.alpine ?? "—" },
    { label: "Kernel", value: metrics?.kernel ?? "—" },
    {
      label: "RAM Total / Libre",
      value: metrics
        ? `${formatMbFromKb(metrics.memory.totalKb)} / ${formatMbFromKb(metrics.memory.availableKb)}`
        : "—",
    },
    {
      label: "Tamaño rootfs Alpine",
      value: metrics ? `${metrics.storage.alpineMb} MB` : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[24px] font-semibold tracking-tight">Red y túnel</h1>
          <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cf-subtle)]">
            Cloudflare Tunnel
          </span>
        </div>
        <p className="mt-1 text-[13px] text-[var(--cf-subtle)]">
          Interfaces de red, direcciones IP y especificaciones del nodo
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--cf-border)] text-[12px] text-[var(--cf-subtle)]">
              <th className="py-2.5 pr-4 font-normal">Propiedad</th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                Valor
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--cf-border)]">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-[var(--cf-hover)]">
                <td className="py-3 pr-4 text-[var(--cf-subtle)]">{row.label}</td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--cf-text)]">
                  {row.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
