import { createRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import LoginScreen from "@/components/auth/login-screen";
import PanelShell from "@/components/layout/panel-shell";
import { type AuthUser, fetchCurrentUser } from "@/lib/auth";
import { signOutSession } from "@/services/actions/auth";
import { Route as rootRoute } from "../__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  id: "_panel",
  component: PanelLayout,
});

function PanelLayout() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    await signOutSession().catch(() => {});
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[var(--cf-bg)] text-[13px] text-[var(--cf-subtle)]">
        Verificando sesión…
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <PanelShell user={user} onSignOut={() => void handleSignOut()}>
      <Outlet />
    </PanelShell>
  );
}
