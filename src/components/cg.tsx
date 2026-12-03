import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  Inbox, LayoutDashboard, Radio, BrainCircuit, ShieldAlert, Wallet as WalletIcon, Network, FolderSearch, Shield, Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { levelFor, short, type RiskLevel } from "@/lib/chain-data";
import { fetchResults } from "@/lib/api";

export function Empty({ icon: Icon = Inbox, title = "No data available", hint, className }: { icon?: React.ComponentType<{ className?: string }>; title?: string; hint?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 py-12 text-center", className)}>
      <div className="grid size-12 place-items-center rounded-full border bg-muted/50 text-muted-foreground"><Icon className="size-5" /></div>
      <div className="text-sm font-medium">{title}</div>
      {hint && <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const nav = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/live", label: "Live Monitoring", icon: Radio },
  { to: "/analysis", label: "AI Analysis", icon: BrainCircuit },
  { to: "/results", label: "Risk Results", icon: ShieldAlert },
] as const;

export function Shell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navTo = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);
  const { data: resultsData } = useQuery({
    queryKey: ["sidebar-top-wallet"],
    queryFn: () => fetchResults(),
    staleTime: 30_000,
  });
  const top = resultsData?.wallets?.[0]?.address;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (/^0x[a-fA-F0-9]{64}$/.test(q)) {
      setSearchError(null);
      navTo({ to: "/tx/$hash", params: { hash: q.toLowerCase() } });
      return;
    }
    if (/^0x[a-fA-F0-9]{40}$/.test(q)) {
      setSearchError(null);
      navTo({ to: "/wallet/$address", params: { address: q.toLowerCase() } });
      return;
    }
    setSearchError("Enter a valid 0x wallet address (42 chars) or tx hash (66 chars).");
  };
  const extra = [
    { to: "/wallet/$address", label: "Wallet Investigation", icon: WalletIcon, prefix: "/wallet" },
    { to: "/graph/$address", label: "Network Graph", icon: Network, prefix: "/graph" },
    { to: "/case/$address", label: "Investigation Case", icon: FolderSearch, prefix: "/case" },
  ] as const;
  const item = (active: boolean) =>
    cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
      active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground");
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar p-4 md:flex">
        <Link to="/" className="mb-8 flex items-center gap-2 px-2">
          <div className="grid size-8 place-items-center rounded-md bg-primary/20 text-primary"><Shield className="size-4" /></div>
          <span className="text-lg font-semibold tracking-tight">ChainGuard</span>
        </Link>
        <nav className="space-y-1">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className={item(path === n.to)}><n.icon className="size-4" />{n.label}</Link>
          ))}
          <div className="px-3 pb-1 pt-5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">Investigate</div>
          {top ? extra.map((n) => (
            <Link key={n.to} to={n.to} params={{ address: top }} className={item(path.startsWith(n.prefix))}><n.icon className="size-4" />{n.label}</Link>
          )) : (
            <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">No wallets loaded yet. Connect a data source to start investigating.</div>
          )}
        </nav>
        <div className="mt-auto rounded-md border bg-card p-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 text-foreground"><span className="size-2 rounded-full bg-risk-low pulse-dot" />Ethereum Mainnet</div>
          <div className="mt-1">Models v3.2 · synced</div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 md:px-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (searchError) setSearchError(null);
                }}
                placeholder="Search 0x wallet or tx hash…"
                className="h-9 w-56 rounded-md border bg-input/40 pl-8 pr-3 font-mono text-xs outline-none focus:w-72 focus:ring-2 focus:ring-ring transition-all"
              />
            </form>
            {actions}
          </div>
        </header>
        {searchError && (
          <div className="mx-6 mt-4 rounded-md border border-risk-high/40 bg-risk-high/10 px-3 py-2 text-xs text-risk-high md:mx-8">
            {searchError}
          </div>
        )}
        <div className="space-y-6 p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}

export function Card({ title, icon: Icon, action, className, children }: { title?: string; icon?: React.ComponentType<{ className?: string }>; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-medium">{Icon && <Icon className="size-4 text-muted-foreground" />}{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Btn({ variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "warn" }) {
  const v = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow",
    ghost: "border bg-secondary text-secondary-foreground hover:bg-accent",
    danger: "bg-risk-high/15 text-risk-high border border-risk-high/40 hover:bg-risk-high/25",
    warn: "bg-risk-medium/15 text-risk-medium border border-risk-medium/40 hover:bg-risk-medium/25",
  }[variant];
  return <button {...p} className={cn("inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors disabled:pointer-events-none disabled:opacity-40", v, className)} />;
}

const levelCls: Record<RiskLevel, string> = {
  Low: "bg-risk-low/15 text-risk-low border-risk-low/30",
  Medium: "bg-risk-medium/15 text-risk-medium border-risk-medium/30",
  Elevated: "bg-risk-elevated/15 text-risk-elevated border-risk-elevated/30",
  High: "bg-risk-high/15 text-risk-high border-risk-high/30",
};
export const riskText: Record<RiskLevel, string> = { Low: "text-risk-low", Medium: "text-risk-medium", Elevated: "text-risk-elevated", High: "text-risk-high" };
export const riskBg: Record<RiskLevel, string> = { Low: "bg-risk-low", Medium: "bg-risk-medium", Elevated: "bg-risk-elevated", High: "bg-risk-high" };

export function RiskBadge({ score, level }: { score?: number; level?: RiskLevel }) {
  const l = level ?? levelFor(score ?? 0);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", levelCls[l])}>
      {score !== undefined && <span className="font-mono">{score}</span>}{l === "High" ? "High Risk" : l}
    </span>
  );
}

export function Addr({ a, n = 6 }: { a: string; n?: number }) {
  return (
    <Link to="/wallet/$address" params={{ address: a }} className="font-mono text-xs text-primary hover:underline">{short(a, n)}</Link>
  );
}

export function TxLink({ h }: { h: string }) {
  return <Link to="/tx/$hash" params={{ hash: h }} className="font-mono text-xs text-primary hover:underline">{short(h, 10)}</Link>;
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground", className)}>{children}</th>;
}
export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("border-t px-3 py-2.5 text-sm", className)}>{children}</td>;
}

export function Stat({ label, value, icon: Icon, tone }: { label: string; value: ReactNode; icon: React.ComponentType<{ className?: string }>; tone?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">{label}<Icon className={cn("size-4", tone)} /></div>
      <div className={cn("mt-2 text-2xl font-semibold tabular-nums", tone)}>{value}</div>
    </div>
  );
}
