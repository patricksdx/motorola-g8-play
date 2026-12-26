import {
  CaretDown,
  Cloud,
  Cpu,
  Gauge,
  Globe,
  HardDrives,
  ListChecks,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

interface SidebarProps {
  readonly mobileOpen: boolean;
  readonly onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/75 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[232px] flex-col border-r border-[var(--cf-border)] bg-[var(--cf-sidebar)] transition-transform md:static md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-[var(--cf-border)] px-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <Cloud size={18} weight="fill" className="shrink-0 text-[var(--cf-orange)]" />
            <span className="truncate text-[13px] font-medium text-[var(--cf-text)]">
              edge-node
            </span>
            <CaretDown size={11} className="shrink-0 text-[var(--cf-muted)]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded p-1 text-[var(--cf-subtle)] hover:bg-white/5 md:hidden"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-2.5">
          <div className="flex h-8 items-center justify-between rounded-md border border-[var(--cf-border)] bg-[var(--cf-input)] px-2.5 text-[12px] text-[var(--cf-muted)]">
            <span className="flex items-center gap-1.5">
              <MagnifyingGlass size={13} />
              Búsqueda rápida...
            </span>
            <kbd className="text-[10px]">Ctrl K</kbd>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-1 text-[13px]">
          <Link
            to="/"
            onClick={onClose}
            className="mb-1 flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[var(--cf-subtle)] transition-colors hover:bg-[var(--cf-hover)] hover:text-[var(--cf-text)]"
            activeOptions={{ exact: true }}
            activeProps={{
              className:
                "mb-1 flex items-center gap-2.5 rounded-md bg-[var(--cf-active)] px-2.5 py-1.5 font-medium text-[var(--cf-text)]",
            }}
          >
            <Gauge size={16} />
            <span>Vista general</span>
          </Link>

          <div className="mt-4 mb-1 px-2.5 text-[11px] font-medium text-[var(--cf-muted)]">
            Desarrollo
          </div>

          <Link
            to="/compute"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[var(--cf-subtle)] transition-colors hover:bg-[var(--cf-hover)] hover:text-[var(--cf-text)]"
            activeProps={{
              className:
                "flex items-center gap-2.5 rounded-md bg-[var(--cf-active)] px-2.5 py-1.5 font-medium text-[var(--cf-text)]",
            }}
          >
            <Cpu size={16} />
            <span>Cómputo</span>
          </Link>

          <Link
            to="/services"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[var(--cf-subtle)] transition-colors hover:bg-[var(--cf-hover)] hover:text-[var(--cf-text)]"
            activeProps={{
              className:
                "flex items-center gap-2.5 rounded-md bg-[var(--cf-active)] px-2.5 py-1.5 font-medium text-[var(--cf-text)]",
            }}
          >
            <ListChecks size={16} />
            <span>Servicios</span>
          </Link>

          <Link
            to="/network"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[var(--cf-subtle)] transition-colors hover:bg-[var(--cf-hover)] hover:text-[var(--cf-text)]"
            activeProps={{
              className:
                "flex items-center gap-2.5 rounded-md bg-[var(--cf-active)] px-2.5 py-1.5 font-medium text-[var(--cf-text)]",
            }}
          >
            <HardDrives size={16} />
            <span>Red y túnel</span>
          </Link>

          <a
            href="/cgi-bin/metrics"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[var(--cf-subtle)] transition-colors hover:bg-[var(--cf-hover)] hover:text-[var(--cf-text)]"
          >
            <Globe size={16} />
            <span>API JSON</span>
          </a>
        </nav>

        <div className="border-t border-[var(--cf-border)] px-3.5 py-2.5 text-[11px] text-[var(--cf-muted)]">
          Alpine chroot · Edge Node
        </div>
      </aside>
    </>
  );
}
