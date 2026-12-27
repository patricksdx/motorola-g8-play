import { createRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import ServicesTable from "@/components/dashboard/services-table";
import { LiveButton } from "@/components/layout/header";
import { formatMbFromKb } from "@/lib/utils";
import { fetchPhoneMetrics, type PhoneMetrics } from "@/services/models/metrics";
import { Route as panelRoute } from "./route";

export interface ServicesSearch {
  q?: string;
}

export const Route = createRoute({
  getParentRoute: () => panelRoute,
  path: "/services",
  validateSearch: (search: Record<string, unknown>): ServicesSearch => ({
    q: typeof search.q === "string" && search.q.length > 0 ? search.q : undefined,
  }),
  component: ServicesPage,
});

const MAX_POINTS = 28;

function ServicesPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [metrics, setMetrics] = useState<PhoneMetrics | null>(null);
  const [histories, setHistories] = useState<Record<string, number[]>>({});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    let active = true;

    const load = async () => {
      try {
        const data = await fetchPhoneMetrics();
        if (!active) return;
        setMetrics(data);
        setHistories((prev) => {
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

  const services = metrics?.serviceList ?? [];
  const online = services.filter((s) => s.running).length;
  const totalRss = services.reduce((acc, s) => acc + (s.running ? s.rssKb : 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight">Servicios</h1>
            <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--cf-subtle)]">
              {online} / {services.length} activos · {formatMbFromKb(totalRss)}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[var(--cf-subtle)]">
            Consumo de RAM en tiempo real, puertos y estado de cada servicio
          </p>
        </div>

        <LiveButton paused={paused} onClick={() => setPaused((p) => !p)} />
      </div>

      <ServicesTable
        services={services}
        histories={histories}
        query={q ?? ""}
        onQueryChange={(value) => {
          void navigate({
            search: value.trim().length > 0 ? { q: value } : {},
            replace: true,
          });
        }}
        showConfigHint
      />
    </div>
  );
}
