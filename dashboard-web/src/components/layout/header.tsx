import { List, Pause, Play, Question, SignOut } from "@phosphor-icons/react";
import type { AuthUser } from "@/lib/auth";

interface HeaderProps {
  readonly onOpenMenu: () => void;
  readonly user?: AuthUser | null;
  readonly onSignOut?: () => void;
}

export default function Header({ onOpenMenu, user, onSignOut }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-[var(--cf-border)] bg-[var(--cf-bg)] px-4 md:px-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menú"
          className="rounded p-1.5 text-[var(--cf-subtle)] hover:bg-white/5 md:hidden"
        >
          <List size={18} />
        </button>
      </div>

      <div className="flex items-center gap-4 text-[12px] text-[var(--cf-subtle)]">
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          En vivo
        </span>
        <a
          href="/api/metrics"
          target="_blank"
          rel="noreferrer"
          className="hidden items-center gap-1.5 hover:text-[var(--cf-text)] sm:inline-flex"
        >
          <Question size={14} />
          API
        </a>
        {user && (
          <span className="hidden text-[var(--cf-muted)] md:inline">
            {user.email}
          </span>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            title="Cerrar sesión"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[var(--cf-subtle)] hover:bg-white/5 hover:text-[var(--cf-text)]"
          >
            <SignOut size={14} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  );
}

export function LiveButton({
  paused,
  onClick,
}: {
  readonly paused: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--cf-blue)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#1558de]"
    >
      {paused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />}
      {paused ? "Reanudar" : "Pausar"}
    </button>
  );
}
