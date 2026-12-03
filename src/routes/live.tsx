import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BrainCircuit, Pause, Play, Radio, Square } from "lucide-react";
import { Addr, Btn, Card, Empty, RiskBadge, Shell, Td, Th, TxLink } from "@/components/cg";
import { fetchLiveStatus, startLiveMonitoring, stopLiveMonitoring } from "@/lib/api";
import { cn } from "@/lib/utils";

const TARGET = 500;

export const Route = createFileRoute("/live")({
  validateSearch: (s: Record<string, unknown>) => ({ auto: s["auto"] === true || s["auto"] === "true" }),
  head: () => ({
    meta: [
      { title: "Live Monitoring — ChainGuard" },
      { name: "description", content: "Stream live Ethereum transactions for AI risk analysis." },
      { property: "og:title", content: "Live Monitoring — ChainGuard" },
      { property: "og:description", content: "Stream live Ethereum transactions for AI risk analysis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Live,
});

type State = "idle" | "running" | "paused" | "stopped";

function Live() {
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["live-status"],
    queryFn: fetchLiveStatus,
    refetchInterval: 2000,
  });

  const startMut = useMutation({
    mutationFn: startLiveMonitoring,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["live-status"] }),
  });

  const stopMut = useMutation({
    mutationFn: stopLiveMonitoring,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["live-status"] }),
  });

  const state = data?.state ?? "idle";
  const txs = data?.transactions ?? [];
  const count = data?.count ?? 0;
  const target = data?.target ?? TARGET;
  const actionError =
    (startMut.error instanceof Error && startMut.error.message) ||
    (stopMut.error instanceof Error && stopMut.error.message) ||
    (isError && error instanceof Error ? error.message : null) ||
    data?.error ||
    null;

  const pct = Math.min(100, Math.round((count / target) * 100));
  return (
    <Shell
      title="Live Monitoring"
      subtitle="Streaming transactions from Ethereum mainnet"
      actions={
        <>
          <Btn variant="ghost" onClick={() => startMut.mutate()} disabled={state === "running" || startMut.isPending}><Play className="size-4" />{startMut.isPending ? "Starting…" : "Start"}</Btn>
          <Btn variant="warn" disabled><Pause className="size-4" />Pause</Btn>
          <Btn variant="danger" onClick={() => stopMut.mutate()} disabled={state !== "running" || stopMut.isPending}><Square className="size-4" />{stopMut.isPending ? "Stopping…" : "Stop"}</Btn>
          <Btn onClick={() => nav({ to: "/analysis" })} disabled={count === 0 || state === "running"}><BrainCircuit className="size-4" />Analyze</Btn>
        </>
      }
    >
      {actionError && (
        <div className="rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high">
          {actionError}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Network</div>
          <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
            Ethereum
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
              state === "running" ? "bg-risk-low/15 text-risk-low" : "bg-muted text-muted-foreground")}>
              <span className={cn("size-1.5 rounded-full", state === "running" ? "bg-risk-low pulse-dot" : "bg-muted-foreground")} />
              {state === "running" ? "LIVE" : state.toUpperCase()}
            </span>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Transactions captured</div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">{isLoading ? "…" : count.toLocaleString()} <span className="text-sm text-muted-foreground">/ {target}</span></div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex justify-between text-xs text-muted-foreground"><span>Batch progress</span><span className="font-mono">{pct}%</span></div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
      </div>
      <Card title="Live Transactions">
        {txs.length === 0 ? (
          <Empty icon={Radio} title="No transactions captured" hint="Connect a live Ethereum data source, then press Start to begin streaming transactions." />
        ) : (
          <div className="-m-5 overflow-x-auto">
            <table className="w-full">
              <thead><tr><Th>Hash</Th><Th>From</Th><Th>To</Th><Th className="text-right">Value</Th><Th className="text-right">Gas</Th><Th>Status</Th><Th>Risk</Th></tr></thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.hash} className="animate-in fade-in hover:bg-accent/40">
                    <Td><TxLink h={t.hash} /></Td><Td><Addr a={t.from} /></Td><Td><Addr a={t.to} /></Td>
                    <Td className="text-right font-mono tabular-nums">{t.value}</Td>
                    <Td className="text-right font-mono tabular-nums text-muted-foreground">{t.gas.toLocaleString()}</Td>
                    <Td className={t.status === "Failed" ? "text-risk-high" : "text-risk-low"}>{t.status}</Td>
                    <Td><RiskBadge score={t.risk} /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Shell>
  );
}
