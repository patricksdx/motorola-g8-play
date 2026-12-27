import { ArrowRight, Cpu, HardDrive, ShieldCheck } from "@phosphor-icons/react";
import { createRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import ServicesTable from "@/components/dashboard/services-table";
import Sparkline from "@/components/dashboard/sparkline";
import { formatMbFromKb, formatUptime } from "@/lib/utils";
import { fetchPhoneMetrics, type PhoneMetrics } from "@/services/models/metrics";
import { Route as panelRoute } from "./route";

export const Route = createRoute({
  getParentRoute: () => panelRoute,
  path: "/",
  component: OverviewPage,
});

const MAX_POINTS = 32;

function Delta({ current, prev }: { readonly current: number; readonly prev: number }) {
  const diff = current - prev;
  if (Math.abs(diff) < 0.05) return null;
  const up = diff > 0;
  return (
    <span
      className={`text-[11px] font-medium tabular-nums ${
        up ? "text-rose-400" : "text-emerald-400"
      }`}
    >
      {up ? "↗" : "↘"} {Math.abs(diff).toFixed(1)}%
    </span>
  );
}

function OverviewPage() {
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);
  const [cpuHist, setCpuHist] = useState<number[]>([]);
  const [ramHist, setRamHist] = useState<number[]>([]);
  const [batHist, setBatHist] = useState<number[]>([]);
  const [svcHist, setSvcHist] = useState<Record<string, number[]>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchPhoneMetrics();
        if (!active) return;
        setMetrics(data);
        setCpuHist((p) => [...p.slice(-(MAX_POINTS - 1)), data.cpu.percent]);
        setRamHist((p) => [...p.slice(-(MAX_POINTS - 1)), data.memory.percent]);
        setBatHist((p) => [...p.slice(-(MAX_POINTS - 1)), data.battery.tempC ?? 0]);
        setSvcHist((prev) => {
          const next = { ...prev };
          for (const svc of data.serviceList ?? []) {
            const arr = next[svc.id] ?? [];
            next[svc.id] = [
              ...arr.slice(-(MAX_POINTS - 1)),
              svc.running ? svc.rssKb : 0,
            ];
          }
          return next;
        });
      } catch {
        // retry on next tick
      }
    };
    void load();
    const id = window.setInterval(() => void load(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  const prevCpu = cpuHist.length > 1 ? cpuHist[cpuHist.length - 2] : cpuHist[0] ?? 0;
  const prevRam = ramHist.length > 1 ? ramHist[ramHist.length - 2] : ramHist[0] ?? 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_290px]">
      <div className="min-w-0 space-y-5">
        <section className="overflow-hidden rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--cf-border)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="text-[13px] font-medium text-[var(--cf-text)]">
                Métricas
              </span>
              <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-input)] px-2 py-0.5 text-[10px] font-medium text-[var(--cf-subtle)]">
                En vivo · 2s
              </span>
            </div>
            <Link
              to="/compute"
              className="text-[var(--cf-muted)] hover:text-white"
              title="Ver tabla de cómputo"
            >
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid divide-y divide-[var(--cf-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex flex-col justify-between pt-3.5">
              <div className="px-4">
                <div className="text-[12px] text-[var(--cf-subtle)]">Uso de CPU</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[24px] font-semibold tracking-tight tabular-nums">
                    {metrics ? `${metrics.cpu.percent.toFixed(1)}%` : "—"}
                  </span>
                  {metrics && <Delta current={metrics.cpu.percent} prev={prevCpu} />}
                </div>
              </div>
              <div className="mt-3">
                <Sparkline values={cpuHist} color="#3b82f6" max={100} />
              </div>
            </div>

            <div className="flex flex-col justify-between pt-3.5">
              <div className="px-4">
                <div className="text-[12px] text-[var(--cf-subtle)]">Memoria RAM</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[24px] font-semibold tracking-tight tabular-nums">
                    {metrics ? `${metrics.memory.percent.toFixed(1)}%` : "—"}
                  </span>
                  {metrics && <Delta current={metrics.memory.percent} prev={prevRam} />}
                </div>
              </div>
              <div className="mt-3">
                <Sparkline values={ramHist} color="#3b82f6" max={100} />
              </div>
            </div>

            <div className="flex flex-col justify-between pt-3.5">
              <div className="px-4">
                <div className="text-[12px] text-[var(--cf-subtle)]">
                  Batería · Temp
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[24px] font-semibold tracking-tight tabular-nums">
                    {metrics ? `${metrics.battery.capacity}%` : "—"}
                  </span>
                  <span className="text-[12px] tabular-nums text-[var(--cf-muted)]">
                    {metrics?.battery.tempC !== null && metrics?.battery.tempC !== undefined
                      ? `${metrics.battery.tempC.toFixed(1)} °C`
                      : ""}
                  </span>
                </div>
              </div>
              <div className="mt-3">
                <Sparkline values={batHist} color="#3b82f6" max={60} />
              </div>
            </div>
          </div>
        </section>

        <ServicesTable services={metrics?.serviceList ?? []} histories={svcHist} />
      </div>

      <aside className="space-y-4">
        <section className="overflow-hidden rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--cf-border)] px-4 py-3">
            <span className="text-[13px] font-medium">Dominios y rutas</span>
            <Link to="/network" className="text-[var(--cf-muted)] hover:text-white">
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-3.5 p-4 text-[12px]">
            <div>
              <div className="font-medium text-[var(--cf-text)]">Dominio público</div>
              <div className="mt-0.5 font-mono text-[var(--cf-subtle)]">
                {typeof window !== "undefined" ? window.location.host : "tu-dominio.ejemplo"}
              </div>
            </div>
            <div>
              <div className="font-medium text-[var(--cf-text)]">NetBird VPN</div>
              <div className="mt-0.5 font-mono tabular-nums text-[var(--cf-subtle)]">
                {metrics?.network.netbirdIp ?? "—"}
              </div>
            </div>
            <div>
              <div className="font-medium text-[var(--cf-text)]">Wi-Fi local</div>
              <div className="mt-0.5 font-mono tabular-nums text-[var(--cf-subtle)]">
                {metrics?.network.wifiIp ?? "—"}
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
          <div className="border-b border-[var(--cf-border)] px-4 py-3 text-[13px] font-medium">
            Estado del host
          </div>
          <div className="divide-y divide-[var(--cf-border)] text-[12px]">
            <Link
              to="/compute"
              className="flex items-start justify-between gap-2 px-4 py-3 hover:bg-[var(--cf-hover)]"
            >
              <div>
                <div className="flex items-center gap-1.5 font-medium">
                  <Cpu size={14} className="text-[var(--cf-subtle)]" />
                  Uptime
                </div>
                <div className="mt-0.5 tabular-nums text-[var(--cf-subtle)]">
                  {metrics ? formatUptime(metrics.uptimeSeconds) : "—"} · Kernel{" "}
                  {metrics?.kernel ?? "—"}
                </div>
              </div>
              <ArrowRight size={13} className="mt-1 shrink-0 text-[var(--cf-muted)]" />
            </Link>

            <Link
              to="/compute"
              className="flex items-start justify-between gap-2 px-4 py-3 hover:bg-[var(--cf-hover)]"
            >
              <div>
                <div className="flex items-center gap-1.5 font-medium">
                  <HardDrive size={14} className="text-[var(--cf-subtle)]" />
                  Almacenamiento /data
                </div>
                <div className="mt-0.5 tabular-nums text-[var(--cf-subtle)]">
                  {metrics
                    ? `${formatMbFromKb(metrics.storage.dataAvailKb)} libres · Alpine ${metrics.storage.alpineMb} MB`
                    : "—"}
                </div>
              </div>
              <ArrowRight size={13} className="mt-1 shrink-0 text-[var(--cf-muted)]" />
            </Link>

            <Link
              to="/services"
              className="flex items-start justify-between gap-2 px-4 py-3 hover:bg-[var(--cf-hover)]"
            >
              <div>
                <div className="flex items-center gap-1.5 font-medium">
                  <ShieldCheck size={14} className="text-[var(--cf-subtle)]" />
                  Servicios
                </div>
                <div className="mt-0.5 text-[var(--cf-subtle)]">
                  RAM en tiempo real, puertos y estado
                </div>
              </div>
              <ArrowRight size={13} className="mt-1 shrink-0 text-[var(--cf-muted)]" />
            </Link>
          </div>
        </section>
      </aside>
    </div>
  );
}
