import { createRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LiveButton } from "@/components/shared/header";
import Sparkline from "@/components/sparkline";
import {
  fetchPhoneMetrics,
  formatMbFromKb,
  formatUptime,
  type PhoneMetrics,
} from "@/lib/metrics";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compute",
  component: ComputePage,
});

const MAX_POINTS = 32;

function ComputePage() {
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>([]);
  const [ramHistory, setRamHistory] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    let active = true;

    const load = async () => {
      try {
        const data = await fetchPhoneMetrics();
        if (!active) return;
        setMetrics(data);
        setCpuHistory((prev) => [...prev.slice(-(MAX_POINTS - 1)), data.cpu.percent]);
        setRamHistory((prev) => [...prev.slice(-(MAX_POINTS - 1)), data.memory.percent]);
      } catch {
        // retry next tick
      }
    };

    void load();
    const id = window.setInterval(() => void load(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [paused]);

  const rows = [
    {
      label: "Uso de CPU",
      value: metrics ? `${metrics.cpu.percent.toFixed(1)}%` : "—",
      detail: metrics ? `${metrics.cpu.cores} núcleos · ${metrics.arch}` : "—",
    },
    {
      label: "Load average (1m / 5m / 15m)",
      value: metrics ? `${metrics.cpu.load1} / ${metrics.cpu.load5} / ${metrics.cpu.load15}` : "—",
      detail: "/proc/loadavg",
    },
    {
      label: "Temperatura CPU",
      value: metrics?.cpu.tempC !== null && metrics?.cpu.tempC !== undefined ? `${metrics.cpu.tempC.toFixed(1)} °C` : "—",
      detail: "Sensor térmico del SoC",
    },
    {
      label: "RAM usada / total",
      value: metrics
        ? `${formatMbFromKb(metrics.memory.usedKb)} / ${formatMbFromKb(metrics.memory.totalKb)}`
        : "—",
      detail: metrics ? `${metrics.memory.percent.toFixed(1)}%` : "—",
    },
    {
      label: "RAM disponible",
      value: metrics ? formatMbFromKb(metrics.memory.availableKb) : "—",
      detail: metrics ? `Caché: ${formatMbFromKb(metrics.memory.cachedKb)}` : "—",
    },
    {
      label: "Almacenamiento /data",
      value: metrics
        ? `${formatMbFromKb(metrics.storage.dataUsedKb)} / ${formatMbFromKb(metrics.storage.dataTotalKb)}`
        : "—",
      detail: metrics
        ? `${metrics.storage.dataPercent}% usado · ${formatMbFromKb(metrics.storage.dataAvailKb)} libres`
        : "—",
    },
    {
      label: "Tamaño rootfs Alpine",
      value: metrics ? `${metrics.storage.alpineMb} MB` : "—",
      detail: "/data/local/alpine",
    },
    {
      label: "Batería",
      value: metrics ? `${metrics.battery.capacity}%` : "—",
      detail: metrics ? `${metrics.battery.status} · Salud: ${metrics.battery.health}` : "—",
    },
    {
      label: "Temperatura / Voltaje batería",
      value: metrics?.battery.tempC !== null && metrics?.battery.tempC !== undefined
        ? `${metrics.battery.tempC.toFixed(1)} °C`
        : "—",
      detail: metrics
        ? `${metrics.battery.voltageV ?? "—"} V · ${metrics.battery.currentMa ?? "—"} mA`
        : "—",
    },
    {
      label: "Tiempo encendido (uptime)",
      value: metrics ? formatUptime(metrics.uptimeSeconds) : "—",
      detail: metrics ? `Kernel ${metrics.kernel} · Alpine ${metrics.alpine}` : "—",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight">Cómputo</h1>
            <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cf-subtle)]">
              En vivo · 2s
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[var(--cf-subtle)]">
            Estadísticas del teléfono en tiempo real
          </p>
        </div>

        <LiveButton paused={paused} onClick={() => setPaused((p) => !p)} />
      </div>

      {/* Connected sparklines card */}
      <section className="overflow-hidden rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
        <div className="grid divide-y divide-[var(--cf-border)] md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="flex flex-col justify-between pt-3.5">
            <div className="px-4">
              <div className="text-[12px] text-[var(--cf-subtle)]">CPU</div>
              <div className="mt-1 text-[24px] font-semibold tabular-nums">
                {metrics ? `${metrics.cpu.percent.toFixed(1)}%` : "—"}
              </div>
            </div>
            <div className="mt-3">
              <Sparkline values={cpuHistory} color="#3b82f6" />
            </div>
          </div>

          <div className="flex flex-col justify-between pt-3.5">
            <div className="px-4">
              <div className="text-[12px] text-[var(--cf-subtle)]">Memoria RAM</div>
              <div className="mt-1 text-[24px] font-semibold tabular-nums">
                {metrics ? `${metrics.memory.percent.toFixed(1)}%` : "—"}
              </div>
            </div>
            <div className="mt-3">
              <Sparkline values={ramHistory} color="#3b82f6" />
            </div>
          </div>
        </div>
      </section>

      {/* Real-time stats table */}
      <section className="overflow-x-auto rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
        <table className="w-full min-w-[520px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--cf-border)] text-[12px] font-normal text-[var(--cf-subtle)]">
              <th className="px-4 py-2.5 font-normal">Métrica</th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                Valor actual
              </th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                Detalle
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--cf-border)]">
            {rows.map((row) => (
              <tr key={row.label} className="transition-colors hover:bg-[var(--cf-hover)]">
                <td className="px-4 py-3 text-[var(--cf-subtle)]">{row.label}</td>
                <td className="px-4 py-3 font-mono font-medium tabular-nums text-[var(--cf-text)]">
                  {row.value}
                </td>
                <td className="px-4 py-3 text-[12px] text-[var(--cf-muted)]">
                  {row.detail}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
