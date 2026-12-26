import { ArrowLeft, ArrowSquareOut, Check, X } from "@phosphor-icons/react";
import { createRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import Sparkline from "@/components/sparkline";
import { LiveButton } from "@/components/shared/header";
import {
  fetchPhoneMetrics,
  formatMbFromKb,
  type PhoneMetrics,
  type ServiceStatus,
} from "@/lib/metrics";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/services/$serviceId",
  component: ServiceDetailPage,
});

const MAX_POINTS = 32;

function ServiceDetailPage() {
  const { serviceId } = Route.useParams();
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);
  const [rssHistory, setRssHistory] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    let active = true;

    const load = async () => {
      try {
        const data = await fetchPhoneMetrics();
        if (!active) return;
        setMetrics(data);
        const found = data.serviceList?.find((s) => s.id === serviceId);
        if (found) {
          setRssHistory((prev) => [
            ...prev.slice(-(MAX_POINTS - 1)),
            found.running ? found.rssKb : 0,
          ]);
        }
      } catch {
        // retry on next interval
      }
    };

    void load();
    const id = window.setInterval(() => void load(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [paused, serviceId]);

  const service: ServiceStatus | undefined = metrics?.serviceList?.find(
    (s) => s.id === serviceId,
  );
  const maxRss = Math.max(1024, ...rssHistory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cf-subtle)] hover:text-[var(--cf-text)]"
          >
            <ArrowLeft size={14} />
            Volver a Servicios
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight">
              {service?.name ?? serviceId}
            </h1>
            {service && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  service.running
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-red-500/30 bg-red-500/10 text-red-400"
                }`}
              >
                {service.running ? (
                  <Check size={12} weight="bold" />
                ) : (
                  <X size={12} weight="bold" />
                )}
                {service.running ? "Activo" : "Detenido"}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[var(--cf-subtle)]">
            {service?.description ?? "Consultando /etc/services.conf…"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {service?.url && (
            <a
              href={service.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 text-[13px] font-medium text-[var(--cf-text)] hover:bg-[var(--cf-hover)]"
            >
              Abrir
              <ArrowSquareOut size={14} />
            </a>
          )}
          <LiveButton paused={paused} onClick={() => setPaused((p) => !p)} />
        </div>
      </div>

      {metrics && !service ? (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-300">
          No se encontró el servicio <code>{serviceId}</code> en{" "}
          <code>/etc/services.conf</code>.
        </div>
      ) : (
        <>
          <section className="rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-[13px] font-medium">
                  Consumo de memoria (RSS)
                </div>
                <div className="text-[11px] text-[var(--cf-muted)]">
                  Últimas {rssHistory.length} muestras (2 s)
                </div>
              </div>
              <span className="text-[18px] font-semibold tabular-nums text-[var(--cf-blue-chart)]">
                {service?.running ? formatMbFromKb(service.rssKb) : "0 KB"}
              </span>
            </div>
            <Sparkline values={rssHistory} max={maxRss * 1.15} color="#3b82f6" />
          </section>

          <section className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--cf-border)] text-[12px] text-[var(--cf-subtle)]">
                  <th className="py-2.5 pr-4 font-normal">Campo</th>
                  <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                    Valor
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cf-border)]">
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">ID</td>
                  <td className="px-4 py-3 font-mono">{service?.id ?? serviceId}</td>
                </tr>
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">Proceso</td>
                  <td className="px-4 py-3 font-mono">{service?.process ?? "—"}</td>
                </tr>
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">PID</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{service?.pid ?? "—"}</td>
                </tr>
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">Puerto</td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {service
                      ? service.port > 0
                        ? `${service.port} (${service.portOpen ? "open" : "closed"})`
                        : "outbound"
                      : "—"}
                  </td>
                </tr>
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">Exposición</td>
                  <td className="px-4 py-3">{service?.exposure ?? "—"}</td>
                </tr>
                <tr className="hover:bg-[var(--cf-hover)]">
                  <td className="py-3 pr-4 text-[var(--cf-subtle)]">URL</td>
                  <td className="px-4 py-3 font-mono text-[var(--cf-subtle)]">
                    {service?.url ?? "—"}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
