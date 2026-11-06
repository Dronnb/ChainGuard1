import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Network } from "lucide-react";
import { Card, Empty, RiskBadge, Shell } from "@/components/cg";
import { getWallet, short, wallets, type RiskLevel } from "@/lib/chain-data";

export const Route = createFileRoute("/graph/$address")({
  head: () => ({
    meta: [
      { title: "Network Graph — ChainGuard" },
      { name: "description", content: "Counterparty network centered on a selected wallet." },
      { property: "og:title", content: "Network Graph — ChainGuard" },
      { property: "og:description", content: "Counterparty network centered on a selected wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Graph,
});

const fill: Record<RiskLevel, string> = { Low: "var(--risk-low)", Medium: "var(--risk-medium)", Elevated: "var(--risk-elevated)", High: "var(--risk-high)" };

function Graph() {
  const nav = useNavigate();
  const center = getWallet(Route.useParams().address);

  if (!center) {
    return (
      <Shell title="Network Graph">
        <Card>
          <Empty
            icon={Network}
            title="No data available"
            hint="The counterparty network will appear here once wallets have been loaded from a data source."
          />
        </Card>
      </Shell>
    );
  }

  const others = wallets.filter((w) => w.address !== center.address).slice(0, 12);
  const W = 800, H = 560, cx = W / 2, cy = H / 2;
  const nodes = others.map((w, i) => {
    const ang = (i / others.length) * Math.PI * 2;
    const rad = 170 + (i % 3) * 45;
    const freq = 1 + ((w.txCount + center.txCount) % 9);
    return { w, x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad, r: 8 + Math.sqrt(w.txCount) / 2.2, freq };
  });
  return (
    <Shell title="Network Graph" subtitle={`Centered on ${center.address}`}>
      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-3">
          {nodes.length === 0 ? (
            <Empty icon={Network} title="No counterparties found" hint="This wallet has no known counterparties yet." />
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
              {nodes.map((n) => (
                <line key={"e" + n.w.address} x1={cx} y1={cy} x2={n.x} y2={n.y} stroke="var(--muted-foreground)" strokeOpacity={0.35} strokeWidth={n.freq * 0.8} />
              ))}
              {nodes.map((n) => (
                <g key={n.w.address} className="cursor-pointer" onClick={() => nav({ to: "/graph/$address", params: { address: n.w.address } })}>
                  <circle cx={n.x} cy={n.y} r={n.r} fill={fill[n.w.level]} fillOpacity={0.85} stroke="var(--background)" strokeWidth={2} />
                  <text x={n.x} y={n.y + n.r + 14} textAnchor="middle" fontSize={11} fill="var(--muted-foreground)" fontFamily="var(--font-mono)">{short(n.w.address, 6)}</text>
                </g>
              ))}
              <circle cx={cx} cy={cy} r={34} fill={fill[center.level]} stroke="var(--primary)" strokeWidth={4} />
              <text x={cx} y={cy + 56} textAnchor="middle" fontSize={12} fill="var(--foreground)" fontFamily="var(--font-mono)" fontWeight={600}>{short(center.address, 8)}</text>
            </svg>
          )}
        </Card>
        <div className="space-y-4">
          <Card title="Selected Wallet">
            <div className="break-all font-mono text-xs">{center.address}</div>
            <div className="mt-3 flex items-center gap-2"><RiskBadge score={center.score} /></div>
            <button onClick={() => nav({ to: "/wallet/$address", params: { address: center.address } })} className="mt-4 w-full rounded-md border bg-secondary py-2 text-xs font-semibold uppercase hover:bg-accent">Open investigation</button>
          </Card>
          <Card title="Legend">
            <ul className="space-y-2 text-sm">
              {(Object.keys(fill) as RiskLevel[]).map((l) => <li key={l} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: fill[l] }} />{l} risk</li>)}
              <li className="pt-2 text-xs text-muted-foreground">Node size = activity · Edge thickness = transaction frequency · Click a node to recenter</li>
            </ul>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
