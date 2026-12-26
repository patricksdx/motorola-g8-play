export default function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--kumo-line)] px-4 py-3 text-[11px] text-[var(--kumo-muted)] md:px-6">
      <span>Edge Node · Telemetry Dashboard</span>
      <span>Powered by TanStack Router · Alpine chroot · Cloudflare Tunnel</span>
    </footer>
  );
}
