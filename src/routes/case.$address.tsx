import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download, FileText, FolderSearch, Loader2 } from "lucide-react";
import { Addr, Btn, Card, Empty, RiskBadge, Shell } from "@/components/cg";
import { caseIdFor } from "@/lib/chain-data";
import { fetchWallet } from "@/lib/api";

export const Route = createFileRoute("/case/$address")({
  head: () => ({
    meta: [
      { title: "Investigation Case — ChainGuard" },
      { name: "description", content: "Case notes, timeline and report for a flagged wallet." },
      { property: "og:title", content: "Investigation Case — ChainGuard" },
      { property: "og:description", content: "Case notes, timeline and report for a flagged wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CasePage,
});

const STATUSES = ["Open", "In Review", "Escalated", "Closed"];

function CasePage() {
  const { address } = Route.useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["wallet", address],
    queryFn: () => fetchWallet(address),
  });
  const w = data?.wallet;
  const [status, setStatus] = useState("Open");
  const [notes, setNotes] = useState("");
  const [report, setReport] = useState<string | null>(null);

  if (isLoading) {
    return (
      <Shell title="Investigation Case" subtitle={address}>
        <Card>
          <Empty icon={Loader2} title="Loading case data…" hint="Fetching wallet risk profile from backend." />
        </Card>
      </Shell>
    );
  }

  if (isError || !w) {
    return (
      <Shell title="Investigation Case" subtitle={address} actions={<Btn variant="ghost" onClick={() => refetch()}>Retry</Btn>}>
        <Card>
          <Empty
            icon={FolderSearch}
            title="Case data unavailable"
            hint={isError && error instanceof Error ? error.message : "Could not load wallet for this case."}
          />
        </Card>
      </Shell>
    );
  }

  const id = caseIdFor(w.address);
  const timeline: [string, string][] = [];

  const generate = () => {
    setReport(
      [
        `CHAINGUARD INVESTIGATION REPORT`,
        `Case ID: ${id}`,
        `Wallet: ${w.address}`,
        `Risk Score: ${w.score} (${w.level})`,
        `Recommendation: ${w.score >= 55 ? "Investigation Recommended" : "Monitor"}`,
        `Status: ${status}`,
        ``,
        `Reasons for flagging:`,
        ...(w.reasons.length ? w.reasons.map((r) => `  - ${r}`) : ["  (none recorded)"]),
        ``,
        `AI signals: Behavioral ${w.behavioral} · Anomaly ${w.anomaly} · Graph ${w.graph}`,
        `Activity: ${w.txCount} tx · ${w.sent} ETH sent · ${w.received} ETH received · ${w.counterparties} counterparties`,
        ``,
        `Investigator notes:`,
        notes || "  (none)",
        ``,
        `Note: Risk scores indicate High Risk / Potentially Suspicious behavior and are not a determination of wrongdoing.`,
      ].join("\n"),
    );
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([report ?? ""], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${id}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Shell title="Investigation Case" subtitle={id} actions={<Btn onClick={generate}><FileText className="size-4" />Generate Report</Btn>}>
      <div className="grid gap-4 md:grid-cols-4">
        <Card><div className="text-xs text-muted-foreground">Case ID</div><div className="mt-1 font-mono font-semibold">{id}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Wallet</div><div className="mt-1"><Addr a={w.address} n={10} /></div></Card>
        <Card><div className="text-xs text-muted-foreground">Risk</div><div className="mt-1"><RiskBadge score={w.score} /></div></Card>
        <Card>
          <div className="text-xs text-muted-foreground">Status</div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-md border bg-input/40 px-2 py-1 text-sm">
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Investigator Notes">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={8} placeholder="Add findings, context and next steps…" className="w-full resize-none rounded-md border bg-input/30 p-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
        </Card>
        <Card title="Timeline">
          {timeline.length === 0 ? (
            <Empty icon={FileText} title="No timeline events yet" hint="Case events will be recorded here as the investigation progresses." />
          ) : (
            <ol className="relative space-y-5 border-l pl-5">
              {timeline.map(([e, t]) => (
                <li key={e} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-primary" />
                  <div className="text-sm">{e}</div><div className="font-mono text-xs text-muted-foreground">{t}</div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
      {report && (
        <Card title="Generated Report" icon={FileText} action={<Btn variant="ghost" onClick={download}><Download className="size-4" />Download</Btn>}>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted-foreground">{report}</pre>
        </Card>
      )}
    </Shell>
  );
}
