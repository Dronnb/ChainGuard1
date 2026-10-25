import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Btn, Card, Shell } from "@/components/cg";
import { cn } from "@/lib/utils";

const STEPS = [
  ["Data Validation", "Schema, duplicates and malformed records checked"],
  ["Feature Extraction", "42 behavioral & value features computed"],
  ["Wallet Profiling", "Activity profiles built for involved wallets"],
  ["Behavioral ML", "Gradient-boosted classifier scored behavior"],
  ["Anomaly Detection", "Isolation forest flagged Anomalous Activity"],
  ["Graph Analysis", "Counterparty clusters and flows analyzed"],
  ["Risk Scoring", "Signals combined into a 0–100 risk score"],
  ["Explanation", "Human-readable reasons generated per wallet"],
] as const;

export const Route = createFileRoute("/analysis")({
  head: () => ({
    meta: [
      { title: "AI Analysis — ChainGuard" },
      { name: "description", content: "Eight-stage AI/ML pipeline scoring Ethereum wallet risk." },
      { property: "og:title", content: "AI Analysis — ChainGuard" },
      { property: "og:description", content: "Eight-stage AI/ML pipeline scoring Ethereum wallet risk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Analysis,
});

function Analysis() {
  const nav = useNavigate();
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= STEPS.length) return;
    const id = setTimeout(() => setDone((d) => d + 1), 650);
    return () => clearTimeout(id);
  }, [done]);
  const finished = done >= STEPS.length;
  return (
    <Shell
      title="AI Analysis"
      subtitle="Running the ChainGuard risk pipeline on the captured batch"
      actions={<Btn disabled={!finished} onClick={() => nav({ to: "/results" })}>View Risk Results<ArrowRight className="size-4" /></Btn>}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {STEPS.map(([s], i) => (
          <span key={s} className="flex items-center gap-2">
            <span className={cn("rounded-md border px-2.5 py-1", i < done ? "border-primary/40 bg-primary/10 text-primary" : "text-muted-foreground")}>{s}</span>
            {i < STEPS.length - 1 && <ArrowRight className="size-3 text-muted-foreground" />}
          </span>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(([s, d], i) => {
          const st = i < done ? "done" : i === done ? "run" : "wait";
          return (
            <Card key={s} className={cn("transition-all", st === "run" && "shadow-glow")}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                {st === "done" ? <Check className="size-4 text-risk-low" /> : st === "run" ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-2 rounded-full bg-muted" />}
              </div>
              <div className="mt-3 font-medium">{s}</div>
              <p className="mt-1 text-xs text-muted-foreground">{st === "wait" ? "Queued" : d}</p>
            </Card>
          );
        })}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(done / STEPS.length) * 100}%` }} /></div>
    </Shell>
  );
}
