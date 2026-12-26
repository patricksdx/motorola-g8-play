import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import Header from "@/components/shared/header";
import Sidebar from "@/components/shared/sidebar";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[var(--cf-bg)] text-[var(--cf-text)]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />
        <main className="w-full flex-1 px-4 py-6 md:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
