import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Eye, ShieldAlert } from "lucide-react";
import { Addr, Btn, Card, Empty, RiskBadge, Shell, Td, Th } from "@/components/cg";
import { fetchResults } from "@/lib/api";
import type { Wallet } from "@/lib/chain-data";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Risk Results — ChainGuard" },
      { name: "description", content: "Wallets ranked by AI risk score with investigation recommendations." },
      { property: "og:title", content: "Risk Results — ChainGuard" },
      { property: "og:description", content: "Wallets ranked by AI risk score with investigation recommendations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Results,
});

function Section({ title, icon, rows, tone }: { title: string; icon: typeof Eye; rows: Wallet[]; tone: string }) {
  return (
    <Card title={title} icon={icon} action={<span className={`text-xs font-semibold ${tone}`}>{rows.length} wallets</span>}>
      {rows.length === 0 ? (
        <Empty icon={icon} title="No entries found" hint="Wallets will appear here once a data source is connected and the analysis pipeline has run." />
      ) : (
        <div className="-m-5 overflow-x-auto">
          <table className="w-full">
            <thead><tr><Th>Wallet</Th><Th>Risk Score</Th><Th>Risk Level</Th><Th>Reason</Th></tr></thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.address} className="hover:bg-accent/40">
                  <Td><Addr a={w.address} n={10} /></Td>
                  <Td className="font-mono font-semibold tabular-nums">{w.score}</Td>
                  <Td><RiskBadge level={w.level} /></Td>
                  <Td className="text-muted-foreground">{w.reasons[0]}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Results() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["results"],
    queryFn: () => fetchResults(),
    refetchInterval: 5000,
  });

  const wallets = data?.wallets ?? [];

  return (
    <Shell title="Risk Results" subtitle="Click any wallet to open an investigation. Scores indicate risk, not proof of wrongdoing.">
      {isError && (
        <div className="flex items-center justify-between rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high">
          <span>Failed to load risk results: {error instanceof Error ? error.message : "Unknown error"}</span>
          <Btn variant="ghost" onClick={() => refetch()}>Retry</Btn>
        </div>
      )}
      {isLoading ? (
        <Card><Empty icon={ShieldAlert} title="Loading risk results…" hint="Fetching scored wallets from the backend." /></Card>
      ) : (
        <>
          <Section title="HIGH RISK · INVESTIGATE" icon={ShieldAlert} tone="text-risk-high" rows={wallets.filter((w) => w.score >= 55)} />
          <Section title="LOWER RISK · MONITOR" icon={Eye} tone="text-risk-low" rows={wallets.filter((w) => w.score < 55)} />
        </>
      )}
    </Shell>
  );
}
