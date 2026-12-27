import { Cloud } from "@phosphor-icons/react";
import { createRoute, Outlet } from "@tanstack/react-router";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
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

function CloudLoader() {
  const cloudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cloudRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.fromTo(
        el,
        { opacity: 0, x: -30, y: 6, scale: 0.9 },
        { opacity: 1, x: 10, y: -6, scale: 1.05, duration: 0.42 },
      )
        .to(el, { x: -8, y: -2, scale: 1.01, duration: 0.32, ease: "sine.inOut" })
        .to(el, { x: 4, y: 1, scale: 1, duration: 0.28, ease: "sine.inOut" })
        .to(el, { x: 0, y: 0, scale: 1, duration: 0.38, ease: "power3.out" });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div
      className="flex min-h-screen w-full items-center justify-center bg-[var(--cf-bg)]"
      role="status"
      aria-label="Verificando sesión"
    >
      <div ref={cloudRef} className="will-change-transform">
        <Cloud size={44} weight="fill" className="text-[var(--cf-orange)]" />
      </div>
    </div>
  );
}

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
    return <CloudLoader />;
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
