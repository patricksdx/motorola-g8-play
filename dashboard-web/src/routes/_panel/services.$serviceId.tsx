import {
  ArrowClockwise,
  ArrowLeft,
  ArrowSquareOut,
  Check,
  FloppyDisk,
  Play,
  Stop,
  TerminalWindow,
  X,
} from "@phosphor-icons/react";
import { createRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import Sparkline from "@/components/dashboard/sparkline";
import { LiveButton } from "@/components/layout/header";
import { formatMbFromKb } from "@/lib/utils";
import { runServiceAction, saveServiceEnv } from "@/services/actions/services";
import { fetchPhoneMetrics, type PhoneMetrics } from "@/services/models/metrics";
import {
  fetchServiceEnv,
  fetchServiceLogs,
  type ServiceStatus,
} from "@/services/models/services";
import { Route as panelRoute } from "./route";

export const Route = createRoute({
  getParentRoute: () => panelRoute,
  path: "/services/$serviceId",
  component: ServiceDetailPage,
});

const MAX_POINTS = 32;

function parseEnvText(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

function ServiceDetailPage() {
  const { serviceId } = Route.useParams();
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);
  const [rssHistory, setRssHistory] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);

  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const [logs, setLogs] = useState<string>("");
  const [logsExists, setLogsExists] = useState<boolean>(true);
  const [envText, setEnvText] = useState<string>("");
  const [envSaving, setEnvSaving] = useState(false);

  const loadMetrics = useCallback(async () => {
    const data = await fetchPhoneMetrics();
    setMetrics(data);
    const found = data.serviceList?.find((s) => s.id === serviceId);
    if (found) {
      setRssHistory((prev) => [
        ...prev.slice(-(MAX_POINTS - 1)),
        found.running ? found.rssKb : 0,
      ]);
    }
  }, [serviceId]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await fetchServiceLogs(serviceId, 120);
      setLogsExists(res.exists);
      setLogs(res.content);
    } catch {
      // ignore transient errors
    }
  }, [serviceId]);

  useEffect(() => {
    fetchServiceEnv(serviceId)
      .then((vars) => {
        setEnvText(
          Object.entries(vars)
            .map(([k, v]) => `${k}=${v}`)
            .join("\n"),
        );
      })
      .catch(() => {});
    void loadLogs();
  }, [serviceId, loadLogs]);

  useEffect(() => {
    if (paused) return;
    let active = true;

    const tick = async () => {
      try {
        if (!active) return;
        await loadMetrics();
      } catch {
        // retry on next interval
      }
    };

    void tick();
    const id = window.setInterval(() => void tick(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [paused, loadMetrics]);

  const handleAction = async (action: "start" | "stop" | "restart") => {
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await runServiceAction(serviceId, action);
      setFeedback({ kind: "ok", text: res.message });
      await loadMetrics();
      await loadLogs();
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Error ejecutando acción",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveEnv = async () => {
    setEnvSaving(true);
    setFeedback(null);
    try {
      await saveServiceEnv(serviceId, parseEnvText(envText));
      setFeedback({ kind: "ok", text: "Variables de entorno guardadas" });
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Error guardando .env",
      });
    } finally {
      setEnvSaving(false);
    }
  };

  const service: ServiceStatus | undefined = metrics?.serviceList?.find(
    (s) => s.id === serviceId,
  );
  const maxRss = Math.max(1024, ...rssHistory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/services"
            search={{ q: "" }}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleAction("start")}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 text-[13px] font-medium text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50"
          >
            <Play size={13} weight="fill" />
            Iniciar
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleAction("restart")}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 text-[13px] font-medium text-[var(--cf-text)] hover:bg-[var(--cf-hover)] disabled:opacity-50"
          >
            <ArrowClockwise size={13} />
            Reiniciar
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleAction("stop")}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-3 text-[13px] font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
          >
            <Stop size={13} weight="fill" />
            Detener
          </button>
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

      {feedback && (
        <div
          className={`rounded-md border px-4 py-2.5 text-[13px] ${
            feedback.kind === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {feedback.text}
        </div>
      )}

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
              </tbody>
            </table>
          </section>

          <section className="rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <TerminalWindow size={16} />
                Logs ({serviceId}.log)
              </div>
              <button
                type="button"
                onClick={() => void loadLogs()}
                className="inline-flex h-7 items-center gap-1 rounded border border-[var(--cf-border-strong)] px-2.5 text-[12px] text-[var(--cf-subtle)] hover:text-[var(--cf-text)]"
              >
                <ArrowClockwise size={12} />
                Refrescar
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-md border border-[var(--cf-border)] bg-[var(--cf-bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--cf-subtle)]">
              {logsExists
                ? logs || "(sin salida todavía)"
                : `No existe /var/log/${serviceId}.log en el nodo.`}
            </pre>
          </section>

          <section className="rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[13px] font-medium">
                Variables de entorno (.env)
              </div>
              <button
                type="button"
                disabled={envSaving}
                onClick={() => void handleSaveEnv()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--cf-blue)] px-3 text-[12px] font-medium text-white hover:bg-[#1558de] disabled:opacity-50"
              >
                <FloppyDisk size={13} />
                {envSaving ? "Guardando…" : "Guardar"}
              </button>
            </div>
            <textarea
              value={envText}
              onChange={(e) => setEnvText(e.target.value)}
              rows={5}
              spellCheck={false}
              placeholder={"KEY=value\nANOTHER_VAR=123"}
              className="w-full rounded-md border border-[var(--cf-border)] bg-[var(--cf-bg)] p-3 font-mono text-[12px] text-[var(--cf-text)] outline-none focus:border-[var(--cf-blue)]"
            />
          </section>
        </>
      )}
    </div>
  );
}
