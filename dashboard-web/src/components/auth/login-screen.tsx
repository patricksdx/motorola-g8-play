import { Lock, SignIn } from "@phosphor-icons/react";
import { type FormEvent, useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { signInEmail } from "@/services/actions/auth";

interface LoginScreenProps {
  readonly onAuthenticated: (user: AuthUser) => void;
}

export default function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await signInEmail(email.trim(), password);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de autenticación");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[var(--cf-bg)] px-4 text-[var(--cf-text)]">
      <div className="w-full max-w-sm rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface)] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--cf-border-strong)] bg-[var(--cf-bg)] text-[var(--cf-blue-chart)]">
            <Lock size={18} />
          </div>
          <div>
            <h1 className="text-[16px] font-semibold leading-tight">
              Edge Panel
            </h1>
            <p className="text-[12px] text-[var(--cf-subtle)]">
              Inicia sesión para gestionar el nodo
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-[12px] text-[var(--cf-subtle)]"
            >
              Correo
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="h-9 w-full rounded-md border border-[var(--cf-border-strong)] bg-[var(--cf-bg)] px-3 text-[13px] text-[var(--cf-text)] outline-none focus:border-[var(--cf-blue)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-[12px] text-[var(--cf-subtle)]"
            >
              Contraseña
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-9 w-full rounded-md border border-[var(--cf-border-strong)] bg-[var(--cf-bg)] px-3 text-[13px] text-[var(--cf-text)] outline-none focus:border-[var(--cf-blue)]"
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[var(--cf-blue)] text-[13px] font-medium text-white transition-colors hover:bg-[#1558de] disabled:opacity-60"
          >
            <SignIn size={15} />
            {loading ? "Verificando…" : "Iniciar sesión"}
          </button>
        </form>
      </div>
    </div>
  );
}
