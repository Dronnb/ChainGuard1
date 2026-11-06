import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Activity, AlertTriangle, Bell, ChartColumn, FolderSearch, RefreshCw, Wallet } from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Addr, Btn, Card, Empty, RiskBadge, Shell, Stat, Td, Th, TxLink } from "@/components/cg";
import { recentHighRisk, riskDistribution } from "@/lib/chain-data";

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
  return (
    <Shell
      title="Overview"
      subtitle="Ethereum risk posture across monitored activity"
      actions={<Btn onClick={() => nav({ to: "/live", search: { auto: true } })}><RefreshCw className="size-4" />Fetch Live Data</Btn>}
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Transactions" value="0" icon={Activity} />
        <Stat label="Wallets" value="0" icon={Wallet} />
        <Stat label="High-Risk Addresses" value="0" icon={AlertTriangle} tone="text-risk-high" />
        <Stat label="Investigations" value="0" icon={FolderSearch} tone="text-primary" />
        <Stat label="Alerts" value="0" icon={Bell} tone="text-risk-medium" />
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
