import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, FolderPlus, Loader2, Network, Wallet as WalletIcon } from "lucide-react";
import { Addr, Btn, Card, Empty, RiskBadge, Shell, Td, Th, TxLink, riskBg, riskText } from "@/components/cg";
import { levelFor } from "@/lib/chain-data";
import { fetchWallet } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wallet/$address")({
  head: ({ params }) => ({
    meta: [
      { title: `Wallet ${params.address.slice(0, 10)}… — ChainGuard` },
      { name: "description", content: "Wallet risk profile, AI signals and transaction history." },
      { property: "og:title", content: "Wallet Investigation — ChainGuard" },
      { property: "og:description", content: "Wallet risk profile, AI signals and transaction history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WalletPage,
});

const linkBtn = "inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide";

function WalletPage() {
  const { address } = Route.useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["wallet", address],
    queryFn: () => fetchWallet(address),
  });
  const w = data?.wallet;

  if (isLoading) {
    return (
      <Shell title="Wallet Investigation" subtitle={address}>
        <Card>
          <Empty icon={Loader2} title="Loading wallet profile…" hint="Fetching GraphSAGE/CNN scores and Ethereum history." />
        </Card>
      </Shell>
    );
  }

  if (isError || !w) {
    return (
      <Shell title="Wallet Investigation" subtitle={address} actions={<Btn variant="ghost" onClick={() => refetch()}>Retry</Btn>}>
        <Card>
          <Empty
            icon={WalletIcon}
            title="Wallet data unavailable"
            hint={isError && error instanceof Error ? error.message : "This wallet isn't in the dataset yet."}
          />
        </Card>
      </Shell>
    );
  }

  const txs = data?.transactions ?? [];
  const rec = w.score >= 55 ? "Investigation Recommended" : "Monitor";
  const signals = [["Behavioral", w.behavioral], ["Anomaly", w.anomaly], ["Graph", w.graph], ["Final Risk", w.score]] as const;
  return (
    <Shell
      title="Wallet Investigation"
      subtitle={w.address}
      actions={
        <>
          <Link to="/graph/$address" params={{ address: w.address }} className={cn(linkBtn, "border bg-secondary hover:bg-accent")}><Network className="size-4" />Network Graph</Link>
          <Link to="/case/$address" params={{ address: w.address }} className={cn(linkBtn, "bg-primary text-primary-foreground shadow-glow hover:bg-primary/90")}><FolderPlus className="size-4" />Create Case</Link>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="md:col-span-1">
          <div className="text-xs text-muted-foreground">Risk Score</div>
          <div className={cn("mt-1 text-5xl font-semibold tabular-nums", riskText[w.level])}>{w.score}</div>
          <div className="mt-3"><RiskBadge level={w.level} /></div>
        </Card>
        <Card className="md:col-span-3">
          <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
            {[["Recommendation", rec], ["Transactions", w.txCount], ["ETH Sent", w.sent], ["ETH Received", w.received], ["Counterparties", w.counterparties], ["Failed Tx", w.failed], ["Contract Interactions", w.contracts], ["Risk Level", w.level]].map(([k, v]) => (
              <div key={k}><div className="text-xs text-muted-foreground">{k}</div><div className={cn("mt-0.5 font-medium tabular-nums", k === "Recommendation" && w.score >= 55 && "text-risk-high")}>{v}</div></div>
            ))}
          </div>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Reasons for Flagging" icon={AlertTriangle}>
          {w.reasons.length === 0 && w.score < 55 ? (
            <Empty icon={AlertTriangle} title="No flagging reasons" hint="This wallet has no recorded risk signals yet." />
          ) : (
            <ul className="space-y-2 text-sm">
              {w.reasons.map((r) => <li key={r} className="flex gap-2"><span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", riskBg[w.level])} />{r}</li>)}
              {w.score >= 55 && <li className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-risk-medium" />Potentially Suspicious activity pattern relative to peer wallets</li>}
            </ul>
          )}
        </Card>
        <Card title="AI Signals">
          <div className="space-y-4">
            {signals.map(([k, v]) => {
              const l = levelFor(v);
              return (
                <div key={k}>
                  <div className="flex justify-between text-sm"><span className={k === "Final Risk" ? "font-semibold" : ""}>{k}</span><span className={cn("font-mono", riskText[l])}>{v}</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className={cn("h-full rounded-full", riskBg[l])} style={{ width: `${v}%` }} /></div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
      <Card title="Transaction History">
        {txs.length === 0 ? (
          <Empty title="No entries found" hint="Transactions involving this wallet will appear here once data is loaded." />
        ) : (
          <div className="-m-5 overflow-x-auto">
            <table className="w-full">
              <thead><tr><Th>Hash</Th><Th>Direction</Th><Th>Counterparty</Th><Th className="text-right">Value</Th><Th>Status</Th><Th>Risk</Th></tr></thead>
              <tbody>
                {txs.map((t) => {
                  const out = t.from === w.address;
                  return (
                    <tr key={t.hash} className="hover:bg-accent/40">
                      <Td><TxLink h={t.hash} /></Td>
                      <Td className={out ? "text-risk-elevated" : "text-risk-low"}>{out ? "OUT" : "IN"}</Td>
                      <Td><Addr a={out ? t.to : t.from} /></Td>
                      <Td className="text-right font-mono tabular-nums">{t.value}</Td>
                      <Td className={t.status === "Failed" ? "text-risk-high" : "text-muted-foreground"}>{t.status}</Td>
                      <Td><RiskBadge score={t.risk} /></Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Shell>
  );
}
