import { Check, MagnifyingGlass, X } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import Sparkline from "@/components/dashboard/sparkline";
import { formatMbFromKb } from "@/lib/utils";
import type { ServiceStatus } from "@/services/models/services";

interface ServicesTableProps {
  readonly services: readonly ServiceStatus[];
  readonly histories?: Readonly<Record<string, readonly number[]>>;
  readonly query?: string;
  readonly onQueryChange?: (q: string) => void;
  readonly showConfigHint?: boolean;
}

export default function ServicesTable({
  services,
  histories = {},
  query = "",
  onQueryChange,
  showConfigHint = false,
}: ServicesTableProps) {
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        String(s.port).includes(q),
    );
  }, [services, query]);

  const maxRss = Math.max(
    1024,
    ...services.map((s) => (s.running ? s.rssKb : 0)),
  );

  return (
    <section className="space-y-4">
      {onQueryChange && (
        <div className="flex h-10 items-center gap-2.5 rounded-md border border-[var(--cf-border)] bg-[var(--cf-input)] px-3 text-[13px] transition-colors focus-within:border-[var(--cf-border-strong)]">
          <MagnifyingGlass size={15} className="shrink-0 text-[var(--cf-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Buscar por nombre de servicio o puerto..."
            className="w-full bg-transparent text-[var(--cf-text)] placeholder:text-[var(--cf-muted)] focus:outline-none"
          />
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)]">
        <table className="w-full min-w-[540px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--cf-border)] text-[12px] font-normal text-[var(--cf-subtle)]">
              <th className="px-4 py-2.5 font-normal">Servicio</th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                Estado
              </th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                Puerto
              </th>
              <th className="border-l border-[var(--cf-border)] px-4 py-2.5 font-normal">
                RAM en tiempo real
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--cf-border)]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-[13px] text-[var(--cf-muted)]"
                >
                  {services.length === 0
                    ? "Cargando servicios..."
                    : "Sin resultados para tu búsqueda."}
                </td>
              </tr>
            ) : (
              filtered.map((svc) => {
                const hist = histories[svc.id] ?? [svc.rssKb, svc.rssKb];
                return (
                  <tr
                    key={svc.id}
                    className="transition-colors hover:bg-[var(--cf-hover)]"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to="/services/$serviceId"
                        params={{ serviceId: svc.id }}
                        className="font-medium text-[var(--cf-text)] underline decoration-[var(--cf-muted)] underline-offset-4 hover:decoration-white"
                      >
                        {svc.name}
                      </Link>
                      <div className="mt-0.5 text-[11px] text-[var(--cf-muted)]">
                        {svc.description}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {svc.running ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-emerald-400">
                          <Check size={14} weight="bold" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-red-400">
                          <X size={14} weight="bold" />
                          Desactivado
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 font-mono tabular-nums">
                      {svc.port > 0 ? (
                        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-input)] px-2.5 py-0.5 text-[12px] text-[var(--cf-text)]">
                          <span>:{svc.port}</span>
                          {svc.portOpen !== null && (
                            <span
                              className={`text-[10px] font-semibold uppercase ${
                                svc.portOpen ? "text-emerald-400" : "text-red-400"
                              }`}
                            >
                              {svc.portOpen ? "abierto" : "cerrado"}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-[12px] text-[var(--cf-muted)]">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Sparkline
                          values={hist}
                          max={maxRss * 1.15}
                          color="#3b82f6"
                          compact
                        />
                        <span className="min-w-[64px] font-mono text-[13px] tabular-nums text-[var(--cf-text)]">
                          {svc.running ? formatMbFromKb(svc.rssKb) : "0 KB"}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {showConfigHint && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cf-border)] bg-[var(--cf-bg)]/60 px-4 py-2 text-[11px] text-[var(--cf-muted)]">
            <span>
              Mostrando {filtered.length === 0 ? 0 : 1}-{filtered.length} de {services.length}
            </span>
            <span>
              Registro: <code>/etc/services.conf</code>
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
