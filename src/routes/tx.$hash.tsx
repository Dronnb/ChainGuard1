import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Loader2, ReceiptText } from "lucide-react";
import { Addr, Btn, Card, Empty, RiskBadge, Shell } from "@/components/cg";
import { fetchTx } from "@/lib/api";

export const Route = createFileRoute("/tx/$hash")({
  head: () => ({
    meta: [
      { title: "Transaction Detail — ChainGuard" },
      { name: "description", content: "Ethereum transaction details and risk indicators." },
      { property: "og:title", content: "Transaction Detail — ChainGuard" },
      { property: "og:description", content: "Ethereum transaction details and risk indicators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TxPage,
});

function TxPage() {
  const { hash } = Route.useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["tx", hash],
    queryFn: () => fetchTx(hash),
  });
  const t = data?.transaction;

  if (isLoading) {
    return (
      <Shell title="Transaction Detail" subtitle={hash}>
        <Card>
          <Empty icon={Loader2} title="Loading transaction…" hint="Querying backend and Ethereum Mainnet." />
        </Card>
      </Shell>
    );
  }

  if (isError || !t) {
    return (
      <Shell title="Transaction Detail" subtitle={hash} actions={<Btn variant="ghost" onClick={() => refetch()}>Retry</Btn>}>
        <Card>
          <Empty
            icon={ReceiptText}
            title="Transaction unavailable"
            hint={isError && error instanceof Error ? error.message : "This transaction could not be found."}
          />
        </Card>
      </Shell>
    );
  }

  const rows: [string, React.ReactNode][] = [
    ["Hash", <span className="break-all font-mono text-xs">{t.hash}</span>],
    ["Sender", <Addr a={t.from} n={14} />],
    ["Receiver", <Addr a={t.to} n={14} />],
    ["Value", <span className="font-mono">{t.value} ETH</span>],
    ["Gas Used", <span className="font-mono">{t.gas.toLocaleString()} @ {t.gasPrice} gwei</span>],
    ["Block", <span className="font-mono">{t.block.toLocaleString()}</span>],
    ["Timestamp", <span className="font-mono">{new Date(t.timestamp).toUTCString()}</span>],
    ["Status", <span className={t.status === "Failed" ? "text-risk-high" : "text-risk-low"}>{t.status}</span>],
    ["Risk", <RiskBadge score={t.risk} />],
  ];
  return (
    <Shell
      title="Transaction Detail"
      actions={<Link to="/wallet/$address" params={{ address: t.from }} className="inline-flex items-center gap-2 rounded-md border bg-secondary px-4 py-2 text-xs font-semibold uppercase tracking-wide hover:bg-accent"><ArrowLeft className="size-4" />Sender wallet</Link>}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Details" className="lg:col-span-2">
          <dl className="divide-y">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-3 gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-sm text-muted-foreground">{k}</dt><dd className="col-span-2 text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="Risk Indicators" icon={AlertTriangle}>
          {t.indicators.length === 0 ? <p className="text-sm text-muted-foreground">No notable indicators.</p> : (
            <ul className="space-y-3 text-sm">
              {t.indicators.map((i) => <li key={i} className="rounded-md border border-risk-medium/30 bg-risk-medium/10 px-3 py-2 text-risk-medium">{i}</li>)}
            </ul>
          )}
        </Card>
      </div>
    </Shell>
  );
}
