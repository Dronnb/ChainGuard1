import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, Bell, ChartColumn, FolderSearch, RefreshCw, Wallet } from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Addr, Btn, Card, Empty, RiskBadge, Shell, Stat, Td, Th, TxLink } from "@/components/cg";
import { fetchOverview } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — ChainGuard" },
      { name: "description", content: "AI-powered Ethereum risk investigation dashboard." },
      { property: "og:title", content: "ChainGuard — Ethereum Risk Investigation" },
      { property: "og:description", content: "Identify high-risk wallets and transactions with AI/ML." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const nav = useNavigate();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["overview"],
    queryFn: fetchOverview,
    refetchInterval: 5000,
  });

  const transactions = data?.transactions ?? 0;
  const wallets = data?.wallets ?? 0;
  const highRiskAddresses = data?.highRiskAddresses ?? 0;
  const riskDistribution = data?.riskDistribution ?? [];
  const recentHighRisk = data?.recentHighRisk ?? [];

  return (
    <Shell
      title="Overview"
      subtitle="Live Ethereum anomaly posture across monitored activity (unsupervised scores, not confirmed fraud)"
      actions={<Btn onClick={() => nav({ to: "/live", search: { auto: true } })}><RefreshCw className="size-4" />Fetch Live Data</Btn>}
    >
      {isError && (
        <div className="flex items-center justify-between rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high">
          <span>Failed to load overview from backend: {error instanceof Error ? error.message : "Unknown error"}</span>
          <Btn variant="ghost" onClick={() => refetch()}>Retry</Btn>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">

        <Stat label="Live Transactions" value={isLoading ? "…" : transactions.toLocaleString()} icon={Activity} />
        <Stat label="Scored Wallets" value={isLoading ? "…" : wallets.toLocaleString()} icon={Wallet} />
        <Stat label="High-Anomaly Wallets" value={isLoading ? "…" : highRiskAddresses.toLocaleString()} icon={AlertTriangle} tone="text-risk-high" />
        <Stat label="Investigations" value="Not tracked" icon={FolderSearch} tone="text-primary" />
        <Stat label="Alerts" value="Not tracked" icon={Bell} tone="text-risk-medium" />

      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Risk Distribution" className="lg:col-span-1">
          {riskDistribution.length === 0 ? (
            <Empty icon={ChartColumn} title="No data available" hint="Risk distribution will appear here once wallets have been scored." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={riskDistribution}>
                  <XAxis dataKey="level" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {riskDistribution.map((d) => <Cell key={d.level} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title="Recent High-Risk Transactions" icon={AlertTriangle} className="lg:col-span-2">
          {recentHighRisk.length === 0 ? (
            <Empty icon={AlertTriangle} title="No entries found" hint="High-risk transactions will be listed here after you fetch and analyze live data." />
          ) : (
            <div className="-m-5 overflow-x-auto">
              <table className="w-full">
                <thead><tr><Th>Hash</Th><Th>From</Th><Th>To</Th><Th className="text-right">Value (ETH)</Th><Th>Risk</Th></tr></thead>
                <tbody>
                  {recentHighRisk.map((t) => (
                    <tr key={t.hash} className="hover:bg-accent/40">
                      <Td><TxLink h={t.hash} /></Td><Td><Addr a={t.from} /></Td><Td><Addr a={t.to} /></Td>
                      <Td className="text-right font-mono tabular-nums">{t.value}</Td><Td><RiskBadge score={t.risk} /></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </Shell>
  );
}
