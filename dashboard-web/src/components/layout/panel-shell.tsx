import { type ReactNode, useState } from "react";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import type { AuthUser } from "@/lib/auth";

interface PanelShellProps {
  readonly user: AuthUser;
  readonly onSignOut: () => void;
  readonly children: ReactNode;
}

export default function PanelShell({
  user,
  onSignOut,
  children,
}: PanelShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[var(--cf-bg)] text-[var(--cf-text)]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMenu={() => setMobileMenuOpen(true)}
          user={user}
          onSignOut={onSignOut}
        />
        <main className="w-full flex-1 px-4 py-6 md:px-6">{children}</main>
      </div>
    </div>
  );
}
